-- Koreman Supplier Portal: Supabase / Postgres schema
-- Mirrors src/types.ts. Run this in the Supabase SQL editor when switching
-- from the local browser store to Supabase. Not applied anywhere yet.

create extension if not exists pgcrypto;

create table suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_name text,
  email text,
  phone text,
  address text,
  country text,
  currency text not null default 'EUR',
  payment_terms_days int not null default 30,
  created_at timestamptz not null default now()
);

-- One row per login. Auth itself is handled by Supabase Auth (auth.users).
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  name text not null,
  role text not null check (role in ('admin', 'supplier')),
  supplier_id uuid references suppliers(id),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (role = 'admin' or supplier_id is not null)
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  number text unique not null,
  supplier_id uuid not null references suppliers(id),
  order_date date not null default current_date,
  required_by date,
  notes text,
  kind text not null default 'order' check (kind in ('order', 'proposal')),
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table shipments (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references suppliers(id),
  reference text not null,
  method text not null default 'sea' check (method in ('sea', 'air', 'courier', 'road')),
  carrier text,
  tracking_number text,
  status text not null default 'preparing' check (status in ('preparing', 'shipped', 'arrived')),
  departure_date date,
  eta_date date,
  arrived_date date,
  notes text,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  supplier_id uuid not null references suppliers(id),
  line_no int not null,
  kind text not null default 'rug' check (kind in ('rug', 'sample', 'other')),
  design text not null,
  quality text,
  color text,
  shape text default 'rectangle' check (shape in ('rectangle', 'round', 'oval', 'custom')),
  width_cm numeric,
  length_cm numeric,
  quantity numeric not null default 1,
  pricing_unit text not null default 'm2' check (pricing_unit in ('piece', 'm2')),
  unit_price numeric,
  customer_reference text,
  koreman_note text,
  supplier_note text,
  status text not null default 'new'
    check (status in ('new', 'confirmed', 'in_production', 'ready', 'shipped', 'delivered', 'on_hold', 'cancelled')),
  confirmed_date date,
  production_start_date date,
  expected_ready_date date,
  ready_date date,
  shipment_id uuid references shipments(id) on delete set null,
  package_no text,
  net_weight_kg numeric,
  gross_weight_kg numeric,
  approval text check (approval in ('pending', 'approved', 'rejected')), -- null = created by Koreman
  created_by uuid references profiles(id),
  updated_at timestamptz not null default now()
);
create index on items (supplier_id, status);
create index on items (order_id);
create index on items (shipment_id);

create table invoices (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references suppliers(id),
  number text not null,
  date date not null default current_date,
  due_date date,
  currency text not null default 'EUR',
  shipment_id uuid references shipments(id) on delete set null,
  notes text,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  unique (supplier_id, number)
);

create table invoice_lines (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references invoices(id) on delete cascade,
  item_id uuid references items(id) on delete set null,
  description text not null,
  quantity numeric not null default 1,
  unit_price numeric not null default 0
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references invoices(id) on delete cascade,
  date date not null default current_date,
  amount numeric not null check (amount > 0),
  reference text,
  created_by uuid references profiles(id)
);

create table events (
  id uuid primary key default gen_random_uuid(),
  at timestamptz not null default now(),
  user_id uuid references profiles(id),
  supplier_id uuid references suppliers(id),
  entity text not null,
  entity_id uuid not null,
  text text not null
);
create index on events (supplier_id, at desc);

-- ------------------------------------------------------------------ RLS
-- Admins see everything; a supplier only sees rows of its own supplier_id.

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin' and active)
$$;

create or replace function my_supplier_id() returns uuid
language sql stable security definer set search_path = public as $$
  select supplier_id from profiles where id = auth.uid() and active
$$;

alter table suppliers enable row level security;
alter table profiles enable row level security;
alter table orders enable row level security;
alter table items enable row level security;
alter table shipments enable row level security;
alter table invoices enable row level security;
alter table invoice_lines enable row level security;
alter table payments enable row level security;
alter table events enable row level security;

create policy admin_all on suppliers for all using (is_admin()) with check (is_admin());
create policy supplier_read on suppliers for select using (id = my_supplier_id());

create policy admin_all on profiles for all using (is_admin()) with check (is_admin());
create policy self_read on profiles for select using (id = auth.uid());

create policy admin_all on orders for all using (is_admin()) with check (is_admin());
create policy supplier_read on orders for select using (supplier_id = my_supplier_id());
create policy supplier_insert on orders for insert with check (supplier_id = my_supplier_id() and created_by = auth.uid());

create policy admin_all on items for all using (is_admin()) with check (is_admin());
create policy supplier_read on items for select using (supplier_id = my_supplier_id());
create policy supplier_insert on items for insert with check (supplier_id = my_supplier_id() and approval = 'pending');
create policy supplier_update on items for update using (supplier_id = my_supplier_id()) with check (supplier_id = my_supplier_id());

create policy admin_all on shipments for all using (is_admin()) with check (is_admin());
create policy supplier_all on shipments for all using (supplier_id = my_supplier_id()) with check (supplier_id = my_supplier_id());

create policy admin_all on invoices for all using (is_admin()) with check (is_admin());
create policy supplier_all on invoices for all using (supplier_id = my_supplier_id()) with check (supplier_id = my_supplier_id());

create policy admin_all on invoice_lines for all using (is_admin()) with check (is_admin());
create policy supplier_all on invoice_lines for all
  using (exists (select 1 from invoices i where i.id = invoice_id and i.supplier_id = my_supplier_id()))
  with check (exists (select 1 from invoices i where i.id = invoice_id and i.supplier_id = my_supplier_id()));

create policy admin_all on payments for all using (is_admin()) with check (is_admin());
create policy supplier_read on payments for select
  using (exists (select 1 from invoices i where i.id = invoice_id and i.supplier_id = my_supplier_id()));

create policy admin_all on events for all using (is_admin()) with check (is_admin());
create policy supplier_read on events for select using (supplier_id = my_supplier_id());
create policy supplier_insert on events for insert with check (supplier_id = my_supplier_id() and user_id = auth.uid());

-- Note: column-level limits for suppliers on `items` (they may not change
-- price, design, koreman_note, …) should be enforced with a trigger or by
-- routing supplier updates through an RPC function when Supabase is linked.
