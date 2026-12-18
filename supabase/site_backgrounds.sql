-- =====================================================================
--  خلفيات الموقع (الموقع التجريبي) — مخطط قاعدة البيانات (مشروع Supabase: mishkatapps-budget)
--  شغّل هذا الملف كاملاً مرة واحدة من SQL Editor ثم اضغط Run.
--  يعتمد على الدالة الموجودة public.is_app_owner() (نفس بوابة الكنترول والترفيه).
--  الفكرة: إعدادات نظام الخلفيات محفوظة كصف واحد (JSON)؛ الزوار يقرؤونها، ومدير مشكاة وحده يغيّرها.
--  يمكن تشغيله أكثر من مرة دون ضرر. للإزالة: آخر الملف.
-- =====================================================================

create table if not exists public.site_bg_settings (
  id          int primary key default 1 check (id = 1),
  config      jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);
insert into public.site_bg_settings (id) values (1) on conflict (id) do nothing;
alter table public.site_bg_settings enable row level security;

-- قراءة الإعدادات (للجميع)
create or replace function public.site_bg_get()
returns jsonb language sql stable security definer set search_path = public as $$
  select config || jsonb_build_object('updated_at', updated_at) from public.site_bg_settings where id = 1;
$$;

-- حفظ الإعدادات (صاحب التطبيق فقط)
create or replace function public.site_bg_set(p_config jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public.is_app_owner() then raise exception 'not_owner'; end if;
  if p_config is null or jsonb_typeof(p_config) <> 'object' then raise exception 'إعدادات غير صالحة'; end if;
  if length(p_config::text) > 60000 then raise exception 'الإعدادات أكبر من المسموح'; end if;
  update public.site_bg_settings set config = p_config - 'updated_at', updated_at = now() where id = 1;
  return true;
end $$;

revoke execute on function public.site_bg_set(jsonb) from public, anon;
grant execute on function public.site_bg_get()          to anon, authenticated;
grant execute on function public.site_bg_set(jsonb)     to authenticated;

-- =====================================================================
--  للإزالة نهائيًا (شغّل السطرين دول لوحدهم):
-- drop function if exists public.site_bg_set(jsonb), public.site_bg_get();
-- drop table if exists public.site_bg_settings;
-- =====================================================================
