-- PENDING FREDERICK'S APPROVAL. This file has not been applied automatically.
-- Read-only access to Academy lesson videos under peaceful-videos/ase/.
-- Matches public.training_video_lessons: any signed-in user listed in public.staff.
-- The bucket remains private. No insert, update, or delete access is granted.

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'staff read ase lesson videos'
  ) then
    create policy "staff read ase lesson videos"
    on storage.objects for select to authenticated
    using (
      bucket_id = 'peaceful-videos'
      and left(name, 4) = 'ase/'
      and (select auth.uid()) is not null
      and exists (
        select 1
        from public.staff s
        where s.user_id = (select auth.uid())
      )
    );
  end if;
end
$$;
