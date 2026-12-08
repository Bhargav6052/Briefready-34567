import { auth } from "../cloud";
export async function interviewCall(op: string, b: object) {
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!key) throw Error();
  const jwt = ["open", "submit"].includes(op)
    ? undefined
    : (await auth?.getSession())?.data.session?.access_token;
  const r = await fetch(
    process.env.NEXT_PUBLIC_SUPABASE_URL + "/rest/v1/rpc/br_interview",
    {
      method: "POST",
      headers: {
        apikey: key,
        "Content-Type": "application/json",
        ...(jwt ? { Authorization: "Bearer " + jwt } : {}),
      },
      body: JSON.stringify({ op, b }),
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    },
  );
  if (!r.ok) throw Error();
  return r.json();
}
