-- AdMatch 0004: сброс пароля блогера по почте.
-- Запустить один раз в Supabase → SQL Editor → Run. Повторный запуск безопасен.

create table if not exists password_resets (
  id          uuid primary key default gen_random_uuid(),
  creator_id  uuid not null references creators(id) on delete cascade,
  token_hash  text not null unique,
  expires_at  timestamptz not null,
  used_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists password_resets_creator_idx on password_resets (creator_id, created_at desc);
alter table password_resets enable row level security;

notify pgrst, 'reload schema';
select 'AdMatch 0004 готово' as result;
