-- AdMatch 0003: «отвечаю за 24 часа», показ скриншота статистики бизнесу, отзывы после сделки.
-- Запустить один раз в Supabase → SQL Editor → Run. Повторный запуск безопасен.

alter table creators add column if not exists replies_24h boolean not null default false;
alter table creators add column if not exists show_proof  boolean not null default false;

alter table contact_requests add column if not exists rating int check (rating between 1 and 5);
alter table contact_requests add column if not exists review text check (char_length(review) <= 300);

notify pgrst, 'reload schema';
select 'AdMatch 0003 готово' as result;
