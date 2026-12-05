-- S1 P3 Down Migration：還原 0020_slim_content.sql 刪除的欄位、表、索引、RLS、GRANT 與 view
--
-- 套用本檔後，執行一次完整同步即可把所有內容完整寫回：
--   cd database && .venv/bin/python scripts/sync_all.py --full
--
-- 注意：questions（9,210 列）與 tables_（384 列）已有既有列，因此還原 NOT NULL 欄位時
-- 先帶暫時 DEFAULT 再 DROP DEFAULT，使欄位定義與 0001／0004／0005／0010 完全一致。

begin;

create extension if not exists pg_trgm;

-- ========== 1. 還原 questions 刪除的 18 個欄位、索引、RLS 與 UPDATE GRANT ==========

alter table questions
  add column if not exists source_text text not null default '',
  add column if not exists exam_sitting text not null default '',
  add column if not exists is_makeup boolean not null default false,
  add column if not exists question_no int not null default 0,
  add column if not exists stem text not null default '',
  add column if not exists option_a text not null default '',
  add column if not exists option_b text not null default '',
  add column if not exists option_c text not null default '',
  add column if not exists option_d text not null default '',
  add column if not exists answer text not null default '',
  add column if not exists explanation_text text not null default '',
  add column if not exists ref text,
  add column if not exists key_point text,
  add column if not exists correct_reason text,
  add column if not exists wrong_options_reason text,
  add column if not exists extra_notes text,
  add column if not exists edited_fields text[] not null default '{}',
  add column if not exists edited_at timestamptz;

alter table questions
  alter column source_text drop default,
  alter column exam_sitting drop default,
  alter column question_no drop default,
  alter column stem drop default,
  alter column option_a drop default,
  alter column option_b drop default,
  alter column option_c drop default,
  alter column option_d drop default,
  alter column answer drop default,
  alter column explanation_text drop default;

create index if not exists idx_questions_stem_trgm
  on questions using gin (stem gin_trgm_ops);
create index if not exists idx_questions_key_point_trgm
  on questions using gin (key_point gin_trgm_ops);

grant update (
  stem,
  option_a, option_b, option_c, option_d,
  answer,
  explanation_text,
  key_point, correct_reason, wrong_options_reason, extra_notes,
  edited_fields, edited_at
) on questions to authenticated;

drop policy if exists "admin can update questions" on questions;
create policy "admin can update questions" on questions
  for update
  using (exists (select 1 from admins where user_id = auth.uid()))
  with check (exists (select 1 from admins where user_id = auth.uid()));

-- ========== 2. 還原 tables_ 刪除的 7 個欄位、RLS 與 UPDATE GRANT ==========

alter table tables_
  add column if not exists title text not null default '',
  add column if not exists reason text,
  add column if not exists scope text not null default 'subject',
  add column if not exists headers jsonb not null default '[]'::jsonb,
  add column if not exists rows jsonb not null default '[]'::jsonb,
  add column if not exists edited_fields text[] not null default '{}',
  add column if not exists edited_at timestamptz;

alter table tables_
  alter column title drop default,
  alter column headers drop default,
  alter column rows drop default;

grant update (title, reason, headers, rows, edited_fields, edited_at)
  on tables_ to authenticated;

drop policy if exists "admin can update tables" on tables_;
create policy "admin can update tables" on tables_
  for update
  using (exists (select 1 from admins where user_id = auth.uid()))
  with check (exists (select 1 from admins where user_id = auth.uid()));

-- ========== 3. 重建刪除的 10 張內容表（結構與 0001 完全一致） ==========

create table if not exists textbook_refs (
  id bigserial primary key,
  chapter_id bigint not null references chapters(id) on delete cascade,
  textbook_name text not null,
  textbook_chapter_label text not null,
  unique (chapter_id, textbook_name)
);

create table if not exists question_chapters (
  question_id text not null references questions(id) on delete cascade,
  chapter_id bigint not null references chapters(id) on delete cascade,
  primary key (question_id, chapter_id)
);

create table if not exists question_tags (
  id bigserial primary key,
  question_id text not null references questions(id) on delete cascade,
  tag_type text not null,
  tag_value text not null,
  unique (question_id, tag_type, tag_value)
);

create table if not exists question_tables (
  question_id text not null references questions(id) on delete cascade,
  table_id text not null references tables_(id) on delete cascade,
  primary key (question_id, table_id)
);

create table if not exists images (
  id bigserial primary key,
  filename text not null unique,
  question_id text references questions(id),
  option_letter char(1) check (option_letter in ('A','B','C','D')),
  caption text,
  reason text,
  ai_image_prompt text,
  image_type text,
  source_kind text not null default 'ai_generated',
  storage_path text
);

create table if not exists knowledge_cards (
  node_id text primary key,
  subject_id text not null references subjects(id),
  chapter_id bigint references chapters(id),
  card_title text not null,
  card_subtitle text,
  status text
);

create table if not exists card_bullets (
  id bigserial primary key,
  card_node_id text not null references knowledge_cards(node_id) on delete cascade,
  ordinal int not null,
  bullet_text text not null,
  unique (card_node_id, ordinal)
);

create table if not exists concept_nodes (
  node_id text primary key,
  node_path text not null,
  subject_id text not null references subjects(id),
  chapter_id bigint references chapters(id)
);

create table if not exists concepts (
  node_id text not null references concept_nodes(node_id) on delete cascade,
  concept_id text not null,
  concept_text text not null,
  concept_type text,
  occurrence_count int not null default 0,
  priority_score int not null default 0,
  primary key (node_id, concept_id)
);

create table if not exists concept_questions (
  node_id text not null,
  concept_id text not null,
  question_id text not null references questions(id) on delete cascade,
  primary key (node_id, concept_id, question_id),
  foreign key (node_id, concept_id) references concepts(node_id, concept_id) on delete cascade
);

-- ========== 4. 重建索引（0001 + 0006） ==========

create index if not exists idx_question_tags_value on question_tags(tag_type, tag_value);
create index if not exists idx_images_question on images(question_id);
create index if not exists idx_cards_title_trgm on knowledge_cards using gin (card_title gin_trgm_ops);
create index if not exists idx_bullets_text_trgm on card_bullets using gin (bullet_text gin_trgm_ops);
create index if not exists idx_question_tables_table on question_tables(table_id);
create index if not exists idx_question_chapters_chapter on question_chapters(chapter_id);

-- ========== 5. 重建公開唯讀 RLS 與 GRANT（0002 + 0003） ==========

do $$
declare
  t text;
begin
  foreach t in array array[
    'textbook_refs', 'question_chapters', 'question_tags',
    'question_tables', 'images', 'knowledge_cards', 'card_bullets',
    'concept_nodes', 'concepts', 'concept_questions'
  ]
  loop
    execute format('alter table %I enable row level security;', t);
    execute format('drop policy if exists "public read" on %I;', t);
    execute format('create policy "public read" on %I for select using (true);', t);
    execute format('grant select on %I to anon, authenticated;', t);
  end loop;
end $$;

grant select on sequence
  textbook_refs_id_seq,
  question_tags_id_seq,
  images_id_seq,
  card_bullets_id_seq
to anon, authenticated;

-- ========== 6. 還原 view（0007、0008、0010） ==========

create or replace view exam_papers
with (security_invoker = true) as
select
  exam_sitting,
  exam_group_id,
  is_makeup,
  count(*)::int as question_count
from questions
group by exam_sitting, exam_group_id, is_makeup;

create or replace view chapter_card_counts
with (security_invoker = true) as
select
  chapter_id,
  count(*)::int as card_count
from knowledge_cards
where chapter_id is not null
group by chapter_id;

create or replace view table_chapter_counts
with (security_invoker = true) as
select
  qt.table_id,
  t.chapter_id,
  count(*)::int as question_count
from question_tables qt
join questions q on q.id = qt.question_id
join topics t on t.id = q.topic_id
group by qt.table_id, t.chapter_id;

grant select on exam_papers to anon, authenticated;
grant select on chapter_card_counts to anon, authenticated;
grant select on table_chapter_counts to anon, authenticated;

commit;
