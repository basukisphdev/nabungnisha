-- Migrasi v2 untuk Nabung Nisha di Supabase
-- Aman dijalankan berkali-kali pada database yang sudah berjalan (zero-downtime).

alter table public.settings
  add column if not exists auto_saving_enabled boolean not null default true;

alter table public.settings
  add column if not exists period_mode text not null default 'calendar';

alter table public.settings
  add column if not exists category_budgets jsonb not null default '{}'::jsonb;

alter table public.settings
  add column if not exists wedding_milestones jsonb not null default '[
    {"id":"mahar","name":"Mahar & Cincin","target":8000000},
    {"id":"kua","name":"KUA & Administrasi","target":2000000},
    {"id":"catering","name":"Catering","target":20000000},
    {"id":"dekor","name":"Dekorasi & MUA","target":12000000},
    {"id":"cadangan","name":"Dana Cadangan","target":8000000}
  ]'::jsonb;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'settings_period_mode_check'
  ) then
    alter table public.settings
      add constraint settings_period_mode_check
      check (period_mode in ('calendar', 'payday'));
  end if;
end $$;

grant usage on schema public to service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
