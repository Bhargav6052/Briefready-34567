export const categories = [
  "Objective",
  "Scope",
  "Features",
  "Constraints",
  "Dependencies",
  "Content",
  "Timeline",
  "Budget",
  "Responsibilities",
  "Acceptance criteria",
  "Exclusions",
];
export type Item = {
  id: string;
  text: string;
  category: string;
  source: number;
  quote: string;
  status: string;
  client: boolean;
  developer: boolean;
  block: boolean;
  needs?: string[];
};
export type Snapshot = { items: Item[]; notes: string; date: string };
export type Project = Snapshot & {
  id: string;
  name: string;
  mode: string;
  sources: string[];
  questions: {
    text: string;
    priority: number;
    status: string;
    answer?: string;
  }[];
  tasks: { text: string; done: boolean }[];
  versions: Snapshot[];
};
export type Data = { projects: Project[]; language: string; revision: number };
export function changes(a: Item[], b: Item[]) {
  return [
    ...b.map((x) => {
      const old = a.find((y) => y.id === x.id);
      return !old
        ? "Added · " + x.text
        : JSON.stringify(old) !== JSON.stringify(x)
          ? "Modified · " + x.text
          : "";
    }),
    ...a
      .filter((x) => !b.some((y) => y.id === x.id))
      .map((x) => "Removed · " + x.text),
  ].filter(Boolean);
}
export function brief(p: Project, cloud = false) {
  return [
    p.name,
    p.mode === "Client" ? "Client brief" : "Technical brief",
    p.notes,
    ...categories.map(
      (c) =>
        c +
        "\n" +
        (p.items
          .filter(
            (x) => x.category === c && x.status === "Accepted" && x.client,
          )
          .map(
            (x) =>
              x.text +
              (p.mode === "Developer"
                ? " · feasibility " +
                  (x.developer ? "approved" : "pending") +
                  " · " +
                  (x.quote ? "“" + x.quote + "”" : "manual")
                : ""),
          )
          .join("\n") || "To be confirmed"),
    ),
    "Open decisions",
    ...p.questions.filter((q) => !q.answer).map((q) => q.text),
    ...p.items
      .filter(
        (x) =>
          x.status !== "Rejected" &&
          (!x.client || x.status !== "Accepted" || x.block),
      )
      .map((x) => (x.block ? "Blocker · " : "Review · ") + x.text),
    "Deliverables",
    ...p.tasks.map((x) => (x.done ? "[x] " : "[ ] ") + x.text),
    cloud
      ? "Version decisions cover saved requirements and notes. Check ScopeLock for approvers."
      : "Local review only. Confirm commitments with participants.",
  ].join("\n\n");
}
export function storage() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const r = indexedDB.open("briefready", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("local");
    r.onerror = () => reject(r.error);
    r.onsuccess = () => resolve(r.result);
  });
}
export async function transaction(next?: Data) {
  const db = await storage();
  return new Promise<Data>((resolve, reject) => {
    const tx = db.transaction("local", next ? "readwrite" : "readonly"),
      store = tx.objectStore("local"),
      r = store.get("drafts");
    let data: Data;
    r.onsuccess = () => {
      data = r.result ?? { projects: [], language: "Automatic", revision: 0 };
      if (next) {
        if (next.revision !== data.revision) {
          tx.abort();
          return;
        }
        data = { ...next, revision: data.revision + 1 };
        store.put(data, "drafts");
      }
    };
    tx.oncomplete = () => {
      db.close();
      resolve(data);
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error);
    };
  });
}
