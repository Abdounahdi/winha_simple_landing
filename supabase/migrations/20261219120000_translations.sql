-- Site texts edited from the backoffice. Only the changed texts are stored:
-- anything missing here keeps the default from the code (lib/i18n/dictionaries).
-- key is the text's path in the dictionary, e.g. "hero.lead" or "faq.items.0.q".

create table public.translations (
  lang text not null check (lang in ('en', 'fr', 'ar')),
  key text not null check (char_length(key) between 1 and 200),
  value text not null check (char_length(value) <= 5000),
  updated_at timestamptz not null default now(),
  primary key (lang, key)
);

alter table public.translations enable row level security;

revoke all on public.translations from anon, authenticated;
grant select, insert, update, delete on public.translations to authenticated;

create policy "admins read translations" on public.translations
  for select to authenticated using ((select public.is_admin()));
create policy "admins add translations" on public.translations
  for insert to authenticated with check ((select public.is_admin()));
create policy "admins update translations" on public.translations
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins remove translations" on public.translations
  for delete to authenticated using ((select public.is_admin()));

-- The edited texts of one language, as { key: value }, for the public site.
create function public.site_translations(p_lang text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_object_agg(t.key, t.value), '{}'::jsonb)
  from public.translations t
  where t.lang = p_lang;
$$;

revoke execute on function public.site_translations(text) from public;
grant execute on function public.site_translations(text) to anon, authenticated;
