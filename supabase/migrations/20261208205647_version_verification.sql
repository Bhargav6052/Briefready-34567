create table br.version_criteria (
 project uuid not null,
 version int not null,
 criterion uuid not null,
 requirement uuid not null,
 body text not null,
 primary key(project,version,criterion),
 foreign key(project,version) references br.versions(project,n) on delete cascade
);
create table br.criterion_checks (
 id bigint generated always as identity primary key,
 project uuid not null,
 version int not null,
 criterion uuid not null,
 outcome text not null check (outcome in ('Passed','Failed')),
 evidence text not null check (length(evidence) between 1 and 4000 and evidence ~ '[^[:space:]]'),
 actor uuid not null,
 checked_at timestamptz not null default now(),
 foreign key(project,version,criterion) references br.version_criteria on delete cascade
);
create index on br.criterion_checks(project,version,criterion,id desc);
alter table br.version_criteria enable row level security;
alter table br.criterion_checks enable row level security;
revoke all on br.version_criteria,br.criterion_checks from public,anon,authenticated;
revoke all on sequence br.criterion_checks_id_seq from public,anon,authenticated;

create function br.freeze_criteria() returns trigger
language plpgsql set search_path=pg_catalog,br,pg_temp as $$
begin
 insert into version_criteria(project,version,criterion,requirement,body)
 select new.project,new.n,r.id,r.requirement,r.body
 from alignment_records r
 join jsonb_array_elements(new.snapshot->'items') item on (item->>'id')::uuid=r.requirement
 where r.project=new.project and r.kind='criterion' and item->>'status'='Accepted'
 and item->>'category' not in ('Exclusions','Acceptance criteria');
 return new;
end $$;
revoke all on function br.freeze_criteria() from public,anon,authenticated;
create trigger freeze_criteria after insert on br.versions for each row execute function br.freeze_criteria();

create function br.verification(op text,b jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,br,pg_temp as $$
declare u uuid:=auth.uid(); pid uuid; version_no int; criterion_id uuid; seat text; archived_project boolean;
begin
 if u is null or not exists(select from auth.sessions where id=(auth.jwt()->>'session_id')::uuid and user_id=u)
 or not exists(select from auth.users where id=u and email_confirmed_at is not null) then raise exception 'denied';end if;
 if b is null or octet_length(b::text)>22000 then raise exception 'invalid';end if;
 pid:=(b->>'id')::uuid;version_no:=(b->>'version')::int;
 select archived into archived_project from projects where id=pid for update;
 select role into seat from members where project=pid and uid=u;
 if seat is null or not exists(select from versions where project=pid and n=version_no) then raise exception 'denied';end if;
 if op='record' then
  if archived_project or seat not in ('owner','developer') then raise exception 'denied';end if;
  criterion_id:=(b->>'criterion')::uuid;
  insert into criterion_checks(project,version,criterion,outcome,evidence,actor)
  values(pid,version_no,criterion_id,b->>'outcome',b->>'evidence',u);
 elsif op is distinct from 'list' then raise exception 'invalid';end if;
 return jsonb_build_object(
 'criteria',coalesce((select jsonb_agg(to_jsonb(c) order by c.criterion) from version_criteria c where c.project=pid and c.version=version_no),'[]'),
 'checks',coalesce((select jsonb_agg(to_jsonb(t) order by t.id desc) from
   (select * from criterion_checks where project=pid and version=version_no order by id desc limit 100) t),'[]'),
 'latest',coalesce((select jsonb_agg(to_jsonb(t)) from version_criteria c
   cross join lateral(select * from criterion_checks s where s.project=c.project and s.version=c.version and s.criterion=c.criterion order by s.id desc limit 1)t
   where c.project=pid and c.version=version_no),'[]'),
 'newCriteria', (select count(*) from alignment_records r join versions v on v.project=pid and v.n=version_no
 join jsonb_array_elements(v.snapshot->'items') item on (item->>'id')::uuid=r.requirement
 where r.project=pid and r.kind='criterion' and item->>'status'='Accepted' and item->>'category' not in ('Exclusions','Acceptance criteria')
 and not exists(select from version_criteria c where c.project=pid and c.version=version_no and c.criterion=r.id))
 );
end $$;
revoke all on function br.verification(text,jsonb) from public,anon,authenticated;
grant execute on function br.verification(text,jsonb) to authenticated;
create function public.br_verification(op text,b jsonb) returns jsonb
language sql security invoker set search_path=pg_catalog,pg_temp as $$select br.verification(op,b)$$;
revoke all on function public.br_verification(text,jsonb) from public,anon,authenticated;
grant execute on function public.br_verification(text,jsonb) to authenticated;
