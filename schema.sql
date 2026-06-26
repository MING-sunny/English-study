create extension if not exists "uuid-ossp";

create table if not exists public.books (
  id          bigserial primary key,
  user_id     uuid      not null,
  title       text      not null,
  created_at  timestamp with time zone default now() not null
);

create table if not exists public.book_content (
  id            bigserial primary key,
  user_id       uuid      not null,
  book_id       bigint    not null,
  sentence_index int      not null,
  text          text      not null,
  created_at    timestamp with time zone default now() not null
);

create table if not exists public.questions (
  id          bigserial primary key,
  user_id     uuid      not null,
  book_id     bigint,
  question    text      not null,
  answer      text      not null,
  created_at  timestamp with time zone default now() not null
);

create table if not exists public.wrong_words (
  id          bigserial primary key,
  user_id     uuid      not null,
  word        text      not null,
  context     text      not null,
  created_at  timestamp with time zone default now() not null
);

create index if not exists idx_books_user_id   on public.books(user_id);
create index if not exists idx_books_created_at on public.books(created_at desc);

create index if not exists idx_book_content_user_id    on public.book_content(user_id);
create index if not exists idx_book_content_book_id    on public.book_content(book_id);
create index if not exists idx_book_content_sentence_index on public.book_content(book_id, sentence_index);

create index if not exists idx_questions_user_id  on public.questions(user_id);
create index if not exists idx_questions_book_id  on public.questions(book_id);
create index if not exists idx_questions_created_at on public.questions(created_at desc);

create index if not exists idx_wrong_words_user_id    on public.wrong_words(user_id);
create index if not exists idx_wrong_words_word       on public.wrong_words(word);
create index if not exists idx_wrong_words_created_at on public.wrong_words(created_at desc);

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'fk_book_content_book'
  ) then
    alter table public.book_content
      add constraint fk_book_content_book
      foreign key (book_id)
      references public.books(id)
      on delete cascade;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'fk_questions_book'
  ) then
    alter table public.questions
      add constraint fk_questions_book
      foreign key (book_id)
      references public.books(id)
      on delete set null;
  end if;
end $$;

alter table public.books        disable row level security;
alter table public.book_content disable row level security;
alter table public.questions    disable row level security;
alter table public.wrong_words  disable row level security;