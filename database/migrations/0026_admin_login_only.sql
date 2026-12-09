-- 批次 24a：站長統計「只登入、沒用過」人數（0025 的補充，0025 已套用所以另開 0026）。
-- 規格：docs/specs/batch-24.md 24a。
-- 為什麼要加：admin_inactivity_buckets() 的「從沒用過」桶把 auth.users.last_sign_in_at 也算進去，
--   Google 登入一定有最後登入時間，所以那一桶幾乎永遠是 0，看不出「註冊了但沒開始用」的人。
--   這支只數「user_activity 和 user_last_visit 都沒有列」的帳號（沒作答、沒開過知識頁）。
-- 規則同 0025：
--   1. 第一行 perform assert_admin()（不是 admin 就丟 42501）
--   2. 只回一個數字，不回 user_id、email
--   3. security definer、search_path 固定 public；revoke public／anon，只開給 authenticated
--   4. 只讀，不寫任何表
-- 不改 admin_inactivity_buckets() 的回傳格式（已上線，改簽名要先 drop）。
-- 用量：只有管理員打開「使用」分頁才跑，3,000 人規模掃兩張表的 user_id 主鍵，不需要索引。
-- 退回：drop function admin_login_only_users();

begin;

create or replace function admin_login_only_users()
returns int
language plpgsql
security definer
set search_path = public
as $$
begin
  perform assert_admin();
  return (
    select count(*)::int
    from auth.users au
    where not exists (select 1 from user_activity ua where ua.user_id = au.id)
      and not exists (select 1 from user_last_visit ulv where ulv.user_id = au.id)
  );
end;
$$;

revoke all on function admin_login_only_users() from public, anon;
grant execute on function admin_login_only_users() to authenticated;

commit;
