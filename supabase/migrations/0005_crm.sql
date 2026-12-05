-- AdMatch 0005: CRM в админке — имя бизнеса, ответственный, дата следующего шага, архив, заметки.
-- Запустить один раз в Supabase → SQL Editor → Run. Повторный запуск безопасен.

alter table requests add column if not exists business_name text check (char_length(business_name) <= 120);
alter table requests add column if not exists crm_owner     text check (char_length(crm_owner) <= 40);
alter table requests add column if not exists follow_up_at  date;
alter table requests add column if not exists archived      boolean not null default false;

create table if not exists crm_notes (
  id          uuid primary key default gen_random_uuid(),
  request_id  uuid not null references requests(id) on delete cascade,
  author      text check (char_length(author) <= 40),
  body        text not null check (char_length(body) between 1 and 2000),
  created_at  timestamptz not null default now()
);
create index if not exists crm_notes_request_idx on crm_notes (request_id, created_at desc);
alter table crm_notes enable row level security;

notify pgrst, 'reload schema';
select 'AdMatch 0005 готово' as result;
