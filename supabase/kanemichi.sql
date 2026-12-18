insert into storage.buckets (id, name, public)
values ('kanemichi-backups', 'kanemichi-backups', false)
on conflict (id) do nothing;

create policy "Kanemichi owners read backups"
on storage.objects for select to authenticated
using (bucket_id = 'kanemichi-backups' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Kanemichi owners create backups"
on storage.objects for insert to authenticated
with check (bucket_id = 'kanemichi-backups' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Kanemichi owners update backups"
on storage.objects for update to authenticated
using (bucket_id = 'kanemichi-backups' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'kanemichi-backups' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Kanemichi owners remove backups"
on storage.objects for delete to authenticated
using (bucket_id = 'kanemichi-backups' and (storage.foldername(name))[1] = (select auth.uid())::text);
