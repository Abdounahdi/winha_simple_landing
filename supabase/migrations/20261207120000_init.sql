-- Winha: product, store settings, orders and the admins allowed into the backoffice.
--
-- Security model
--   * Every table has row level security on. Visitors (anon) get no table access at all.
--   * Visitors can do exactly two things, through functions:
--       store_info()  — read the public price, delivery fee and availability
--       place_order() — create an order (price and fee are taken from here, never from the browser)
--   * Signed-in users listed in public.admins can read everything and update
--     order status, product and settings.

-- ─── Types ──────────────────────────────────────────────────────────

create type public.order_status as enum ('new', 'confirmed', 'shipped', 'delivered', 'cancelled');

-- ─── Tables ─────────────────────────────────────────────────────────

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- One row only (id = 1): Winha sells a single game.
create table public.product (
  id smallint primary key default 1 check (id = 1),
  name text not null check (char_length(name) between 1 and 120),
  sku text not null,
  price integer not null check (price between 0 and 100000),
  stock integer not null check (stock >= 0),
  low_stock_at integer not null default 80 check (low_stock_at >= 0),
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

-- One row only (id = 1).
create table public.settings (
  id smallint primary key default 1 check (id = 1),
  store_name text not null check (char_length(store_name) between 1 and 80),
  contact_email text not null default '' check (char_length(contact_email) <= 200),
  contact_phone text not null default '' check (char_length(contact_phone) <= 40),
  delivery_fee integer not null check (delivery_fee between 0 and 10000),
  delivery_days text not null default '2–4' check (char_length(delivery_days) <= 20),
  free_delivery_from integer check (free_delivery_from >= 0),
  notify_new_orders boolean not null default true,
  notify_low_stock boolean not null default true,
  updated_at timestamptz not null default now()
);

create table public.orders (
  id text primary key,
  created_at timestamptz not null default now(),
  status public.order_status not null default 'new',
  full_name text not null check (char_length(full_name) between 3 and 120),
  phone text not null check (phone ~ '^[2-9][0-9]{7}$'),
  email text not null default '' check (email = '' or (char_length(email) <= 200 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]{2,}$')),
  governorate text not null check (governorate in (
    'tunis', 'ariana', 'ben-arous', 'manouba', 'nabeul', 'zaghouan', 'bizerte', 'beja',
    'jendouba', 'kef', 'siliana', 'sousse', 'monastir', 'mahdia', 'sfax', 'kairouan',
    'kasserine', 'sidi-bouzid', 'gabes', 'medenine', 'tataouine', 'gafsa', 'tozeur', 'kebili'
  )),
  city text not null check (char_length(city) between 2 and 80),
  address text not null check (char_length(address) between 5 and 300),
  note text not null default '' check (char_length(note) <= 500),
  quantity integer not null check (quantity between 1 and 10),
  unit_price integer not null check (unit_price >= 0),
  delivery_fee integer not null check (delivery_fee >= 0),
  total integer not null check (total >= 0),
  lang text not null default 'en' check (lang in ('en', 'fr', 'ar'))
);

create index orders_created_at_idx on public.orders (created_at desc);
create index orders_status_idx on public.orders (status);
create index orders_phone_idx on public.orders (phone);

-- Status history, written by triggers only.
create table public.order_events (
  id bigint generated always as identity primary key,
  order_id text not null references public.orders (id) on delete cascade,
  status public.order_status not null,
  at timestamptz not null default now(),
  by_user uuid references auth.users (id) on delete set null
);

create index order_events_order_idx on public.order_events (order_id, at);

-- ─── Starting data (placeholder prices, change them in the backoffice) ──

insert into public.product (name, sku, price, stock, low_stock_at)
values ('Winha — the quick-eye card game', 'WINHA-001', 49, 100, 20);

insert into public.settings (store_name, delivery_fee)
values ('Winha', 7);

-- ─── Helpers ────────────────────────────────────────────────────────

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

-- ─── Row level security ─────────────────────────────────────────────

alter table public.admins enable row level security;
alter table public.product enable row level security;
alter table public.settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_events enable row level security;

-- Visitors never touch the tables directly; signed-in users only through the policies below.
revoke all on public.admins, public.product, public.settings, public.orders, public.order_events from anon;
revoke all on public.admins, public.product, public.settings, public.orders, public.order_events from authenticated;

grant select on public.admins to authenticated;
grant select, update (name, price, stock, low_stock_at, active, updated_at) on public.product to authenticated;
grant select, update (store_name, contact_email, contact_phone, delivery_fee, delivery_days, free_delivery_from, notify_new_orders, notify_low_stock, updated_at) on public.settings to authenticated;
grant select, update (status) on public.orders to authenticated;
grant select on public.order_events to authenticated;

-- A user can see whether they themselves are an admin, nothing more.
create policy "own admin row" on public.admins
  for select to authenticated using (user_id = (select auth.uid()));

create policy "admins read product" on public.product
  for select to authenticated using ((select public.is_admin()));
create policy "admins update product" on public.product
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "admins read settings" on public.settings
  for select to authenticated using ((select public.is_admin()));
create policy "admins update settings" on public.settings
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "admins read orders" on public.orders
  for select to authenticated using ((select public.is_admin()));
create policy "admins update orders" on public.orders
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "admins read order events" on public.order_events
  for select to authenticated using ((select public.is_admin()));

-- ─── Status changes ─────────────────────────────────────────────────

-- Logs every status change, keeps the flow sane and puts stock back on cancel.
create function public.on_order_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    if old.status in ('cancelled', 'delivered') then
      raise exception 'order % is already %', old.id, old.status using errcode = 'P0001';
    end if;

    insert into public.order_events (order_id, status, by_user)
    values (new.id, new.status, (select auth.uid()));

    if new.status = 'cancelled' then
      update public.product set stock = stock + old.quantity, updated_at = now() where id = 1;
    end if;
  end if;
  return new;
end;
$$;

create trigger orders_status_change
  before update of status on public.orders
  for each row execute function public.on_order_status_change();

-- ─── Public functions ───────────────────────────────────────────────

-- What the site needs to show the price and whether the game can be ordered.
create function public.store_info()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'price', p.price,
    'deliveryFee', s.delivery_fee,
    'freeDeliveryFrom', s.free_delivery_from,
    'deliveryDays', s.delivery_days,
    'available', p.active and p.stock > 0,
    'maxQuantity', least(10, p.stock)
  )
  from public.product p, public.settings s
  where p.id = 1 and s.id = 1;
$$;

-- Places an order in one go: checks availability, prices it, saves it, lowers the stock.
-- The table constraints validate every field again.
create function public.place_order(
  p_full_name text,
  p_phone text,
  p_email text,
  p_governorate text,
  p_city text,
  p_address text,
  p_note text,
  p_quantity integer,
  p_lang text default 'en'
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_product public.product;
  v_settings public.settings;
  v_subtotal integer;
  v_fee integer;
  v_id text;
  v_created timestamptz;
  v_tries integer := 0;
  -- no 0/O or 1/I/L, so the number is easy to read out over the phone
  v_alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  if p_quantity is null or p_quantity < 1 or p_quantity > 10 then
    raise exception 'invalid_quantity' using errcode = 'P0001';
  end if;

  -- lock the product row so two orders can't sell the same last game
  select * into v_product from public.product where id = 1 for update;
  if not found or not v_product.active then
    raise exception 'unavailable' using errcode = 'P0001';
  end if;
  if v_product.stock < p_quantity then
    raise exception 'out_of_stock' using errcode = 'P0001';
  end if;

  select * into v_settings from public.settings where id = 1;

  v_subtotal := p_quantity * v_product.price;
  v_fee := case
    when v_settings.free_delivery_from is not null and v_subtotal >= v_settings.free_delivery_from then 0
    else v_settings.delivery_fee
  end;

  loop
    v_id := 'WH-' || (
      select string_agg(substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::integer, 1), '')
      from generate_series(1, 6)
    );
    begin
      insert into public.orders (
        id, full_name, phone, email, governorate, city, address, note,
        quantity, unit_price, delivery_fee, total, lang
      ) values (
        v_id,
        btrim(regexp_replace(coalesce(p_full_name, ''), '\s+', ' ', 'g')),
        btrim(coalesce(p_phone, '')),
        lower(btrim(coalesce(p_email, ''))),
        coalesce(p_governorate, ''),
        btrim(coalesce(p_city, '')),
        btrim(coalesce(p_address, '')),
        btrim(coalesce(p_note, '')),
        p_quantity,
        v_product.price,
        v_fee,
        v_subtotal + v_fee,
        case when p_lang in ('en', 'fr', 'ar') then p_lang else 'en' end
      )
      returning created_at into v_created;
      exit;
    exception when unique_violation then
      v_tries := v_tries + 1;
      if v_tries >= 5 then raise; end if;
    end;
  end loop;

  update public.product set stock = stock - p_quantity, updated_at = now() where id = 1;
  insert into public.order_events (order_id, status, at) values (v_id, 'new', v_created);

  return jsonb_build_object(
    'id', v_id,
    'createdAt', v_created,
    'unitPrice', v_product.price,
    'deliveryFee', v_fee,
    'subtotal', v_subtotal,
    'total', v_subtotal + v_fee
  );
end;
$$;

-- Functions are executable by everyone by default in Postgres: lock them down.
revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.on_order_status_change() from public, anon, authenticated;
revoke execute on function public.store_info() from public;
revoke execute on function public.place_order(text, text, text, text, text, text, text, integer, text) from public;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.store_info() to anon, authenticated;
grant execute on function public.place_order(text, text, text, text, text, text, text, integer, text) to anon, authenticated;
