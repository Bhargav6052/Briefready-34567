create table br.visual_versions(
 id uuid primary key default gen_random_uuid(), project uuid not null references br.projects on delete cascade,
 parent uuid, kind text not null check(kind in ('Sitemap','Screen hierarchy','Wireframe','User journey','Feature dependency','Client and developer flow')),
 graph jsonb not null, actor uuid not null, created_at timestamptz not null default now(),
 unique(project,id),foreign key(project,parent) references br.visual_versions(project,id) on delete cascade
);
create table br.visual_links(
 project uuid not null,version uuid not null,requirement uuid not null,fingerprint bytea not null,
 primary key(project,version,requirement),foreign key(project,version) references br.visual_versions(project,id) on delete cascade
);
create table br.visual_feedback(
 id bigint generated always as identity primary key,project uuid not null,version uuid not null,
 actor uuid not null, kind text not null check(kind in ('Comment','Approved','Rejected')),
 body text not null check(length(body) between 1 and 2000 and body ~ '[^[:space:]]'),created_at timestamptz not null default now(),
 foreign key(project,version) references br.visual_versions(project,id) on delete cascade
);
create index on br.visual_versions(project,created_at desc,id);
create index on br.visual_versions(project,parent);
create index on br.visual_feedback(project,version,id desc);
alter table br.visual_versions enable row level security;
alter table br.visual_links enable row level security;
alter table br.visual_feedback enable row level security;
revoke all on br.visual_versions,br.visual_links,br.visual_feedback from public,anon,authenticated;
revoke all on sequence br.visual_feedback_id_seq from public,anon,authenticated;

create function br.visualscope(op text,b jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,br,pg_temp as $$
declare u uuid:=auth.uid();pid uuid;vid uuid;parent_id uuid;seat text;archive boolean;g jsonb;v_kind text;node jsonb;edge jsonb;ref jsonb;rid uuid;r_detail jsonb;node_ids text[]:='{}';
begin
 if u is null or not exists(select from auth.sessions where id=(auth.jwt()->>'session_id')::uuid and user_id=u)
 or not exists(select from auth.users where id=u and email_confirmed_at is not null) then raise exception 'denied';end if;
 if b is null or octet_length(b::text)>70000 then raise exception 'invalid';end if;
 pid:=(b->>'id')::uuid;
 select archived into archive from projects where id=pid for update;
 select role into seat from members where project=pid and uid=u;
 if seat is null then raise exception 'denied';end if;
 if op='publish' then
  if archive or seat not in ('owner','developer') then raise exception 'denied';end if;
  if (select count(*) from visual_versions where project=pid)>=60 then raise exception 'version limit';end if;
  g:=b->'graph';parent_id:=(b->>'parent')::uuid;v_kind:=b->>'kind';
  if parent_id is not null and not exists(select from visual_versions where project=pid and id=parent_id and kind=v_kind) then raise exception 'invalid parent';end if;
  if jsonb_typeof(g) is distinct from 'object' or g-array['title','nodes','edges']<>'{}'::jsonb
  or jsonb_typeof(g->'title') is distinct from 'string' or length(trim(g->>'title')) not between 1 and 120
  or jsonb_typeof(g->'nodes') is distinct from 'array' or jsonb_array_length(g->'nodes') not between 1 and 20
  or jsonb_typeof(g->'edges') is distinct from 'array' or jsonb_array_length(g->'edges')>40 then raise exception 'invalid graph';end if;
  insert into visual_versions(project,parent,kind,graph,actor) values(pid,parent_id,v_kind,g,u) returning id into vid;
  for node in select * from jsonb_array_elements(g->'nodes') loop
   if jsonb_typeof(node) is distinct from 'object' or node-array['id','label','description','requirements','blocks']<>'{}'::jsonb
   or jsonb_typeof(node->'id') is distinct from 'string' or (node->>'id') !~ '^[a-zA-Z0-9_-]{1,32}$'
   or (node->>'id')=any(node_ids) or jsonb_typeof(node->'label') is distinct from 'string'
   or length(trim(node->>'label')) not between 1 and 100 or jsonb_typeof(node->'description') is distinct from 'string'
   or length(node->>'description')>500 or jsonb_typeof(node->'requirements') is distinct from 'array'
   or jsonb_array_length(node->'requirements') not between 1 and 8 or jsonb_typeof(node->'blocks') is distinct from 'array'
   or jsonb_array_length(node->'blocks')>8 then raise exception 'invalid node';end if;
   node_ids:=array_append(node_ids,node->>'id');
   for ref in select * from jsonb_array_elements(node->'blocks') loop
    if jsonb_typeof(ref)<>'string' or length(trim(ref#>>'{}')) not between 1 and 100 then raise exception 'invalid block';end if;
   end loop;
   for ref in select * from jsonb_array_elements(node->'requirements') loop
    rid:=(ref#>>'{}')::uuid;
    select detail into r_detail from requirements where project=pid and id=rid and detail->>'status'<>'Rejected';
    if not found then raise exception 'invalid requirement';end if;
    insert into visual_links values(pid,vid,rid,sha256(convert_to(r_detail::text,'UTF8'))) on conflict do nothing;
   end loop;
  end loop;
  for edge in select * from jsonb_array_elements(g->'edges') loop
   if jsonb_typeof(edge) is distinct from 'object' or edge-array['from','to','label']<>'{}'::jsonb
   or not coalesce((edge->>'from')=any(node_ids) and (edge->>'to')=any(node_ids) and edge->>'from'<>edge->>'to',false)
   or jsonb_typeof(edge->'label') is distinct from 'string' or length(trim(edge->>'label')) not between 1 and 100 then raise exception 'invalid edge';end if;
  end loop;
 elsif op='feedback' then
  if archive or seat='reader' then raise exception 'denied';end if;
  vid:=(b->>'version')::uuid;v_kind:=b->>'kind';
  if v_kind is distinct from 'Comment' then
   if seat not in ('owner','developer','client') then raise exception 'denied';end if;
   if exists(select from visual_feedback where project=pid and version=vid and actor=u and kind<>'Comment') then raise exception 'decision already recorded';end if;
   if exists(select from visual_links l left join requirements r on r.project=l.project and r.id=l.requirement where l.project=pid and l.version=vid and l.fingerprint is distinct from sha256(convert_to(r.detail::text,'UTF8'))) then raise exception 'stale';end if;
  end if;
  if (select count(*) from visual_feedback where project=pid and version=vid)>=60 then raise exception 'feedback limit';end if;
  insert into visual_feedback(project,version,actor,kind,body) values(pid,vid,u,v_kind,b->>'body');
 elsif op is distinct from 'list' then raise exception 'invalid';end if;
 return jsonb_build_object('versions',coalesce((select jsonb_agg(to_jsonb(v)||jsonb_build_object(
  'feedback',coalesce((select jsonb_agg(to_jsonb(f) order by f.id) from visual_feedback f where f.project=pid and f.version=v.id),'[]'),
  'stale',coalesce((select jsonb_agg(l.requirement) from visual_links l left join requirements r on r.project=l.project and r.id=l.requirement
    where l.project=pid and l.version=v.id and l.fingerprint is distinct from sha256(convert_to(r.detail::text,'UTF8'))),'[]')
 ) order by v.created_at desc,v.id desc) from visual_versions v where v.project=pid),'[]'));
end $$;
revoke all on function br.visualscope(text,jsonb) from public,anon,authenticated;
grant execute on function br.visualscope(text,jsonb) to authenticated;
create function public.br_visualscope(op text,b jsonb) returns jsonb language sql
security invoker set search_path=pg_catalog,pg_temp as $$select br.visualscope(op,b)$$;
revoke all on function public.br_visualscope(text,jsonb) from public,anon,authenticated;
grant execute on function public.br_visualscope(text,jsonb) to authenticated;
