-- Allow a price with one decimal (e.g. 59.5 TND).
-- Order totals follow, since they are built from the price.

alter table public.product
  alter column price type numeric(7, 1);

alter table public.orders
  alter column unit_price type numeric(7, 1),
  alter column total type numeric(9, 1);

-- Same function as before, with a decimal subtotal.
create or replace function public.place_order(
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
  v_subtotal numeric(9, 1);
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
