-- ============================================
-- 家庭AI英语学习 MVP - Supabase Schema
-- ============================================

-- --------------------------------------------
-- 1. 扩展类型与工具函数
-- --------------------------------------------

-- UUID 生成扩展
create extension if not exists "uuid-ossp";

-- 当前用户ID快捷函数（用于 RLS）
create or replace function auth_user_id()
returns uuid
language sql stable
as $$
  select coalesce(
    nullif(current_setting('request.jwt.claims', true)::json->>'user_id', ''),
    nullif(current_setting('request.jwt.claims', true)::json->>'sub', ''),
    '00000000-0000-0000-0000-000000000000'::uuid
  );
$$;

-- --------------------------------------------
-- 2. 数据表
-- --------------------------------------------

-- 书单表
create table public.books (
  id          bigserial primary key,
  user_id     uuid      not null,
  title       text      not null,
  created_at  timestamp with time zone default now() not null
);

-- 句子内容表
create table public.book_content (
  id            bigserial primary key,
  user_id       uuid      not null,
  book_id       bigint    not null,
  sentence_index int      not null,
  text          text      not null,
  created_at    timestamp with time zone default now() not null
);

-- 问答记录表
create table public.questions (
  id          bigserial primary key,
  user_id     uuid      not null,
  book_id     bigint,
  question    text      not null,
  answer      text      not null,
  created_at  timestamp with time zone default now() not null
);

-- 错词本表
create table public.wrong_words (
  id          bigserial primary key,
  user_id     uuid      not null,
  word        text      not null,
  context     text      not null,
  created_at  timestamp with time zone default now() not null
);

-- --------------------------------------------
-- 3. 索引
-- --------------------------------------------

-- books
create index idx_books_user_id   on public.books(user_id);
create index idx_books_created_at on public.books(created_at desc);

-- book_content
create index idx_book_content_user_id    on public.book_content(user_id);
create index idx_book_content_book_id    on public.book_content(book_id);
create index idx_book_content_sentence_index on public.book_content(book_id, sentence_index);

-- questions
create index idx_questions_user_id  on public.questions(user_id);
create index idx_questions_book_id  on public.questions(book_id);
create index idx_questions_created_at on public.questions(created_at desc);

-- wrong_words
create index idx_wrong_words_user_id    on public.wrong_words(user_id);
create index idx_wrong_words_word       on public.wrong_words(word);
create index idx_wrong_words_created_at on public.wrong_words(created_at desc);

-- --------------------------------------------
-- 4. 外键
-- --------------------------------------------

alter table public.book_content
  add constraint fk_book_content_book
  foreign key (book_id)
  references public.books(id)
  on delete cascade;

alter table public.questions
  add constraint fk_questions_book
  foreign key (book_id)
  references public.books(id)
  on delete set null;

-- --------------------------------------------
-- 5. Row Level Security
-- --------------------------------------------

alter table public.books        enable row level security;
alter table public.book_content enable row level security;
alter table public.questions    enable row level security;
alter table public.wrong_words  enable row level security;

-- books：用户只能读写自己的数据
create policy "Users can CRUD own books"
  on public.books
  for all
  using (user_id = auth_user_id())
  with check (user_id = auth_user_id());

-- book_content：用户只能读写自己的句子
create policy "Users can CRUD own book_content"
  on public.book_content
  for all
  using (user_id = auth_user_id())
  with check (user_id = auth_user_id());

-- questions：用户只能读写自己的问答记录
create policy "Users can CRUD own questions"
  on public.questions
  for all
  using (user_id = auth_user_id())
  with check (user_id = auth_user_id());

-- wrong_words：用户只能读写自己的错词
create policy "Users can CRUD own wrong_words"
  on public.wrong_words
  for all
  using (user_id = auth_user_id())
  with check (user_id = auth_user_id());
