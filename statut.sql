-- Statuts privés et « vues » : coller dans Supabase > SQL Editor, puis Run (une fois)
drop policy read on videos;
create policy read on videos for select using (
  coalesce(caption,'') not like '[status:%' or user_id = auth.uid() or caption like '[status:tous]%'
  or (caption like '[status:abonnes]%' and exists (select 1 from follows f where f.user_id = auth.uid() and f.target_id = videos.user_id))
  or (caption like '[status:amis]%' and exists (select 1 from follows f where f.user_id = auth.uid() and f.target_id = videos.user_id)
      and exists (select 1 from follows g where g.user_id = videos.user_id and g.target_id = auth.uid()))
);
create table status_views (
  video_id bigint references videos on delete cascade,
  user_id uuid default auth.uid() references profiles on delete cascade,
  primary key (video_id, user_id)
);
alter table status_views enable row level security;
create policy add on status_views for insert to authenticated with check (user_id = auth.uid());
create policy read on status_views for select using (
  user_id = auth.uid() or exists (select 1 from videos v where v.id = video_id and v.user_id = auth.uid()));
grant select, insert on status_views to authenticated;
