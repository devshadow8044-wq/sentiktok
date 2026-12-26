-- J'aime sur les commentaires : coller dans Supabase > SQL Editor, puis Run (une fois)
create table comment_likes (
  user_id uuid not null default auth.uid() references profiles on delete cascade,
  comment_id bigint not null references comments on delete cascade,
  primary key (user_id, comment_id)
);
alter table comment_likes enable row level security;
create policy read on comment_likes for select using (true);
create policy add on comment_likes for insert to authenticated with check (user_id = auth.uid());
create policy del on comment_likes for delete using (user_id = auth.uid());
grant select on comment_likes to anon, authenticated;
grant insert, delete on comment_likes to authenticated;
