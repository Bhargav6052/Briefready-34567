import { z } from "zod";
import { categories, type Project } from "./project";
const id = z.uuid(),
  short = z
    .string()
    .max(4000)
    .refine((s) => !!s.trim()),
  num = z.int().nonnegative(),
  role = z.enum(["developer", "client", "reviewer", "reader"]),
  category = z.enum(categories),
  decision = z.enum(["Pending", "Reviewed", "Blocked", "Not applicable"]);
export const exact = (source: string, quote: string) =>
  !quote || (!!quote.trim() && source.includes(quote));
const item = z.strictObject({
  id,
  text: short,
  category,
  source: num,
  manual: z.boolean().optional(),
  quote: z.string().max(65536),
  status: z.enum(["Proposed", "Unclear", "Accepted", "Rejected"]),
  client: z.boolean(),
  developer: z.boolean(),
  block: z.boolean(),
  needs: z.array(id).max(100).optional(),
});
const snapshot = z.strictObject({
  items: z.array(item).max(500),
  notes: z.string().max(100000),
  date: z.iso.datetime(),
});
export const project = snapshot
  .extend({
    id,
    name: z.string().trim().min(1).max(120),
    mode: z.enum(["Client", "Developer"]),
    sources: z
      .array(
        z
          .string()
          .max(150000)
          .refine((s) => !!s.trim()),
      )
      .min(1)
      .max(500),
    questions: z
      .array(
        z.strictObject({
          text: short,
          priority: z.int().min(1).max(3),
          status: z.enum([
            "Open",
            "Answered",
            "Deferred",
            "Skipped",
            "Resolved",
          ]),
          answer: z.string().min(1).optional(),
        }),
      )
      .max(500),
    tasks: z.array(z.strictObject({ text: short, done: z.boolean() })).max(500),
    versions: z.array(snapshot).max(150),
  })
  .refine(
    (p) =>
      new Set(p.questions.map((q) => q.text)).size === p.questions.length &&
      p.questions.every((q) => !q.answer || p.sources.includes(q.answer)) &&
      [p, ...p.versions].every((v) =>
        v.items.every(
          (i) =>
            p.sources[i.source] !== undefined &&
            exact(p.sources[i.source], i.quote),
        ),
      ),
  );
export function transfer(input: Project) {
  const p = project.parse(input);
  for (const v of [p, ...p.versions])
    for (const i of v.items) {
      i.client = i.developer = false;
      if (i.quote === "") i.manual = true;
    }
  return p;
}
export const filename = z
  .string()
  .regex(/^[a-zA-Z0-9_-][a-zA-Z0-9_ .-]{0,90}\.txt$/);
export function documentText(name: string, bytes: Uint8Array) {
  filename.parse(name);
  if (!bytes.length || bytes.length > 65536) throw Error("size");
  const s = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
    bytes,
  );
  if (
    !s.trim() ||
    Array.from(s).some(
      (c) => c.charCodeAt(0) < 32 && !["\n", "\r", "\t"].includes(c),
    )
  )
    throw Error("text");
  return s;
}
const rev = { id, revision: num },
  target = { id, target: id },
  side = z.enum(["client", "developer"]),
  token = z.string().regex(/^[a-f0-9]{64}$/);
export const shapes = {
  account: {},
  profile: { name: z.string().max(80), language: z.string().max(60) },
  deletion: {},
  consent: { allowed: z.boolean() },
  list: { search: z.string().max(120), page: num.max(10000) },
  get: { id },
  create: { id, project },
  save: { ...rev, project, filename: filename.optional() },
  delete: rev,
  archive: { ...rev, archived: z.boolean() },
  invite: { id, role },
  join: { token },
  remove: target,
  revoke: target,
  role: { ...target, role },
  approve: { ...rev, n: num, side },
  restore: { ...rev, n: num },
  review: { ...rev, category, decision },
  propose: { id, text: short },
  decide: { ...rev, target: id, status: z.enum(["Accepted", "Rejected"]) },
};
export type Op = keyof typeof shapes;
export function command(op: string, input: unknown) {
  if (!Object.hasOwn(shapes, op)) throw Error("operation");
  const b = z.strictObject(shapes[op as Op]).parse(input) as Record<
    string,
    unknown
  >;
  if (b.filename) {
    const p = project.parse(b.project);
    documentText(
      String(b.filename),
      new TextEncoder().encode(p.sources.at(-1)),
    );
  }
  return b;
}
const access = z.enum(["owner", ...role.options]);
export const detail = z.object({
  project,
  revision: num,
  role: access,
  archived: z.boolean(),
  token: token.optional(),
  members: z.array(z.object({ uid: id, role: access })),
  invitations: z.array(z.object({ id, role, expires: z.string() })),
  approvals: z.array(
    z.object({ n: num, actor: id, side, created_at: z.string() }),
  ),
  reviews: z.array(z.object({ category, decision, revision: num, actor: id })),
  evidence: z.array(z.object({ n: num, actor: id, created_at: z.string() })),
  files: z.array(z.object({ n: num, filename })),
  responses: z.array(
    z.object({ question: z.string(), actor: id, source: num }),
  ),
  proposals: z.array(
    z.object({ id, body: z.string(), status: z.string(), actor: id }),
  ),
  history: z.array(
    z.object({
      n: num,
      parent: z.number().nullable(),
      restored_from: z.number().nullable(),
      actor: id,
      created_at: z.string(),
    }),
  ),
});
export type Detail = z.infer<typeof detail>;
export const listing = z.object({
  rows: z.array(
    z.object({ id, name: z.string(), archived: z.boolean(), role: access }),
  ),
});
export const account = z.object({
  uid: id,
  display_name: z.string(),
  language: z.string(),
  deletion_requested_at: z.string().nullable(),
  consents: z.array(
    z.object({
      purpose: z.string(),
      allowed: z.boolean(),
      created_at: z.string(),
    }),
  ),
});
export function response(op: string) {
  return op === "delete"
    ? z.strictObject({})
    : op === "list"
      ? listing
      : ["account", "profile", "deletion", "consent"].includes(op)
        ? account
        : detail;
}
