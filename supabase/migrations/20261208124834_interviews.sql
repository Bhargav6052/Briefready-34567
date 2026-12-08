-- A bearer link grants one submission against a frozen list of open questions.
create table br.interviews(
 id uuid primary key default gen_random_uuid(),
 project uuid not null references br.projects on delete cascade,
 digest bytea unique not null,
 prompts jsonb not null,
 expires timestamptz not null default now()+interval '48 hours',
 revoked boolean not null default false,
 answers jsonb,submitted timestamptz
);
create index on br.interviews(project);
alter table br.interviews enable row level security;
revoke all on br.interviews from public,anon,authenticated;
create function br.interview(op text,b jsonb) returns jsonb language plpgsql security definer
set search_path=pg_catalog,br,pg_temp as $$
declare u uuid:=auth.uid(); pid uuid; r text; t text; rowdata interviews; prompts jsonb; x jsonb;
begin
 if b is null or octet_length(b::text)>64000 then raise exception 'invalid';end if;
 if op in ('open','submit') then
 select * into rowdata from interviews where digest=sha256(convert_to(b->>'token','UTF8')) for update;
 if not found or rowdata.revoked or rowdata.submitted is not null or rowdata.expires<=clock_timestamp()
 or not exists(select from projects where id=rowdata.project and not archived) then raise exception 'unavailable';end if;
 if op='open' then return jsonb_build_object('questions',rowdata.prompts);end if;
 if jsonb_typeof(b->'answers') is distinct from 'array' or jsonb_array_length(b->'answers')<>jsonb_array_length(rowdata.prompts) then raise exception 'invalid';end if;
 for x in select * from jsonb_array_elements(b->'answers') loop
 if x<>'null'::jsonb and (jsonb_typeof(x)<>'string' or length(x#>>'{}')>4000 or (x#>>'{}') !~ '[^[:space:]]') then raise exception 'invalid';end if;
 end loop;
 update interviews set answers=b->'answers',submitted=now() where id=rowdata.id;
 return '{"submitted":true}';
 end if;
 if u is null or not exists(select from auth.sessions where id=(auth.jwt()->>'session_id')::uuid and user_id=u)
 or not exists(select from auth.users where id=u and email_confirmed_at is not null) then raise exception 'denied';end if;
 pid:=(b->>'id')::uuid;
 select role into r from members where project=pid and uid=u for share;
 if r is null or r not in ('owner','developer') then raise exception 'denied';end if;
 if op='list' then return jsonb_build_object('rows',coalesce((select jsonb_agg(to_jsonb(i)-'digest' order by expires desc) from interviews i where project=pid),'[]'));end if;
 if r<>'owner' then raise exception 'denied';end if;
 if op='revoke' then update interviews set revoked=true where project=pid and id=(b->>'target')::uuid;return '{}';end if;
 if op is distinct from 'issue' or not exists(select from projects where id=pid and not archived) then raise exception 'denied';end if;
 select jsonb_agg(question order by priority,question) into prompts from questions where project=pid and status='Open';
 if prompts is null or jsonb_array_length(prompts)>15 then raise exception 'questions';end if;
 t:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
 insert into interviews(project,digest,prompts) values(pid,sha256(convert_to(t,'UTF8')),prompts);
 return jsonb_build_object('token',t);
end $$;
revoke all on function br.interview(text,jsonb) from public;
grant usage on schema br to anon;
grant execute on function br.interview(text,jsonb) to anon,authenticated;
create function public.br_interview(op text,b jsonb) returns jsonb language sql security invoker set search_path=pg_catalog,pg_temp as $$select br.interview(op,b)$$;
revoke all on function public.br_interview(text,jsonb) from public;
grant execute on function public.br_interview(text,jsonb) to anon,authenticated;
