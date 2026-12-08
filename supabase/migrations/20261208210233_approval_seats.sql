-- Project ownership grants feasibility approval only. Client intent always requires the client seat.
create function br.check_approval_seat() returns trigger
language plpgsql set search_path=pg_catalog,br,pg_temp as $$
declare seat text;
begin
 select role into seat from members where project=new.project and uid=new.actor;
 if new.actor is distinct from auth.uid() or not coalesce(
  (new.side='client' and seat='client') or
  (new.side='developer' and seat in ('owner','developer')),false
 ) then raise exception 'denied';end if;
 return new;
end $$;
revoke all on function br.check_approval_seat() from public,anon,authenticated;
create trigger check_approval_seat before insert on br.approvals
for each row execute function br.check_approval_seat();
