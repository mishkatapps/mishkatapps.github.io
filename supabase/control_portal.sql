-- =====================================================================
--  بوابة الكنترول — مخطط قاعدة البيانات (مشروع Supabase: mishkatapps-budget)
--  شغّل هذا الملف كاملاً مرة واحدة من SQL Editor ثم اضغط Run.
--  يعتمد على الدالة الموجودة public.is_app_owner() وجدول public.app_owners.
--  الدخول بحساب Google (Supabase Auth)، والمسموح لهم قائمة بريد يديرها صاحب التطبيق من لوحة مدير مشكاة.
--  يمكن تشغيله أكثر من مرة دون ضرر.
-- =====================================================================

-- 1) الإعدادات: ظهور البوابة ورابط تطبيق الكنترول
create table if not exists public.control_portal_settings (
  id          int primary key default 1 check (id = 1),
  visible     boolean not null default false,
  app_url     text not null default 'https://studyplanmang2026-star.github.io/Postgraduate-Control/',
  notice      text,
  updated_at  timestamptz not null default now()
);
insert into public.control_portal_settings (id) values (1) on conflict (id) do nothing;

-- 2) الحسابات المصرّح لها (بريد Google)
create table if not exists public.control_portal_users (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) between 1 and 120),
  email       text not null unique check (email = lower(trim(email)) and email like '%_@_%'),
  active      boolean not null default true,
  note        text,
  created_at  timestamptz not null default now(),
  last_login  timestamptz
);

-- 3) سجل النشاط
create table if not exists public.control_portal_events (
  id          bigint generated always as identity primary key,
  at          timestamptz not null default now(),
  user_id     uuid references public.control_portal_users(id) on delete set null,
  user_name   text,
  email       text,
  action      text not null,
  item        text,
  user_agent  text
);
create index if not exists control_portal_events_at_idx    on public.control_portal_events (at desc);
create index if not exists control_portal_events_user_idx  on public.control_portal_events (user_id, at desc);
create index if not exists control_portal_events_email_idx on public.control_portal_events (email, at desc);

alter table public.control_portal_settings enable row level security;
alter table public.control_portal_users    enable row level security;
alter table public.control_portal_events   enable row level security;
revoke all on public.control_portal_settings, public.control_portal_users, public.control_portal_events from anon, authenticated;

-- بريد المستخدم الحالي من رمز Google (لا يُقبل الدخول المجهول)
create or replace function public.control_portal_email()
returns text language sql stable security definer set search_path = public as $$
  select case when coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then null
    else nullif(lower(trim(auth.jwt() ->> 'email')), '') end;
$$;

-- ---------------------------------------------------------------------
--  دوال الزائر (البوابة)
-- ---------------------------------------------------------------------
create or replace function public.control_portal_status()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select visible from public.control_portal_settings where id = 1), false);
$$;

-- من أنا؟ مع تسجيل الدخول في السجل عند p_login = true
create or replace function public.control_portal_me(p_login boolean default false, p_ua text default null)
returns json language plpgsql security definer set search_path = public as $$
declare v_email text := public.control_portal_email(); v_user public.control_portal_users; v_set public.control_portal_settings;
begin
  if not public.control_portal_status() then return json_build_object('ok', false, 'reason', 'closed'); end if;
  if v_email is null then return json_build_object('ok', false, 'reason', 'no_session'); end if;
  select * into v_user from public.control_portal_users where email = v_email and active;
  if v_user.id is null then
    if p_login and not exists (select 1 from public.control_portal_events where email = v_email and action = 'denied' and at > now() - interval '2 minutes') then
      insert into public.control_portal_events (email, action, user_agent) values (v_email, 'denied', left(p_ua, 300));
    end if;
    return json_build_object('ok', false, 'reason', 'denied', 'email', v_email);
  end if;
  select * into v_set from public.control_portal_settings where id = 1;
  if p_login then
    update public.control_portal_users set last_login = now() where id = v_user.id;
    insert into public.control_portal_events (user_id, user_name, email, action, user_agent)
      values (v_user.id, v_user.name, v_email, 'login', left(p_ua, 300));
  end if;
  return json_build_object('ok', true, 'name', v_user.name, 'email', v_email, 'app_url', v_set.app_url, 'notice', v_set.notice);
end $$;

create or replace function public.control_portal_log(p_action text, p_item text default null)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_email text := public.control_portal_email(); v_user public.control_portal_users;
begin
  if p_action not in ('open_app', 'logout') then return false; end if;
  select * into v_user from public.control_portal_users where email = v_email and active;
  if v_user.id is null or not public.control_portal_status() then return false; end if;
  insert into public.control_portal_events (user_id, user_name, email, action, item)
    values (v_user.id, v_user.name, v_email, p_action, left(p_item, 300));
  return true;
end $$;

-- ---------------------------------------------------------------------
--  دوال المدير (صاحب التطبيق فقط)
-- ---------------------------------------------------------------------
create or replace function public.control_portal_admin_get()
returns json language plpgsql stable security definer set search_path = public as $$
declare v_set public.control_portal_settings;
begin
  if not public.is_app_owner() then raise exception 'not_owner'; end if;
  select * into v_set from public.control_portal_settings where id = 1;
  return json_build_object(
    'visible', v_set.visible, 'app_url', v_set.app_url, 'notice', v_set.notice,
    'users', coalesce((select json_agg(x order by x.created_at desc) from (
      select u.id, u.name, u.email, u.active, u.note, u.created_at, u.last_login,
        (select count(*) from public.control_portal_events e where e.user_id = u.id and e.action = 'login') as logins,
        (select count(*) from public.control_portal_events e where e.user_id = u.id and e.action = 'open_app') as opens
      from public.control_portal_users u) x), '[]'::json),
    'stats', json_build_object(
      'logins_today', (select count(*) from public.control_portal_events where action = 'login' and at > date_trunc('day', now())),
      'opens_total',  (select count(*) from public.control_portal_events where action = 'open_app'),
      'denied_today', (select count(*) from public.control_portal_events where action = 'denied' and at > date_trunc('day', now()))));
end $$;

create or replace function public.control_portal_set(p_visible boolean, p_app_url text, p_notice text default null)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public.is_app_owner() then raise exception 'not_owner'; end if;
  if p_app_url is null or p_app_url !~ '^https://' then raise exception 'رابط التطبيق يجب أن يبدأ بـ https://'; end if;
  update public.control_portal_settings set visible = coalesce(p_visible, visible), app_url = trim(p_app_url),
    notice = nullif(trim(coalesce(p_notice, '')), ''), updated_at = now() where id = 1;
  return true;
end $$;

create or replace function public.control_portal_user_save(p_id uuid, p_name text, p_email text, p_active boolean, p_note text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public.is_app_owner() then raise exception 'not_owner'; end if;
  if p_id is null then
    insert into public.control_portal_users (name, email, active, note)
      values (trim(p_name), lower(trim(p_email)), coalesce(p_active, true), nullif(trim(coalesce(p_note, '')), '')) returning id into v_id;
  else
    update public.control_portal_users set name = trim(p_name), email = lower(trim(p_email)), active = coalesce(p_active, true),
      note = nullif(trim(coalesce(p_note, '')), '') where id = p_id returning id into v_id;
  end if;
  return v_id;
end $$;

create or replace function public.control_portal_user_delete(p_id uuid)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public.is_app_owner() then raise exception 'not_owner'; end if;
  delete from public.control_portal_users where id = p_id;
  return true;
end $$;

create or replace function public.control_portal_events_list(p_from timestamptz default null, p_to timestamptz default null,
  p_user uuid default null, p_action text default null, p_limit int default 500)
returns setof public.control_portal_events language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_app_owner() then raise exception 'not_owner'; end if;
  return query select * from public.control_portal_events e
    where (p_from is null or e.at >= p_from) and (p_to is null or e.at < p_to)
      and (p_user is null or e.user_id = p_user) and (p_action is null or e.action = p_action)
    order by e.at desc limit least(greatest(coalesce(p_limit, 500), 1), 5000);
end $$;

revoke execute on function public.control_portal_email() from public, anon;
grant execute on function public.control_portal_email()                         to authenticated;
grant execute on function public.control_portal_status()                        to anon, authenticated;
grant execute on function public.control_portal_me(boolean, text)               to authenticated;
grant execute on function public.control_portal_log(text, text)                 to authenticated;
grant execute on function public.control_portal_admin_get()                     to authenticated;
grant execute on function public.control_portal_set(boolean, text, text)        to authenticated;
grant execute on function public.control_portal_user_save(uuid, text, text, boolean, text) to authenticated;
grant execute on function public.control_portal_user_delete(uuid)               to authenticated;
grant execute on function public.control_portal_events_list(timestamptz, timestamptz, uuid, text, int) to authenticated;
