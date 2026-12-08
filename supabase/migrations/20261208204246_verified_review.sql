-- Verified review links use the normal membership flow with a recipient binding.
alter table br.invitations add column recipient_digest bytea;
create function br.check_invitation_recipient() returns trigger
language plpgsql security definer set search_path=pg_catalog,br,pg_temp as $$
declare u uuid:=auth.uid(); email_digest bytea;
begin
 if old.recipient_digest is null or u is null or exists(
   select from members where project=old.project and uid=u and role='owner'
 ) then return old;end if;
 select sha256(convert_to(lower(trim(email)),'UTF8')) into email_digest
 from auth.users where id=u and email_confirmed_at is not null;
 if email_digest is distinct from old.recipient_digest then raise exception 'denied';end if;
 return old;
end $$;
revoke all on function br.check_invitation_recipient() from public,anon,authenticated;
create trigger verify_invitation_recipient before delete on br.invitations
for each row execute function br.check_invitation_recipient();

create function br.issue_review(pid uuid,recipient text) returns jsonb
language plpgsql security definer set search_path=pg_catalog,br,pg_temp as $$
declare result jsonb;
begin
 if recipient is null or length(recipient)>254 or trim(recipient) !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'invalid email';end if;
 result:=br.core('invite',jsonb_build_object('id',pid,'role','client'));
 update invitations set recipient_digest=sha256(convert_to(lower(trim(recipient)),'UTF8'))
 where project=pid and digest=sha256(convert_to(result->>'token','UTF8'));
 return jsonb_build_object('token',result->>'token');
end $$;
revoke all on function br.issue_review(uuid,text) from public,anon,authenticated;
grant execute on function br.issue_review(uuid,text) to authenticated;
create function public.br_issue_review(pid uuid,recipient text) returns jsonb
language sql security invoker set search_path=pg_catalog,pg_temp as $$select br.issue_review(pid,recipient)$$;
revoke all on function public.br_issue_review(uuid,text) from public,anon,authenticated;
grant execute on function public.br_issue_review(uuid,text) to authenticated;

-- Keep recipient hashes inside the authorization boundary.
create or replace function br.core(op text,b jsonb) returns jsonb language plpgsql security definer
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
 'invitations',coalesce((select jsonb_agg(to_jsonb(i)-array['digest','recipient_digest']) from invitations i where project=pid and r='owner'),'[]'),
 'history',coalesce((select jsonb_agg(to_jsonb(h)-'snapshot' order by h.n) from versions h where project=pid),'[]'),
 'approvals',coalesce((select jsonb_agg(a) from approvals a where project=pid),'[]'),
 'reviews',coalesce((select jsonb_agg(a) from assessments a where project=pid),'[]'),
 'evidence',coalesce((select jsonb_agg(to_jsonb(a)-'body' order by a.n) from sources a where project=pid),'[]'),
 'files',coalesce((select jsonb_agg(a) from attachments a where project=pid),'[]'),
 'responses',coalesce((select jsonb_agg(a) from responses a where project=pid),'[]'),
 'proposals',coalesce((select jsonb_agg(a) from proposals a where project=pid),'[]')) from projects j where j.id=pid);
end $$;
