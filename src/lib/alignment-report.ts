import type { Project } from "./project";

export function alignmentReport(
  p: Project,
  requirement: string,
  client?: string,
  developer?: string,
  assigned = false,
) {
  const item = p.items.find((i) => i.id === requirement);
  if (!item) return [];
  const findings: { label: string; evidence: string[]; question: string }[] =
    [];
  const add = (label: string, evidence: string[], question: string) =>
    findings.push({ label, evidence, question });
  const statements = [client, developer].filter((x): x is string => !!x);
  const name = item.text;
  const languageExcludes = (s: string) =>
    /\b(?:exclude|out of scope|do not|without|will not)\b/i.test(s);
  if (!client || !developer)
    add(
      "Missing perspective",
      statements,
      "What outcome should “" + name + "” achieve, and what is excluded?",
    );
  else if (client.trim().toLowerCase() !== developer.trim().toLowerCase()) {
    const possibleConflict =
      languageExcludes(client) !== languageExcludes(developer);
    add(
      possibleConflict ? "Possible scope conflict" : "Different wording",
      statements,
      possibleConflict
        ? "Which parts of “" + name + "” are in scope and which are excluded?"
        : "Where do these interpretations differ, and what result should both parties be able to observe?",
    );
  }
  if (item.status === "Proposed" || item.status === "Unclear")
    add(
      "Scope addition awaiting review",
      item.quote ? [item.quote] : [name],
      "Should “" + name + "” enter the next agreed scope version?",
    );
  const pending = p.questions.filter((q) => q.status === "Open" && !q.answer);
  if (pending.length)
    add(
      "Open project decisions",
      pending.slice(0, 3).map((q) => q.text),
      pending[0].text,
    );
  for (const [category, label, question] of [
    [
      "Timeline",
      "Unconfirmed deadline",
      "What delivery date or milestone must be met?",
    ],
    [
      "Budget",
      "Unconfirmed budget",
      "What budget limit is approved, and who can authorize changes?",
    ],
  ]) {
    const entries = p.items.filter(
      (i) => i.category === category && i.status !== "Rejected",
    );
    if (
      !entries.some((i) => i.client && i.developer && i.status === "Accepted")
    )
      add(
        label,
        entries.slice(0, 2).map((i) => i.quote || i.text),
        question,
      );
  }
  if (!assigned)
    add(
      "Responsibility not recorded",
      [],
      "Who will provide inputs, implement and approve “" + name + "”?",
    );
  return findings;
}
