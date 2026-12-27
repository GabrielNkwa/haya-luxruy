-- Safe to run again: every statement is "if not exists".
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  name text not null default '',
  password_hash text not null,
  -- Only 'owner' is used today. 'admin' and 'staff' are reserved for multi-user support.
  role text not null default 'owner' check (role in ('owner', 'admin', 'staff')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists login_attempts (
  email text not null,
  at timestamptz not null default now()
);
create index if not exists login_attempts_email_at on login_attempts (email, at);

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category text not null check (category in ('sets','necklaces','earrings','bracelets','rings','accessories')),
  price integer check (price is null or price >= 0),
  description text not null default '',
  status text not null default 'available' check (status in ('available','sold_out','hidden')),
  featured boolean not null default false,
  images jsonb not null default '[]'::jsonb,
  enquiries integer not null default 0,
  created_by uuid references users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_listing on products (status, category, created_at desc);
