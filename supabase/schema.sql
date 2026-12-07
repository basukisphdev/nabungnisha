-- Skema database PostgreSQL untuk Nabung Nisha di Supabase
-- Jalankan isi file ini pada menu SQL Editor di dashboard Supabase.

create extension if not exists pgcrypto;

create table if not exists public.settings (
  id integer primary key default 1 check (id = 1),
  wedding_target bigint not null default 50000000,
  monthly_saving_target bigint not null default 2000000,
  default_salary bigint not null default 5000000,
  payday_day integer not null default 25 check (payday_day >= 1 and payday_day <= 31),
  saving_keywords text[] not null default array['superbank', 'tabungan nikah', 'deposito'],
  auto_saving_enabled boolean not null default true,
  period_mode text not null default 'calendar' check (period_mode in ('calendar', 'payday')),
  category_budgets jsonb not null default '{}'::jsonb,
  wedding_milestones jsonb not null default '[
    {"id":"mahar","name":"Mahar & Cincin","target":8000000},
    {"id":"kua","name":"KUA & Administrasi","target":2000000},
    {"id":"catering","name":"Catering","target":20000000},
    {"id":"dekor","name":"Dekorasi & MUA","target":12000000},
    {"id":"cadangan","name":"Dana Cadangan","target":8000000}
  ]'::jsonb,
  last_synced_at timestamptz
);

insert into public.settings (id)
values (1)
on conflict (id) do nothing;

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  occurred_at timestamptz not null default now(),
  type text not null check (type in ('income', 'expense', 'saving')),
  sub_type text not null check (sub_type in ('qris', 'bi_fast', 'transfer', 'topup', 'salary', 'manual')),
  amount bigint not null check (amount >= 0),
  fee bigint not null default 0 check (fee >= 0),
  total_amount bigint not null check (total_amount >= 0),
  counterparty text not null,
  bank_info text not null default '',
  category text not null default 'Lainnya',
  note text not null default '',
  reference_no text unique,
  source text not null check (source in ('email_mandiri', 'manual')),
  created_at timestamptz not null default now()
);

create index if not exists idx_transactions_occurred_at
  on public.transactions (occurred_at desc);

create index if not exists idx_transactions_type
  on public.transactions (type);

create table if not exists public.merchant_rules (
  id uuid primary key default gen_random_uuid(),
  keyword text not null unique,
  category text not null,
  type text not null check (type in ('expense', 'saving'))
);

grant usage on schema public to service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
