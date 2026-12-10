import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { z } from "zod";
import { shapes } from "./contracts";
// Freeze the direct PostgREST boundary alongside the application contracts.
it("keeps the Supabase RPC input schemas aligned with Zod", () => {
  const schemas = Object.fromEntries(
    Object.entries(shapes).map(([name, shape]) => [
      name,
      z.toJSONSchema(z.strictObject(shape), { target: "draft-7" }),
    ]),
  );
  const sql = `-- Generated from the command contracts. Apply after the private core.
create extension if not exists pg_jsonschema with schema extensions;
create function br.dispatch(op text,b jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog set statement_timeout='5s' as $$
declare spec jsonb := ($schema$${JSON.stringify(schemas, null, 2)}$schema$::jsonb)->op;
begin
 if spec is null or b is null or octet_length(b::text)>1048576 then raise exception 'invalid';end if;
 if extensions.jsonb_matches_schema(spec::json,b) is not true then raise exception 'invalid';end if;
 return br.core(op,b);
end $$;
revoke all on function br.dispatch(text,jsonb) from public,anon,authenticated;
grant usage on schema br to authenticated;
grant execute on function br.dispatch(text,jsonb) to authenticated;
create function public.br_command(op text,b jsonb) returns jsonb
language sql security invoker set search_path=pg_catalog,pg_temp as $$
 select br.dispatch(op,b)
$$;
revoke all on function public.br_command(text,jsonb) from public,anon,authenticated;
grant execute on function public.br_command(text,jsonb) to authenticated;
`;
  const path = "supabase/migrations/20261208071933_briefready_contract.sql";

  // Git may check SQL out with CRLF on Windows; the contract is identical.
  expect(readFileSync(path, "utf8").replace(/\r\n/g, "\n")).toBe(
    sql.replace(/\r\n/g, "\n"),
  );
});
