import { it, expect, beforeAll, afterAll, describe } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { command, detail, transfer, documentText, exact } from "./contracts";
import { POST } from "../app/api/v1/[op]/route";
const uuid = () => crypto.randomUUID(),
  a = uuid(),
  b = uuid(),
  c = uuid(),
  id = uuid(),
  date = new Date().toISOString();
const item = {
  id: uuid(),
  category: "Scope",
  text: "Shop",
  quote: "Shop",
  source: 0,
  status: "Accepted",
  client: false,
  developer: false,
  block: false,
};
const project = {
  id,
  name: "Test",
  date,
  mode: "Client",
  sources: ["Shop"],
  items: [item],
  notes: "",
  tasks: [],
  versions: [],
  questions: [],
};
it("validates creation and exact evidence", () => {
  expect(command("create", { id, project })).toBeTruthy();
  expect(() =>
    command("create", { id, project: { ...project, name: "" } }),
  ).toThrow();
  expect(exact("Shop", "shop")).toBe(false);
  expect(() =>
    command("create", { id, project: { ...project, sources: ["Other"] } }),
  ).toThrow();
});
it("clears unverified approvals without changing guest data", () => {
  const p = { ...project, items: [{ ...item, client: true }] };
  expect(transfer(p).items[0].client).toBe(false);
  expect(p.items[0].client).toBe(true);
});
it.each(["../a.txt", "a.pdf", "a.docx", "a.html", "a.txt.exe"])(
  "rejects %s",
  (name) => expect(() => documentText(name, new Uint8Array([65]))).toThrow(),
);
it("bounds text and rejects binary", () => {
  for (const bytes of [
    new Uint8Array(65537),
    new Uint8Array([255]),
    new Uint8Array([0]),
  ])
    expect(() => documentText("a.txt", bytes)).toThrow();
  expect(documentText("a.txt", new Uint8Array([65]))).toBe("A");
});
it("rejects unauthenticated API calls", async () =>
  expect(
    (
      await POST(new Request("http://localhost"), {
        params: Promise.resolve({ op: "get" }),
      })
    ).status,
  ).toBe(401));
describe.sequential("isolated PostgreSQL with test Auth claims", () => {
  const db = new PGlite();
  beforeAll(async () => {
    await db.exec(
      `create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz default now());create table auth.sessions(id uuid primary key,user_id uuid);create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('session_id',current_setting('test.uid'))$$;insert into auth.users(id) values('${a}'),('${b}'),('${c}');update auth.users set email=id::text||'@example.com';insert into auth.sessions select id,id from auth.users;`,
    );
    await db.exec(
      readFileSync(
        "supabase/migrations/20261208071928_briefready_platform.sql",
        "utf8",
      ),
    );
    await db.exec(
      readFileSync("supabase/migrations/20261208124834_interviews.sql", "utf8"),
    );
    await db.exec(
      readFileSync("supabase/migrations/20261208204112_alignment.sql", "utf8"),
    );
    await db.exec(
      readFileSync(
        "supabase/migrations/20261208204246_verified_review.sql",
        "utf8",
      ),
    );
    await db.exec(
      readFileSync(
        "supabase/migrations/20261208205647_version_verification.sql",
        "utf8",
      ),
    );
    await db.exec(
      readFileSync(
        "supabase/migrations/20261208210233_approval_seats.sql",
        "utf8",
      ),
    );
    await db.exec(
      readFileSync(
        "supabase/migrations/20261208210620_alignment_resolution.sql",
        "utf8",
      ),
    );
    await db.exec(
      readFileSync(
        "supabase/migrations/20261208212854_visualscope.sql",
        "utf8",
      ),
    );
    await db.exec(
      "grant usage on schema br to authenticated;grant execute on function br.core(text,jsonb) to authenticated;set role authenticated",
    );
  }, 30000);
  afterAll(() => db.close());
  async function run(user: string, op: string, body: object = { id }) {
    await db.query("select set_config('test.uid',$1,false)", [user]);
    return (
      await db.query<{ v: unknown }>("select br.core($1,$2) v", [
        op,
        JSON.stringify(body),
      ])
    ).rows[0].v;
  }
  const get = async () => detail.parse(await run(a, "get"));
  const save = async (p: object, extra = {}) =>
    run(a, "save", {
      id,
      revision: (await get()).revision,
      project: p,
      ...extra,
    });
  const invite = async (role: string) =>
    detail.parse(await run(a, "invite", { id, role })).token;
  it("creates once", async () => {
    detail.parse(await run(a, "create", { id, project }));
    await expect(run(a, "create", { id, project })).rejects.toThrow("conflict");
  });
  it("isolates private records and denies direct writes", async () => {
    await expect(run(b, "get")).rejects.toThrow("denied");
    expect(await run(b, "list")).toEqual({ rows: [] });
    await expect(db.exec("select * from br.sources")).rejects.toThrow();
    await expect(db.exec("delete from br.members")).rejects.toThrow();
  });
  it("enforces RLS even if direct read grants are added", async () => {
    await db.exec(
      "reset role;grant usage on schema br,auth to authenticated;grant select on br.members,br.sources,br.projects to authenticated;set role authenticated",
    );
    await run(b, "list");
    expect((await db.query("select * from br.sources")).rows).toHaveLength(0);
    await run(a, "list");
    expect((await db.query("select * from br.sources")).rows).toHaveLength(1);
    await db.exec(
      "reset role;revoke select on br.members,br.sources,br.projects from authenticated;set role authenticated",
    );
  });
  it("records profile preferences, consent and pending deletion", async () => {
    await run(c, "profile", { name: "Test", language: "English" });
    await run(c, "consent", { allowed: false });
    expect(await run(c, "deletion", {})).toMatchObject({
      display_name: "Test",
      deletion_requested_at: expect.any(String),
      consents: [{ allowed: false }],
    });
  });
  it("rejects invalid evidence, absent flags and accepted deletion", async () => {
    for (const patch of [
      { quote: "" },
      { quote: "  " },
      { source: 99 },
      { developer: undefined },
      { client: true },
    ])
      await expect(
        save({ ...project, items: [{ ...item, ...patch }] }),
      ).rejects.toThrow();
    await expect(save({ ...project, items: [] })).rejects.toThrow("immutable");
    await expect(
      run(a, "review", {
        id,
        revision: (await get()).revision,
        category: "Scope",
        decision: null,
      }),
    ).rejects.toThrow();
  });
  it("rejects stale writes and changed originals", async () => {
    await expect(run(a, "save", { id, revision: 0, project })).rejects.toThrow(
      "conflict",
    );
    await expect(save({ ...project, sources: ["Changed"] })).rejects.toThrow(
      "immutable",
    );
  });
  it("rejects unrelated dependencies and invalid evidence atomically", async () => {
    await expect(
      save({ ...project, items: [{ ...item, needs: [uuid()] }] }),
    ).rejects.toThrow();
    await expect(
      save({ ...project, items: [{ ...item, quote: "missing" }] }),
    ).rejects.toThrow();
    expect((await get()).project.items).toEqual([item]);
  });
  it("saves answers and private text", async () => {
    await save(
      {
        ...project,
        sources: ["Shop", "Blue"],
        questions: [
          { text: "Colour?", priority: 1, status: "Answered", answer: "Blue" },
        ],
      },
      { filename: "answer.txt" },
    );
    const d = await get();
    expect(d.responses[0].actor).toBe(a);
    expect(d.files[0].filename).toBe("answer.txt");
    await expect(run(c, "get")).rejects.toThrow();
  });
  it("isolates anonymous interview access and freezes submissions", async () => {
    const p = (await get()).project;
    await save({
      ...p,
      questions: [
        ...p.questions,
        { text: "Launch?", priority: 1, status: "Open" },
      ],
    });
    const rpc = async (op: string, b: object) =>
      (
        await db.query<{ v: { token: string; rows: { id: string }[] } }>(
          "select public.br_interview($1,$2) v",
          [op, JSON.stringify(b)],
        )
      ).rows[0].v;
    const { token } = await rpc("issue", { id });
    await db.exec(
      "set role anon;select set_config('test.uid','" + c + "',false)",
    );
    await expect(rpc("list", { id })).rejects.toThrow();
    await expect(rpc("open", { token: "wrong" })).rejects.toThrow();
    expect(await rpc("open", { token })).toEqual({ questions: ["Launch?"] });
    await expect(rpc("submit", { token, answers: [] })).rejects.toThrow();
    await rpc("submit", { token, answers: ["Next year"] });
    await expect(
      rpc("submit", { token, answers: ["Changed"] }),
    ).rejects.toThrow();
    await db.exec("set role authenticated");
    await get();
    const next = await rpc("issue", { id });
    const target = (await rpc("list", { id })).rows[0].id;
    await rpc("revoke", { id, target });
    await expect(rpc("open", { token: next.token })).rejects.toThrow();

    const expired = await rpc("issue", { id });
    await db.exec("reset role");
    await db.query(
      "update br.interviews set expires=clock_timestamp()-interval '1 second' where digest=sha256(convert_to($1,'UTF8'))",
      [expired.token],
    );
    await db.exec("set role anon");
    await expect(rpc("open", { token: expired.token })).rejects.toThrow(
      "unavailable",
    );
    await expect(
      rpc("submit", { token: expired.token, answers: ["Too late"] }),
    ).rejects.toThrow("unavailable");
    await db.exec("set role authenticated");
  });
  it("keeps perspectives independent and rejects unrelated requirement links", async () => {
    const d = await get(),
      requirement = d.project.items[0].id;
    async function record(user: string, op: string, b: object) {
      await db.query("select set_config('test.uid',$1,false)", [user]);
      return (
        await db.query<{ v: { rows: { kind: string }[] } }>(
          "select public.br_alignment($1,$2) v",
          [op, JSON.stringify({ id, ...b })],
        )
      ).rows[0].v;
    }
    await expect(record(c, "list", {})).rejects.toThrow("denied");
    await expect(
      record(a, "add", {
        kind: "client",
        requirement,
        body: "Client statement",
      }),
    ).rejects.toThrow("denied");
    await expect(
      record(a, "add", {
        kind: "developer",
        requirement: crypto.randomUUID(),
        body: "Other project",
      }),
    ).rejects.toThrow("invalid requirement");
    await get();
    const token = await invite("client");
    await run(c, "join", { token });
    await expect(
      record(c, "add", { kind: "estimate", requirement, body: "One week" }),
    ).rejects.toThrow("denied");
    await record(c, "add", {
      kind: "client",
      requirement,
      body: "Support search",
    });
    const data = await record(a, "add", {
      kind: "developer",
      requirement,
      body: "Support title search only",
    });
    expect(data.rows.map((x) => x.kind).sort()).toEqual([
      "client",
      "developer",
    ]);
    await run(a, "remove", { id, target: c });
  });
  it("requires both sides to confirm the current wording and invalidates stale proposals", async () => {
    const requirement = (await get()).project.items[0].id;
    const rpc = async (name: string, user: string, op: string, b: object) => {
      await db.query("select set_config('test.uid',$1,false)", [user]);
      return (
        await db.query<{
          v: {
            clientStatement: string;
            developerStatement: string;
            resolutions: { id: string; confirmations: { side: string }[] }[];
          };
        }>("select " + name + "($1,$2) v", [
          op,
          JSON.stringify({ id, requirement, ...b }),
        ])
      ).rows[0].v;
    };
    const resolve = (user: string, op: string, b: object = {}) =>
      rpc("public.br_resolve_alignment", user, op, b);
    const token = await invite("client");
    await run(c, "join", { token });
    const add = (user: string, kind: string, body: string) =>
      rpc("public.br_alignment", user, "add", { kind, body });
    await add(c, "client", "Include ISBN search");
    await add(a, "developer", "Exclude ISBN search");
    await expect(resolve(b, "list")).rejects.toThrow("denied");
    const current = await resolve(a, "list");
    const {
      resolutions: [proposal],
    } = await resolve(a, "propose", {
      clientStatement: current.clientStatement,
      developerStatement: current.developerStatement,
      wording: "Search by title and ISBN.",
    });
    await resolve(a, "confirm", { resolution: proposal.id, side: "client" });
    expect(
      (await resolve(a, "list")).resolutions[0].confirmations.map(
        (x) => x.side,
      ),
    ).toEqual(["developer"]);
    await expect(
      resolve(a, "confirm", { resolution: proposal.id }),
    ).rejects.toThrow();
    await resolve(c, "confirm", { resolution: proposal.id });
    expect(
      (await resolve(a, "list")).resolutions[0].confirmations,
    ).toHaveLength(2);
    await add(c, "client", "Title search only");
    const revised = await resolve(a, "list");
    expect(revised.clientStatement).not.toBe(current.clientStatement);
    await expect(
      resolve(a, "confirm", { resolution: proposal.id }),
    ).rejects.toThrow("stale");
    await run(a, "remove", { id, target: c });
  });
  it("binds a client review link to its verified email and consumes it once", async () => {
    await get();
    const result = await db.query<{ v: { token: string } }>(
      "select public.br_issue_review($1,$2) v",
      [id, c + "@example.com"],
    );
    const { token } = result.rows[0].v;
    await expect(run(b, "join", { token })).rejects.toThrow("denied");
    expect(detail.parse(await run(c, "join", { token })).role).toBe("client");
    await expect(run(b, "join", { token })).rejects.toThrow("denied");
    await run(a, "remove", { id, target: c });
  });
  it("freezes versions and restores by append", async () => {
    const p = (await get()).project;
    await save({ ...p, versions: [{ date, items: p.items, notes: "" }] });
    await expect(save(p)).rejects.toThrow("immutable");
    await run(a, "restore", { id, revision: (await get()).revision, n: 0 });
    expect((await get()).history[1].parent).toBe(0);
  });
  it("denies a second project and evidence owned by another identity", async () => {
    const other = uuid(),
      foreign = { ...project, id: other, items: [{ ...item, id: uuid() }] };
    await run(c, "create", { id: other, project: foreign });
    await expect(run(a, "get", { id: other })).rejects.toThrow("denied");
    const p = (await get()).project;
    await expect(
      save({
        ...p,
        items: [{ ...item, status: "Proposed", needs: [foreign.items[0].id] }],
      }),
    ).rejects.toThrow();
    const d = detail.parse(await run(c, "get", { id: other }));
    await run(c, "delete", { id: other, revision: d.revision });
  });
  it("revokes unused links and blocks client requirement changes", async () => {
    const token = await invite("client"),
      d = await get();
    await run(a, "revoke", { id, target: d.invitations[0].id });
    await expect(run(c, "join", { token })).rejects.toThrow("denied");
    await run(c, "join", { token: await invite("client") });
    const current = await get();
    await expect(
      run(c, "save", {
        id,
        revision: current.revision,
        project: {
          ...current.project,
          questions: current.project.questions.map((q) => ({
            ...q,
            priority: 3,
          })),
        },
      }),
    ).rejects.toThrow("denied");
    await expect(
      run(c, "save", {
        id,
        revision: current.revision,
        project: { ...current.project, items: [] },
      }),
    ).rejects.toThrow("denied");
    await run(a, "remove", { id, target: c });
  });
  it("preserves accepted answers on rejected edits", async () => {
    const p = (await get()).project;
    await expect(
      save({ ...p, questions: [{ ...p.questions[0], answer: "Shop" }] }),
    ).rejects.toThrow("immutable");
    expect((await get()).project.questions[0].answer).toBe("Blue");
  });
  it("freezes measurable criteria and records version-bound verification history", async () => {
    const p = (await get()).project,
      requirement = p.items[0].id,
      version = p.versions.length;
    const rpc = async (name: string, user: string, op: string, b: object) => {
      await db.query("select set_config('test.uid',$1,false)", [user]);
      return (
        await db.query<{
          v: {
            criteria: { criterion: string }[];
            latest: { outcome: string }[];
            checks: unknown[];
            newCriteria: number;
          };
        }>("select " + name + "($1,$2) v", [op, JSON.stringify({ id, ...b })])
      ).rows[0].v;
    };
    const criterion = (body: string) =>
      rpc("public.br_alignment", a, "add", {
        requirement,
        kind: "criterion",
        body,
      });
    await criterion("Search returns matching titles");
    await save({
      ...p,
      versions: [...p.versions, { items: p.items, notes: p.notes, date }],
    });
    const read = () => rpc("public.br_verification", a, "list", { version });
    const frozen = await read();
    expect(frozen.criteria).toHaveLength(1);
    await criterion("Search returns within two seconds");
    expect(await read()).toMatchObject({
      criteria: frozen.criteria,
      newCriteria: 1,
    });
    const record = (user: string, outcome: string) =>
      rpc("public.br_verification", user, "record", {
        version,
        criterion: frozen.criteria[0].criterion,
        outcome,
        evidence: "Observable result",
      });
    await expect(record(c, "Passed")).rejects.toThrow("denied");
    await record(a, "Failed");
    await record(a, "Passed");
    expect(await read()).toMatchObject({ latest: [{ outcome: "Passed" }] });
    expect((await read()).checks).toHaveLength(2);
    await expect(
      rpc("public.br_verification", a, "record", {
        version: 0,
        criterion: frozen.criteria[0].criterion,
        outcome: "Passed",
        evidence: "Wrong version",
      }),
    ).rejects.toThrow();
  });
  it("rejects expired invitations", async () => {
    const token = await invite("reader");
    await db.exec(
      "reset role;update br.invitations set expires=now()-interval '1 hour';set role authenticated",
    );
    await expect(run(c, "join", { token })).rejects.toThrow("denied");
  });
  it("consumes once and enforces membership", async () => {
    const token = await invite("reader");
    await run(b, "join", { token });
    await expect(run(c, "join", { token })).rejects.toThrow();
    await expect(
      run(b, "delete", { id, revision: (await get()).revision }),
    ).rejects.toThrow("denied");
    await expect(
      run(b, "role", { id, target: b, role: "developer" }),
    ).rejects.toThrow("denied");
    await expect(
      run(b, "save", { id, revision: (await get()).revision, project }),
    ).rejects.toThrow("denied");
  });
  it("requires independent approvals", async () => {
    const approve = async (user: string, side: string) =>
      run(user, "approve", {
        id,
        revision: (await get()).revision,
        n: 0,
        side,
      });
    await expect(approve(b, "developer")).rejects.toThrow();
    await expect(approve(a, "client")).rejects.toThrow("denied");
    await run(a, "role", { id, target: b, role: "client" });
    await approve(b, "client");
    await expect(approve(b, "developer")).rejects.toThrow();
    await approve(a, "developer");
    expect((await get()).approvals).toHaveLength(2);
  });
  it("persists review and proposal decisions", async () => {
    await run(b, "review", {
      id,
      revision: (await get()).revision,
      category: "Scope",
      decision: "Blocked",
    });
    await run(b, "propose", { id, text: "Add search" });
    const d = await get();
    expect(d.reviews[0].decision).toBe("Blocked");
    await run(a, "decide", {
      id,
      revision: d.revision,
      target: d.proposals[0].id,
      status: "Accepted",
    });
    expect((await get()).proposals[0].status).toBe("Accepted");
  });
  it("archives without losing access and prevents edits", async () => {
    await run(a, "archive", {
      id,
      revision: (await get()).revision,
      archived: true,
    });
    await expect(save((await get()).project)).rejects.toThrow("denied");
    await run(a, "archive", {
      id,
      revision: (await get()).revision,
      archived: false,
    });
  });
  it("keeps reviewed visual versions immutable and rejects foreign requirements, parents and stale approvals", async () => {
    const requirement = (await get()).project.items[0].id;
    const node = {
      id: "search",
      label: "Search",
      description: "Search screen",
      requirements: [requirement],
      blocks: ["Search box"],
    };
    const graph = { title: "Catalogue", nodes: [node], edges: [] };
    const rpc = async (user: string, op: string, b: object) => {
      await db.query("select set_config('test.uid',$1,false)", [user]);
      return (
        await db.query<{
          v: {
            versions: {
              id: string;
              graph: typeof graph;
              stale: string[];
              feedback: { kind: string }[];
            }[];
          };
        }>("select public.br_visualscope($1,$2) v", [
          op,
          JSON.stringify({ id, ...b }),
        ])
      ).rows[0].v;
    };
    await expect(rpc(c, "list", {})).rejects.toThrow("denied");
    await expect(
      rpc(a, "publish", {
        kind: "Wireframe",
        graph: {
          ...graph,
          nodes: [{ ...node, requirements: [crypto.randomUUID()] }],
        },
      }),
    ).rejects.toThrow("invalid requirement");
    await expect(
      rpc(a, "publish", {
        kind: "Wireframe",
        parent: crypto.randomUUID(),
        graph,
      }),
    ).rejects.toThrow("invalid parent");
    const original = (await rpc(a, "publish", { kind: "Wireframe", graph }))
      .versions[0];
    await rpc(b, "feedback", {
      version: original.id,
      kind: "Comment",
      body: "Check catalogue filters",
    });
    await expect(
      rpc(b, "publish", { kind: "Wireframe", graph }),
    ).rejects.toThrow("denied");
    await rpc(a, "feedback", {
      version: original.id,
      kind: "Approved",
      body: "Approved for illustration",
    });
    const changed = await rpc(a, "publish", {
      kind: "Wireframe",
      parent: original.id,
      graph: { ...graph, title: "Catalogue revision" },
    });
    expect(changed.versions.find((v) => v.id === original.id)).toMatchObject({
      graph,
      feedback: [{ kind: "Comment" }, { kind: "Approved" }],
    });
    const p = (await get()).project;
    await save({
      ...p,
      items: p.items.map((i) =>
        i.id === requirement
          ? { ...i, text: "Changed requirement", status: "Proposed" }
          : i,
      ),
    });
    expect(
      (await rpc(a, "list", {})).versions.find((v) => v.id === original.id)
        ?.stale,
    ).toEqual([requirement]);
    await expect(
      rpc(b, "feedback", {
        version: original.id,
        kind: "Approved",
        body: "Stale",
      }),
    ).rejects.toThrow("stale");
  });
  it("revokes access, exports and deletes", async () => {
    await run(a, "remove", { id, target: b });
    await expect(run(b, "get")).rejects.toThrow();
    expect(JSON.parse(JSON.stringify(await get())).project.sources).toContain(
      "Blue",
    );
    await run(a, "delete", { id, revision: (await get()).revision });
    await expect(get()).rejects.toThrow();
  });
  it("denies revoked sessions", async () => {
    await db.exec(
      "reset role;delete from auth.sessions;set role authenticated",
    );
    await expect(run(a, "account", {})).rejects.toThrow("denied");
  });
});
