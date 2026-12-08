create table br.alignment_records (
 id uuid primary key default gen_random_uuid(),
 project uuid not null references br.projects on delete cascade,
 requirement uuid,
 kind text not null check(kind in ('client','developer','criterion','decision','responsibility','estimate')),
 body text not null check(char_length(body) between 1 and 4000 and body ~ '[^[:space:]]'),
 assignee uuid references auth.users on delete set null,
 actor uuid not null,
 created_at timestamptz not null default now(),
 check(kind='responsibility' or assignee is null),
 check(requirement is not null or kind in ('decision','responsibility'))
);
alter table br.alignment_records enable row level security;
revoke all on br.alignment_records from public,anon,authenticated;
create index on br.alignment_records(project,created_at desc,id);
create index on br.alignment_records(assignee);
create function br.alignment(op text,b jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,br,pg_temp as $$
declare u uuid:=auth.uid(); pid uuid; rid uuid; seat text; k text; target uuid;
begin
 if u is null or not exists(select from auth.users where id=u and email_confirmed_at is not null)
 or not exists(select from auth.sessions where id=(auth.jwt()->>'session_id')::uuid and user_id=u) then raise exception 'denied'; end if;
 if b is null or octet_length(b::text)>24000 then raise exception 'invalid'; end if;
 pid:=(b->>'id')::uuid;
 perform 1 from projects where id=pid for update;
 select role into seat from members where project=pid and uid=u;
 if seat is null then raise exception 'denied';end if;
 if op='add' then
  if exists(select from projects where id=pid and archived) then raise exception 'denied';end if;
  k:=b->>'kind';rid:=(b->>'requirement')::uuid;target:=(b->>'assignee')::uuid;
  if not coalesce((k='client' and seat='client') or
    (k='developer' and seat in ('owner','developer')) or
    (k='estimate' and seat='developer') or
    (k='criterion' and seat in ('owner','developer')) or
    (k='decision' and seat in ('owner','developer','client')) or
    (k='responsibility' and seat='owner'),false) then raise exception 'denied';end if;
  if rid is not null and not exists(select from requirements where project=pid and id=rid) then raise exception 'invalid requirement';end if;
  if k='responsibility' and target is null then raise exception 'invalid member';end if;
  if target is not null and not exists(select from members where project=pid and uid=target) then raise exception 'invalid member';end if;
  insert into alignment_records(project,requirement,kind,body,assignee,actor) values(pid,rid,k,b->>'body',target,u);
 elsif op is distinct from 'list' then raise exception 'invalid';end if;
 return jsonb_build_object('rows',coalesce((select jsonb_agg(row_data) from
   (select * from alignment_records where project=pid order by created_at desc,id limit 200) row_data),'[]'));
end $$;
revoke all on function br.alignment(text,jsonb) from public,anon,authenticated;
grant execute on function br.alignment(text,jsonb) to authenticated;
create function public.br_alignment(op text,b jsonb) returns jsonb language sql
security invoker set search_path=pg_catalog,pg_temp as $$select br.alignment(op,b)$$;
revoke all on function public.br_alignment(text,jsonb) from public,anon,authenticated;
grant execute on function public.br_alignment(text,jsonb) to authenticated;
