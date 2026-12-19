create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  password_hash text,
  name text,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists pens (
  id text primary key,
  title text not null default 'Untitled',
  kind text not null default 'frontend',
  language text,
  html text not null default '',
  css text not null default '',
  js text not null default '',
  code text not null default '',
  files jsonb,
  folders jsonb,
  owner_key uuid not null,
  user_id uuid references users(id) on delete cascade,
  visibility text not null default 'public',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  view_count integer not null default 0
);

create index if not exists idx_pens_user_id on pens(user_id);
create index if not exists idx_pens_created_at on pens(created_at desc);
