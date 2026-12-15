-- 網站存活檢查（給 iOS 小工具讀取 quiz / exam 兩站即時狀態）
--
-- 前置條件：需先於 Supabase Dashboard → Database → Extensions 啟用
--   1. pg_cron
--   2. pg_net
--
-- 架構：
--   - public.site_health：每次檢查結果（僅後台 / service_role 可讀寫，RLS 開啟且無公開 policy）
--   - public.site_health_requests：暫存 pg_net 非同步 request_id 與 site/url 對照，寫回後即刪除
--   - public.site_health_latest：每個 site 最新一筆狀態（site, ok, status_code, checked_at）
--   - 三個 pg_cron 排程：
--     1. site-health-probe   （每 5 分鐘）：以 pg_net 對 quiz / exam 各發一次 GET（10 秒逾時）
--     2. site-health-collect （每 1 分鐘）：將 net._http_response 結果寫回 site_health
--     3. site-health-cleanup （每日 03:30 UTC）：清理 7 天以前的紀錄
--
-- 退回（手動）：
--   select cron.unschedule(jobid) from cron.job
--     where jobname in ('site-health-probe', 'site-health-collect', 'site-health-cleanup');
--   drop view if exists public.site_health_latest;
--   drop function if exists public.probe_site_health();
--   drop function if exists public.collect_site_health();
--   drop function if exists public.cleanup_site_health();
--   drop table if exists public.site_health_requests;
--   drop table if exists public.site_health;

begin;

-- 1. 檢查紀錄主表
create table if not exists public.site_health (
  id bigint generated always as identity primary key,
  site text not null check (site in ('quiz', 'exam')),
  url text not null,
  ok boolean not null,
  status_code int,
  error text,
  checked_at timestamptz not null default now()
);

create index if not exists site_health_site_checked_idx
  on public.site_health (site, checked_at desc, id desc);

create index if not exists site_health_checked_at_idx
  on public.site_health (checked_at);

alter table public.site_health enable row level security;
revoke all on table public.site_health from public, anon, authenticated;
revoke all on sequence public.site_health_id_seq from public, anon, authenticated;

-- 2. pg_net 非同步請求對照暫存表（net._http_response 不含 url，需靠 request_id 對回 site）
create table if not exists public.site_health_requests (
  request_id bigint primary key,
  site text not null check (site in ('quiz', 'exam')),
  url text not null,
  requested_at timestamptz not null default now()
);

alter table public.site_health_requests enable row level security;
revoke all on table public.site_health_requests from public, anon, authenticated;

-- 3. 最新狀態 View（每個 site 只回最新一筆）
create or replace view public.site_health_latest
with (security_invoker = true) as
select distinct on (site)
  site,
  ok,
  status_code,
  checked_at
from public.site_health
order by site, checked_at desc, id desc;

revoke all on public.site_health_latest from public, anon, authenticated;
grant select on public.site_health_latest to service_role;

-- 4. 排程函式 1：發送 GET 探測（逾時 10 秒）
create or replace function public.probe_site_health()
returns void
language plpgsql
security definer
set search_path = public, net, pg_catalog
as $$
declare
  v_quiz_req_id bigint;
  v_exam_req_id bigint;
begin
  select net.http_get(
    url := 'https://quiz.rnhighpass.com',
    timeout_milliseconds := 10000
  ) into v_quiz_req_id;

  insert into public.site_health_requests (request_id, site, url)
  values (v_quiz_req_id, 'quiz', 'https://quiz.rnhighpass.com');

  select net.http_get(
    url := 'https://exam.rnhighpass.com',
    timeout_milliseconds := 10000
  ) into v_exam_req_id;

  insert into public.site_health_requests (request_id, site, url)
  values (v_exam_req_id, 'exam', 'https://exam.rnhighpass.com');
end;
$$;

revoke all on function public.probe_site_health() from public, anon, authenticated;

-- 5. 排程函式 2：回收 net._http_response 並寫入 site_health
create or replace function public.collect_site_health()
returns void
language plpgsql
security definer
set search_path = public, net, pg_catalog
as $$
begin
  -- 5a. 已收到 pg_net 回應的請求
  with matched as (
    select
      req.request_id,
      req.site,
      req.url,
      r.status_code,
      coalesce(r.timed_out, false) as timed_out,
      nullif(r.error_msg, '') as error_msg,
      coalesce(r.created, now()) as checked_at
    from public.site_health_requests req
    join net._http_response r on r.id = req.request_id
  ),
  inserted as (
    insert into public.site_health (site, url, ok, status_code, error, checked_at)
    select
      m.site,
      m.url,
      (not m.timed_out and m.error_msg is null and m.status_code between 200 and 399) as ok,
      m.status_code,
      case
        when not m.timed_out and m.error_msg is null and m.status_code between 200 and 399 then null
        when m.timed_out then coalesce(m.error_msg, 'Request timed out (>10s)')
        when m.error_msg is not null then m.error_msg
        when m.status_code is null then 'No HTTP status returned'
        else 'HTTP ' || m.status_code::text
      end as error,
      m.checked_at
    from matched m
    returning id
  )
  delete from public.site_health_requests req
  using matched m
  where req.request_id = m.request_id;

  -- 5b. 超過 2 分鐘仍未出現在 net._http_response 的孤兒請求，記為失敗避免卡住
  with expired as (
    delete from public.site_health_requests
    where requested_at < now() - interval '2 minutes'
    returning site, url
  )
  insert into public.site_health (site, url, ok, status_code, error, checked_at)
  select
    e.site,
    e.url,
    false,
    null,
    'No response recorded by pg_net within 2 minutes',
    now()
  from expired e;
end;
$$;

revoke all on function public.collect_site_health() from public, anon, authenticated;

-- 6. 排程函式 3：清理 7 天以前的紀錄
create or replace function public.cleanup_site_health()
returns void
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  delete from public.site_health
  where checked_at < now() - interval '7 days';

  delete from public.site_health_requests
  where requested_at < now() - interval '1 day';
end;
$$;

revoke all on function public.cleanup_site_health() from public, anon, authenticated;

-- 7. 註冊 pg_cron 排程（可重複執行：先移除同名舊排程再重建）
do $$
declare
  v_jobid bigint;
begin
  for v_jobid in
    select jobid
    from cron.job
    where jobname in ('site-health-probe', 'site-health-collect', 'site-health-cleanup')
  loop
    perform cron.unschedule(v_jobid);
  end loop;
end;
$$;

select cron.schedule(
  'site-health-probe',
  '*/5 * * * *',
  $$select public.probe_site_health();$$
);

select cron.schedule(
  'site-health-collect',
  '* * * * *',
  $$select public.collect_site_health();$$
);

select cron.schedule(
  'site-health-cleanup',
  '30 3 * * *',
  $$select public.cleanup_site_health();$$
);

commit;
