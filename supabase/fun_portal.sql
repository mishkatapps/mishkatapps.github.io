-- =====================================================================
--  بوابة الترفيه (مؤقتة) — مخطط قاعدة البيانات (مشروع Supabase: mishkatapps-budget)
--  شغّل هذا الملف كاملاً مرة واحدة من SQL Editor ثم اضغط Run.
--  يعتمد على الدالة الموجودة public.is_app_owner() (نفس بوابة الكنترول).
--  الفكرة: الزائر يدخل بحساب Google ويطلب الدخول، ومدير مشكاة يوافق أو يرفض أو يلغي الموافقة من لوحته.
--  البوابة تُقفل وحدها بعد «موعد الإغلاق» لو اتحدد، أو يدويًا من اللوحة.
--  يمكن تشغيله أكثر من مرة دون ضرر. لإزالة البوابة نهائيًا: آخر الملف.
-- =====================================================================

-- 1) الإعدادات: ظهور البوابة وموعد إغلاقها التلقائي وتنبيه للزوار
create table if not exists public.fun_portal_settings (
  id          int primary key default 1 check (id = 1),
  visible     boolean not null default false,
  closes_at   timestamptz,
  notice      text,
  updated_at  timestamptz not null default now()
);
insert into public.fun_portal_settings (id) values (1) on conflict (id) do nothing;

-- 2) طلبات الدخول (طلب واحد لكل بريد Google)
create table if not exists public.fun_portal_requests (
  id          uuid primary key default gen_random_uuid(),
  email       text not null unique check (email = lower(trim(email)) and email like '%_@_%'),
  name        text not null check (length(trim(name)) between 1 and 120),
  message     text,
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'revoked')),
  created_at  timestamptz not null default now(),
  decided_at  timestamptz,
  last_seen   timestamptz,
  visits      int not null default 0,
  plays       int not null default 0
);
create index if not exists fun_portal_requests_status_idx on public.fun_portal_requests (status, created_at desc);

alter table public.fun_portal_settings enable row level security;
alter table public.fun_portal_requests enable row level security;
revoke all on public.fun_portal_settings, public.fun_portal_requests from anon, authenticated;

-- بريد المستخدم الحالي من رمز Google (لا يُقبل الدخول المجهول)
create or replace function public.fun_portal_email()
returns text language sql stable security definer set search_path = public as $$
  select case when coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then null
    else nullif(lower(trim(auth.jwt() ->> 'email')), '') end;
$$;

-- البوابة مفتوحة؟ (ظاهرة ولم يأتِ موعد الإغلاق)
create or replace function public.fun_portal_status()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select visible and (closes_at is null or closes_at > now()) from public.fun_portal_settings where id = 1), false);
$$;

-- ---------------------------------------------------------------------
--  دوال الزائر
-- ---------------------------------------------------------------------
-- حالتي: closed | no_session | none | pending | approved | rejected | revoked
create or replace function public.fun_portal_me(p_visit boolean default false)
returns json language plpgsql security definer set search_path = public as $$
declare v_email text := public.fun_portal_email(); v_req public.fun_portal_requests; v_set public.fun_portal_settings;
begin
  if not public.fun_portal_status() then return json_build_object('state', 'closed'); end if;
  if v_email is null then return json_build_object('state', 'no_session'); end if;
  select * into v_set from public.fun_portal_settings where id = 1;
  select * into v_req from public.fun_portal_requests where email = v_email;
  if v_req.id is null then return json_build_object('state', 'none', 'email', v_email); end if;
  if v_req.status = 'approved' and p_visit then
    update public.fun_portal_requests set last_seen = now(), visits = visits + 1 where id = v_req.id;
  end if;
  return json_build_object('state', v_req.status, 'email', v_email, 'name', v_req.name,
    'notice', case when v_req.status = 'approved' then v_set.notice end,
    'closes_at', case when v_req.status = 'approved' then v_set.closes_at end);
end $$;

-- طلب الدخول (مرة واحدة؛ المرفوض أو الملغى لا يعيد الطلب إلا لو حذف المدير طلبه)
create or replace function public.fun_portal_request(p_name text, p_message text default null)
returns text language plpgsql security definer set search_path = public as $$
declare v_email text := public.fun_portal_email(); v_status text;
begin
  if not public.fun_portal_status() then raise exception 'البوابة مقفولة حاليًا'; end if;
  if v_email is null then raise exception 'سجّل الدخول بحساب Google أولًا'; end if;
  if p_name is null or length(trim(p_name)) not between 1 and 120 then raise exception 'اكتب اسمك'; end if;
  select status into v_status from public.fun_portal_requests where email = v_email;
  if v_status is not null then return v_status; end if;
  insert into public.fun_portal_requests (email, name, message)
    values (v_email, trim(p_name), nullif(left(trim(coalesce(p_message, '')), 300), ''));
  return 'pending';
end $$;

-- عدّاد فتح الألعاب (للمتابعة فقط)
create or replace function public.fun_portal_played()
returns boolean language plpgsql security definer set search_path = public as $$
declare v_email text := public.fun_portal_email();
begin
  if not public.fun_portal_status() then return false; end if;
  update public.fun_portal_requests set plays = plays + 1, last_seen = now() where email = v_email and status = 'approved';
  return found;
end $$;

-- ---------------------------------------------------------------------
--  دوال المدير (صاحب التطبيق فقط)
-- ---------------------------------------------------------------------
create or replace function public.fun_portal_admin_get()
returns json language plpgsql stable security definer set search_path = public as $$
declare v_set public.fun_portal_settings;
begin
  if not public.is_app_owner() then raise exception 'not_owner'; end if;
  select * into v_set from public.fun_portal_settings where id = 1;
  return json_build_object(
    'visible', v_set.visible, 'closes_at', v_set.closes_at, 'notice', v_set.notice, 'open', public.fun_portal_status(),
    'requests', coalesce((select json_agg(r order by (r.status = 'pending') desc, r.created_at desc) from public.fun_portal_requests r), '[]'::json));
end $$;

create or replace function public.fun_portal_set(p_visible boolean, p_closes_at timestamptz, p_notice text default null)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public.is_app_owner() then raise exception 'not_owner'; end if;
  update public.fun_portal_settings set visible = coalesce(p_visible, visible), closes_at = p_closes_at,
    notice = nullif(left(trim(coalesce(p_notice, '')), 500), ''), updated_at = now() where id = 1;
  return true;
end $$;

-- قرار المدير: approved | rejected | revoked | pending
create or replace function public.fun_portal_decide(p_id uuid, p_status text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public.is_app_owner() then raise exception 'not_owner'; end if;
  if p_status not in ('pending', 'approved', 'rejected', 'revoked') then raise exception 'حالة غير صالحة'; end if;
  update public.fun_portal_requests set status = p_status, decided_at = now() where id = p_id;
  return found;
end $$;

-- حذف الطلب (يقدر صاحبه يطلب من جديد)
create or replace function public.fun_portal_delete(p_id uuid)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public.is_app_owner() then raise exception 'not_owner'; end if;
  delete from public.fun_portal_requests where id = p_id;
  return found;
end $$;

revoke execute on function public.fun_portal_email() from public, anon;
grant execute on function public.fun_portal_email()                              to authenticated;
grant execute on function public.fun_portal_status()                             to anon, authenticated;
grant execute on function public.fun_portal_me(boolean)                          to authenticated;
grant execute on function public.fun_portal_request(text, text)                  to authenticated;
grant execute on function public.fun_portal_played()                             to authenticated;
grant execute on function public.fun_portal_admin_get()                          to authenticated;
grant execute on function public.fun_portal_set(boolean, timestamptz, text)      to authenticated;
grant execute on function public.fun_portal_decide(uuid, text)                   to authenticated;
grant execute on function public.fun_portal_delete(uuid)                         to authenticated;

-- =====================================================================
--  إزالة البوابة نهائيًا بعد انتهاء الفترة المؤقتة (شغّل الأسطر دي لوحدها لما تحب تشيلها):
-- drop function if exists public.fun_portal_delete(uuid), public.fun_portal_decide(uuid, text),
--   public.fun_portal_set(boolean, timestamptz, text), public.fun_portal_admin_get(), public.fun_portal_played(),
--   public.fun_portal_request(text, text), public.fun_portal_me(boolean), public.fun_portal_status(), public.fun_portal_email();
-- drop table if exists public.fun_portal_requests, public.fun_portal_settings;
-- =====================================================================
