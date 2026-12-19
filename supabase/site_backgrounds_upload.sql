-- =====================================================================
--  رفع صور الخلفيات من لوحة مدير مشكاة — مخزن الصور (Supabase Storage)
--  شغّل هذا الملف مرة واحدة من SQL Editor ثم اضغط Run (بعد ملف site_backgrounds.sql).
--  الصور عامة للقراءة (لأنها خلفيات للموقع)، والرفع والحذف لمدير مشكاة وحده.
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('site-bg', 'site-bg', true, 8388608, array['image/webp','image/jpeg','image/png'])
  on conflict (id) do update set public = true, file_size_limit = 8388608, allowed_mime_types = array['image/webp','image/jpeg','image/png'];

drop policy if exists "site bg owner insert" on storage.objects;
drop policy if exists "site bg owner update" on storage.objects;
drop policy if exists "site bg owner delete" on storage.objects;

create policy "site bg owner insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'site-bg' and public.is_app_owner());
create policy "site bg owner update" on storage.objects for update to authenticated
  using (bucket_id = 'site-bg' and public.is_app_owner()) with check (bucket_id = 'site-bg' and public.is_app_owner());
create policy "site bg owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'site-bg' and public.is_app_owner());
