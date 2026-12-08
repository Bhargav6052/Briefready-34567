-- Only the bounded RPC is exposed. No API role can read or mutate base tables.
create schema br;
revoke all on schema br from public, anon, authenticated;
create domain br.role as text check(value in ('owner','developer','client','reviewer','reader'));
create table br.profiles(uid uuid primary key references auth.users on delete cascade, display_name text default '' check(length(display_name)<=80),language text default 'Automatic', deletion_requested_at timestamptz);
create table br.workspaces(id uuid primary key references auth.users on delete cascade, created_at timestamptz default now());
create table br.workspace_members(workspace uuid references br.workspaces on delete cascade,uid uuid references auth.users on delete cascade,primary key(workspace,uid));
create table br.projects(id uuid primary key,workspace uuid not null references br.workspaces on delete cascade, revision int not null default 0, archived boolean not null default false, draft jsonb not null, updated_at timestamptz default now());
create index on br.projects(workspace);
create table br.members(project uuid references br.projects on delete cascade,uid uuid references auth.users on delete cascade,role br.role not null,primary key(project,uid));
create unique index single_owner on br.members(project) where role='owner';
create index on br.members(uid,project);
create table br.invitations(id uuid primary key default gen_random_uuid(),project uuid not null references br.projects on delete cascade,digest bytea unique not null,role br.role not null check(role<>'owner'),expires timestamptz not null default now()+interval '48 hours');
create index on br.invitations(project);
create table br.sources(project uuid references br.projects on delete cascade,n int check(n>=0),body text not null check(length(trim(body))>0),actor uuid not null,created_at timestamptz default now(),primary key(project,n));
create table br.attachments(project uuid,n int,filename text not null check(filename ~ '^[a-zA-Z0-9_-][a-zA-Z0-9_ .-]{0,90}\.txt$'),primary key(project,n),foreign key(project,n) references br.sources on delete cascade);
create table br.requirements(project uuid references br.projects on delete cascade,id uuid,source int,quote text,check ((source is null and quote is null) or (source is not null and quote is not null and quote ~ '[^[:space:]]')),detail jsonb not null,primary key(project,id),foreign key(project,source) references br.sources);
create table br.dependencies(project uuid,id uuid,needs uuid,primary key(project,id,needs),check(id<>needs),foreign key(project,id) references br.requirements on delete cascade,foreign key(project,needs) references br.requirements on delete cascade);
create table br.questions(project uuid references br.projects on delete cascade,question text,status text not null,priority int not null,primary key(project,question));
create table br.responses(project uuid,question text,source int not null,actor uuid not null,created_at timestamptz default now(),primary key(project,question),foreign key(project,question) references br.questions on delete cascade,foreign key(project,source) references br.sources on delete cascade);
create table br.deliverables(project uuid references br.projects on delete cascade,n int,body text not null,done boolean not null,primary key(project,n));
create table br.versions(project uuid references br.projects on delete cascade,n int,parent int generated always as (case when n>0 then n-1 end) stored, snapshot jsonb not null,actor uuid not null,created_at timestamptz default now(),primary key(project,n));
alter table br.versions add column restored_from int, add foreign key(project,parent) references br.versions(project,n), add foreign key(project,restored_from) references br.versions(project,n);
create table br.approvals(project uuid,n int,side text check(side in ('client','developer')),actor uuid not null,created_at timestamptz default now(),primary key(project,n,side),unique(project,n,actor),foreign key(project,n) references br.versions on delete cascade);
create table br.assessments(project uuid references br.projects on delete cascade,category text,decision text not null check(decision in ('Pending','Reviewed','Blocked','Not applicable')),actor uuid not null,revision int not null,primary key(project,category));
create table br.consents(id uuid primary key default gen_random_uuid(),uid uuid references auth.users on delete cascade,purpose text not null,allowed boolean not null,created_at timestamptz default now());
create index on br.consents(uid);
create table br.requirement_history(project uuid references br.projects on delete cascade,revision int,actor uuid not null,items jsonb not null,created_at timestamptz default now(),primary key(project,revision));
create table br.events(id bigint generated always as identity primary key,project uuid references br.projects on delete cascade,actor uuid not null,action text not null,revision int,created_at timestamptz default now());
create index on br.events(project);
create table br.sessions(project uuid references br.projects on delete cascade,id uuid,primary key(project,id));
create table br.messages(project uuid,session uuid,n int,body text not null,primary key(project,session,n),foreign key(project,session) references br.sessions on delete cascade);
create table br.ai_usage(id uuid primary key default gen_random_uuid(),project uuid references br.projects on delete cascade,units int check(units>=0),created_at timestamptz default now());
create table br.proposals(project uuid references br.projects on delete cascade,id uuid default gen_random_uuid(),kind text check(kind in ('scope','requirement')),body jsonb not null,status text default 'Proposed' check(status in ('Proposed','Accepted','Rejected')),actor uuid not null,created_at timestamptz default now(),primary key(project,id));
do $$ declare t text; begin
 for t in select tablename from pg_tables where schemaname='br' loop
 execute format('alter table br.%I enable row level security',t);
 end loop;
end $$;

-- Defense in depth if read grants are introduced later. No direct write policies.
create policy self_membership on br.members for select to authenticated using (uid=(select auth.uid()));
create policy own_profile on br.profiles for select to authenticated using (uid=(select auth.uid()));
create policy own_consent on br.consents for select to authenticated using (uid=(select auth.uid()));
create policy visible_project on br.projects for select to authenticated using
 (id in (select project from br.members where uid=(select auth.uid())));
do $$ declare t text; begin
 foreach t in array array['sources','attachments','requirements','dependencies','questions','responses','deliverables','versions','approvals','assessments','proposals'] loop
 execute format('create policy member_read on br.%I for select to authenticated using (project in (select project from br.members where uid=(select auth.uid())))',t);
 end loop;
end $$;

-- Only explicitly manual notes can omit evidence. Never store a fictitious source.
create function br.check_item(x jsonb, sources jsonb) returns void
language plpgsql immutable set search_path=pg_catalog,pg_temp as $$
declare n integer:=(x->>'source')::integer; q text:=x->>'quote';
begin
 if x->'client' is distinct from 'false'::jsonb or x->'developer' is distinct from 'false'::jsonb then raise exception 'denied';end if;
 if n is null or n<0 or n>=jsonb_array_length(sources) or q is null or
    coalesce(x->>'text','') !~ '[^[:space:]]' then raise exception 'evidence';end if;
 if x->'manual'='true'::jsonb then
   if q<>'' then raise exception 'evidence';end if;
 elsif q !~ '[^[:space:]]' or coalesce(strpos(sources->>n,q),0)=0 then raise exception 'evidence';end if;
end $$;

-- Reconcile editor state inside the locked project transaction. Immutable rows
-- are compared before appending. Approvals are bound to frozen versions only.
create function br.save(pid uuid,u uuid,actor_role text,old jsonb,d jsonb,filename text,restoring boolean default false) returns void
language plpgsql set search_path=pg_catalog,br,pg_temp as $$
declare x jsonb;y jsonb;i int;s int; q text; prior jsonb;
begin
 if (d->>'id')::uuid is distinct from pid or length(trim(d->>'name')) not between 1 and 120
 or not (d ?& array['name','sources','questions','items','tasks','versions','notes','mode','date'])
 or jsonb_array_length(d->'sources')<1 then raise exception 'invalid'; end if;
 if actor_role='client' and (d-array['questions','sources','mode','date']) is distinct from (old-array['questions','sources','mode','date']) then raise exception 'denied'; end if;
 if jsonb_array_length(d->'sources')<jsonb_array_length(old->'sources') or jsonb_array_length(d->'versions')<jsonb_array_length(old->'versions') then raise exception 'immutable';end if;
 i:=0;
 for x in select * from jsonb_array_elements(d->'sources') loop
 if jsonb_typeof(x)<>'string' then raise exception 'invalid';end if;
 if i<jsonb_array_length(old->'sources') then
 if x is distinct from old->'sources'->i then raise exception 'immutable';end if;
 else insert into sources(project,n,body,actor) values(pid,i,x#>>'{}',u);end if;
 i:=i+1;end loop;
 if filename is not null then
 if (d->'sources'->>(i-1)) ~ '[[:cntrl:]]' and translate(d->'sources'->>(i-1),E'\n\r\t','') ~ '[[:cntrl:]]' then raise exception 'invalid';end if;
 if i<>coalesce(jsonb_array_length(old->'sources'),0)+1 or octet_length(d->'sources'->>(i-1))>65536 then raise exception 'invalid';end if;
 insert into attachments values(pid,i-1,filename);end if;
 if (select count(distinct a->>'text') from jsonb_array_elements(d->'questions') a)<>jsonb_array_length(d->'questions') then raise exception 'invalid';end if;
 if exists(select from questions where project=pid and not exists(select from jsonb_array_elements(d->'questions') a where a->>'text'=question)) then raise exception 'immutable';end if;
 for x in select * from jsonb_array_elements(d->'questions') loop
 q:=x->>'text';if trim(q)='' or ((x->>'status' in ('Answered','Resolved')) is distinct from (x ? 'answer')) then raise exception 'invalid';end if;
 if actor_role='client' and exists(select from questions where project=pid and question=q and priority<>(x->>'priority')::int) then raise exception 'denied';end if;
 insert into questions values(pid,q,x->>'status',(x->>'priority')::int) on conflict(project,question) do update set status=excluded.status,priority=excluded.priority;
 select source into s from responses where project=pid and question=q;
 if found then
 if x->>'answer' is distinct from d->'sources'->>s then raise exception 'immutable';end if;
 elsif x ? 'answer' then
 select max(n) into s from sources where project=pid and body=x->>'answer';
 insert into responses(project,question,source,actor) values(pid,q,s,u);
 end if;
 end loop;
 if old->'items' is distinct from d->'items' then
 insert into requirement_history(project,revision,actor,items) select pid,revision+1,u,d->'items' from projects where id=pid;
 end if;
 -- Keep accepted rows unless the owner explicitly restores a historical version.
 if not (restoring and actor_role='owner') and exists(
   select from requirements h where h.project=pid and h.detail->>'status'='Accepted'
   and not exists(select from jsonb_array_elements(d->'items') a where (a->>'id')::uuid=h.id)
 ) then raise exception 'immutable';end if;
 delete from requirements where project=pid;
 for x in select * from jsonb_array_elements(d->'items') loop
 s:=(x->>'source')::int;
 perform br.check_item(x,d->'sources');
 select a into prior from jsonb_array_elements(old->'items') a where a->>'id'=x->>'id';
 -- Editor flags are personal guest annotations only. Server decisions use approvals.
 if x->'client' is distinct from 'false'::jsonb or x->'developer' is distinct from 'false'::jsonb then raise exception 'denied';end if;
 if prior->>'status'='Accepted' and (prior-array['block','status']) is distinct from (x-array['block','status']) and x->>'status'<>'Proposed' and not restoring then raise exception 'immutable';end if;
 insert into requirements values(pid,(x->>'id')::uuid,case when x->>'quote'<>'' then s end,nullif(x->>'quote',''),x);
 end loop;
 for x in select * from jsonb_array_elements(d->'items') loop
 for y in select * from jsonb_array_elements(x->'needs') loop
 insert into dependencies values(pid,(x->>'id')::uuid,(y#>>'{}')::uuid);end loop;end loop;
 delete from deliverables where project=pid;
 insert into deliverables select pid,ord,a->>'text',(a->>'done')::boolean from jsonb_array_elements(d->'tasks') with ordinality t(a,ord);
 i:=0;
 for x in select * from jsonb_array_elements(d->'versions') loop
 if i<jsonb_array_length(old->'versions') then
 if x is distinct from old->'versions'->i then raise exception 'immutable';end if;
 else
 if old is not null and (x->'items' is distinct from d->'items' or x->'notes' is distinct from d->'notes') then raise exception 'invalid';end if;
 for y in select * from jsonb_array_elements(x->'items') loop
 perform br.check_item(y,d->'sources');
 end loop;
 insert into versions(project,n,snapshot,actor) values(pid,i,x,u);
 end if;i:=i+1;end loop;
end $$;

create function br.core(op text,b jsonb) returns jsonb language plpgsql security definer
set search_path=pg_catalog,br,pg_temp set statement_timeout='5s' as $$
declare u uuid:=auth.uid();pid uuid:=(b->>'id')::uuid;r text;token text;inv invitations; p projects;d jsonb:=b->'project';target uuid:=(b->>'target')::uuid;result jsonb:='{}';
begin
 if u is null or not exists(select from auth.sessions where id=(auth.jwt()->>'session_id')::uuid and user_id=u) or not exists(select from auth.users where id=u and email_confirmed_at is not null) then raise exception 'denied';end if;
 if octet_length(b::text)>1048576 then raise exception 'invalid';end if;
 if op='review' and b->>'decision' is null then raise exception 'invalid';end if;
 if op='role' and (b->>'role' is null or b->>'role'='owner') then raise exception 'denied';end if;
 if op in ('account','profile','deletion','consent') then
 insert into profiles(uid) values(u) on conflict do nothing;
 if op='profile' then update profiles set display_name=b->>'name',language=b->>'language' where uid=u;
 elsif op='deletion' then update profiles set deletion_requested_at=now() where uid=u;
 elsif op='consent' then insert into consents(uid,purpose,allowed) values(u,'external AI',(b->>'allowed')::boolean);end if;
 return (select to_jsonb(a) from profiles a where uid=u)||jsonb_build_object('consents',coalesce((select jsonb_agg(c order by created_at desc) from consents c where uid=u),'[]'));
 elsif op='list' then
 return jsonb_build_object('rows',coalesce((select jsonb_agg(t) from
 (select j.id,j.draft->>'name' as name,j.archived,m.role from projects j join members m on m.project=j.id where m.uid=u and strpos(lower(j.draft->>'name'),lower(coalesce(b->>'search','')))>0 order by j.id limit 21 offset greatest(0,(b->>'page')::int)*20)t),'[]'));
 elsif op='create' then
 insert into workspaces(id) values(u) on conflict do nothing;
 insert into workspace_members values(u,u) on conflict do nothing;
 insert into projects(id,workspace,draft) values(pid,u,d) on conflict do nothing;
 if not found then raise exception 'conflict';end if;
 insert into members values(pid,u,'owner');
 perform br.save(pid,u,'owner',null,d,null);
 elsif op='join' then
 select project into pid from invitations where digest=sha256(convert_to(b->>'token','UTF8'));
 end if;
 select * into p from projects where id=pid for update;
 if not found then raise exception 'denied';end if;
 if op='join' then
 delete from invitations where project=pid and digest=sha256(convert_to(b->>'token','UTF8')) and expires>clock_timestamp() returning * into inv;
 if not found then raise exception 'denied';end if;
 insert into members values(pid,u,inv.role);
 end if;
 select role into r from members where project=pid and uid=u;
 if r is null then raise exception 'denied';end if;
 if op in ('invite','revoke','role','remove','archive','delete') and r<>'owner' then raise exception 'denied';end if;
 if op in ('save','archive','delete','restore','decide','review','approve') and p.revision is distinct from (b->>'revision')::int then raise exception 'conflict';end if;
 if op='delete' then delete from projects where id=pid;return '{}';
 elsif op='archive' then update projects set archived=(b->>'archived')::boolean where id=pid;
 elsif op='invite' then
 token:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
 insert into invitations(project,digest,role) values(pid,sha256(convert_to(token,'UTF8')),b->>'role');
 result:=jsonb_build_object('token',token);
 elsif op='revoke' then delete from invitations where project=pid and id=target;
 elsif op='remove' then delete from members where project=pid and uid=target and role<>'owner';
 elsif op='role' then update members set role=b->>'role' where project=pid and uid=target and role<>'owner';
 elsif op in ('get','create','join') then null;
 elsif p.archived or r='reader' then raise exception 'denied';
 elsif op='approve' then
 if b->>'side' is null or b->>'side' not in ('client','developer') or r not in ('owner',b->>'side') then raise exception 'denied';end if;
 insert into approvals(project,n,side,actor) values(pid,(b->>'n')::int,b->>'side',u);
 elsif op='review' then
 insert into assessments values(pid,b->>'category',b->>'decision',u,p.revision) on conflict(project,category) do update set decision=excluded.decision,actor=u,revision=p.revision;
 elsif op='propose' then insert into proposals(project,kind,body,actor) values(pid,'scope',to_jsonb(b->>'text'),u);
 elsif op='decide' and r='owner' and b->>'status' in ('Accepted','Rejected') then update proposals set status=b->>'status' where project=pid and id=target and status='Proposed';
 elsif op in ('save','restore') and r in ('owner','developer','client') then
 if op='restore' then
 if r='client' then raise exception 'denied';end if;
 select p.draft||jsonb_build_object('items',snapshot->'items','notes',snapshot->'notes','versions',(p.draft->'versions')||jsonb_build_array(snapshot)) into d from versions where project=pid and versions.n=(b->>'n')::int;
 if d is null then raise exception 'invalid';end if;
 end if;
 perform br.save(pid,u,r,p.draft,d,b->>'filename',op='restore');
 if op='restore' then update versions set restored_from=(b->>'n')::int where project=pid and versions.n=jsonb_array_length(d->'versions')-1;end if;
 update projects set draft=d where id=pid;
 else raise exception 'denied';end if;
 if op in ('role','remove','revoke','decide') and not found then raise exception 'conflict';end if;
 if op<>'get' then
 update projects set revision=revision+1,updated_at=now() where id=pid;
 insert into events(project,actor,action,revision) values(pid,u,op,p.revision+1);
 end if;
 return result||(select jsonb_build_object('project',j.draft,'revision',j.revision,'role',r,'archived',j.archived,
 'members',coalesce((select jsonb_agg(m) from members m where project=pid),'[]'),
 'invitations',coalesce((select jsonb_agg(to_jsonb(i)-'digest') from invitations i where project=pid and r='owner'),'[]'),
 'history',coalesce((select jsonb_agg(to_jsonb(h)-'snapshot' order by h.n) from versions h where project=pid),'[]'),
 'approvals',coalesce((select jsonb_agg(a) from approvals a where project=pid),'[]'),
 'reviews',coalesce((select jsonb_agg(a) from assessments a where project=pid),'[]'),
 'evidence',coalesce((select jsonb_agg(to_jsonb(a)-'body' order by a.n) from sources a where project=pid),'[]'),
 'files',coalesce((select jsonb_agg(a) from attachments a where project=pid),'[]'),
 'responses',coalesce((select jsonb_agg(a) from responses a where project=pid),'[]'),
 'proposals',coalesce((select jsonb_agg(a) from proposals a where project=pid),'[]')) from projects j where j.id=pid);
end $$;
revoke all on function br.core(text,jsonb) from public,anon,authenticated;

revoke all on all tables in schema br from public,anon,authenticated;
revoke all on all sequences in schema br from public,anon,authenticated;
revoke all on all functions in schema br from public,anon,authenticated;
alter default privileges in schema br revoke execute on functions from public;
create index on br.workspace_members(uid);
create index on br.requirements(project,source);
create index on br.dependencies(project,needs);
create index on br.responses(project,source);
create index on br.versions(project,parent);
create index on br.versions(project,restored_from);
create index on br.ai_usage(project);
