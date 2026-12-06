-- =====================================================================
--  بوابة الكنترول — «الدخول المباشر» بدون حساب Google
--  شغّل هذا الملف مرة واحدة من Supabase ← SQL Editor ← Run (بعد control_portal.sql).
--  يمكن تشغيله أكثر من مرة دون ضرر.
--  بعده: من يختار «بوابة الكنترول» في موقع مشكاة يُحوَّل مباشرة إلى صفحة دخول تطبيق الكنترول،
--  ويبقى دخول Google خيارًا يمكن الرجوع إليه من لوحة المدير.
-- =====================================================================

-- 1) وضع الدخول: true = مباشر إلى التطبيق، false = بحساب Google المصرّح له (الوضع القديم)
alter table public.control_portal_settings add column if not exists direct boolean not null default true;

-- 2) دالة الزائر: تُرجع رابط التطبيق إن كانت البوابة ظاهرة والوضع مباشر، وتسجّل الزيارة
create or replace function public.control_portal_entry(p_ua text default null)
returns json language plpgsql security definer set search_path = public as $$
declare v_set public.control_portal_settings;
begin
  select * into v_set from public.control_portal_settings where id = 1;
  if v_set is null or not v_set.visible then return json_build_object('visible', false); end if;
  if not v_set.direct then return json_build_object('visible', true, 'direct', false); end if;
  insert into public.control_portal_events (action, item, user_agent) values ('visit', v_set.app_url, left(p_ua, 400));
  return json_build_object('visible', true, 'direct', true, 'app_url', v_set.app_url, 'notice', v_set.notice);
end $$;

-- 3) تبديل وضع الدخول (صاحب التطبيق فقط)
create or replace function public.control_portal_set_direct(p_direct boolean)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public.is_app_owner() then raise exception 'not_owner'; end if;
  update public.control_portal_settings set direct = coalesce(p_direct, direct), updated_at = now() where id = 1;
  return true;
end $$;

-- 4) بيانات لوحة المدير: نفس السابقة + وضع الدخول وإحصاءات الزيارات المباشرة
create or replace function public.control_portal_admin_get()
returns json language plpgsql stable security definer set search_path = public as $$
declare v_set public.control_portal_settings;
begin
  if not public.is_app_owner() then raise exception 'not_owner'; end if;
  select * into v_set from public.control_portal_settings where id = 1;
  return json_build_object(
    'visible', v_set.visible, 'app_url', v_set.app_url, 'notice', v_set.notice, 'direct', v_set.direct,
    'users', coalesce((select json_agg(x order by x.created_at desc) from (
      select u.id, u.name, u.email, u.active, u.note, u.created_at, u.last_login,
        (select count(*) from public.control_portal_events e where e.user_id = u.id and e.action = 'login') as logins,
        (select count(*) from public.control_portal_events e where e.user_id = u.id and e.action = 'open_app') as opens
      from public.control_portal_users u) x), '[]'::json),
    'stats', json_build_object(
      'logins_today', (select count(*) from public.control_portal_events where action = 'login' and at > date_trunc('day', now())),
      'opens_total',  (select count(*) from public.control_portal_events where action = 'open_app'),
      'denied_today', (select count(*) from public.control_portal_events where action = 'denied' and at > date_trunc('day', now())),
      'visits_today', (select count(*) from public.control_portal_events where action = 'visit' and at > date_trunc('day', now())),
      'visits_total', (select count(*) from public.control_portal_events where action = 'visit')));
end $$;

grant execute on function public.control_portal_entry(text)        to anon, authenticated;
grant execute on function public.control_portal_set_direct(boolean) to authenticated;
grant execute on function public.control_portal_admin_get()         to authenticated;
