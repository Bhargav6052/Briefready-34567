create table br.alignment_resolutions (
 id uuid primary key default gen_random_uuid(),
 project uuid not null references br.projects on delete cascade,
 requirement uuid not null,
 client_statement uuid not null references br.alignment_records(id) on delete cascade,
 developer_statement uuid not null references br.alignment_records(id) on delete cascade,
 wording text not null check(length(wording) between 1 and 4000 and wording ~ '[^[:space:]]'),
 actor uuid not null,
 created_at timestamptz not null default now(),
 unique(project,requirement,id)
);
create index on br.alignment_resolutions(project,requirement,created_at desc,id desc);
create index on br.alignment_resolutions(client_statement);
create index on br.alignment_resolutions(developer_statement);
create table br.alignment_confirmations (
 project uuid not null,
 requirement uuid not null,
 resolution uuid not null,
 side text check(side in ('client','developer')),
 actor uuid not null,
 created_at timestamptz not null default now(),
 primary key(project,requirement,resolution,side),
 unique(project,requirement,resolution,actor),
 foreign key(project,requirement,resolution) references br.alignment_resolutions(project,requirement,id) on delete cascade
);
alter table br.alignment_resolutions enable row level security;
alter table br.alignment_confirmations enable row level security;
revoke all on br.alignment_resolutions,br.alignment_confirmations from public,anon,authenticated;

create function br.resolve_alignment(op text,b jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,br,pg_temp as $$
declare u uuid:=auth.uid(); pid uuid; rid uuid; seat text; archived_project boolean; latest_client uuid; latest_dev uuid; resolution alignment_resolutions;
begin
 if u is null or not exists(select from auth.sessions where id=(auth.jwt()->>'session_id')::uuid and user_id=u)
 or not exists(select from auth.users where id=u and email_confirmed_at is not null) then raise exception 'denied';end if;
 if b is null or octet_length(b::text)>22000 then raise exception 'invalid';end if;
 pid:=(b->>'id')::uuid;rid:=(b->>'requirement')::uuid;
 select archived into archived_project from projects where id=pid for update;
 select role into seat from members where project=pid and uid=u;
 if seat is null or not exists(select from requirements where project=pid and id=rid) then raise exception 'denied';end if;
 select id into latest_client from alignment_records where project=pid and requirement=rid and kind='client' order by created_at desc,id desc limit 1;
 select id into latest_dev from alignment_records where project=pid and requirement=rid and kind='developer' order by created_at desc,id desc limit 1;
 if op in ('propose','confirm') then
  if archived_project or seat not in ('client','owner','developer') or latest_client is null or latest_dev is null then raise exception 'denied';end if;
  if op='propose' then
   if (b->>'clientStatement')::uuid is distinct from latest_client or (b->>'developerStatement')::uuid is distinct from latest_dev then raise exception 'stale';end if;
   insert into alignment_resolutions(project,requirement,client_statement,developer_statement,wording,actor)
   values(pid,rid,latest_client,latest_dev,b->>'wording',u);
  else
   select * into resolution from alignment_resolutions where project=pid and requirement=rid and id=(b->>'resolution')::uuid;
   if not found or resolution.client_statement is distinct from latest_client or resolution.developer_statement is distinct from latest_dev then raise exception 'stale';end if;
   if exists(select from alignment_resolutions r where r.project=pid and r.requirement=rid and r.client_statement=latest_client and r.developer_statement=latest_dev and (r.created_at,r.id)>(resolution.created_at,resolution.id)) then raise exception 'stale';end if;
   insert into alignment_confirmations(project,requirement,resolution,side,actor)
   values(pid,rid,resolution.id,case when seat='client' then 'client' else 'developer' end,u);
  end if;
 elsif op is distinct from 'list' then raise exception 'invalid';end if;
 return jsonb_build_object('clientStatement',latest_client,'developerStatement',latest_dev,
 'resolutions',coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at desc,t.id desc) from
  (select r.*,
   coalesce((select jsonb_agg(to_jsonb(c) order by c.created_at) from alignment_confirmations c where c.project=pid and c.requirement=rid and c.resolution=r.id),'[]') confirmations
   from alignment_resolutions r where r.project=pid and r.requirement=rid order by r.created_at desc,r.id desc limit 30)t),'[]'));
end $$;
revoke all on function br.resolve_alignment(text,jsonb) from public,anon,authenticated;
grant execute on function br.resolve_alignment(text,jsonb) to authenticated;
create function public.br_resolve_alignment(op text,b jsonb) returns jsonb
language sql security invoker set search_path=pg_catalog,pg_temp as $$select br.resolve_alignment(op,b)$$;
revoke all on function public.br_resolve_alignment(text,jsonb) from public,anon,authenticated;
grant execute on function public.br_resolve_alignment(text,jsonb) to authenticated;
