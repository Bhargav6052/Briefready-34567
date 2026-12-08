import type { Project } from "../lib/project";
export default function Voice({
  project: p,
  cloud = false,
  children,
}: {
  project: Project;
  cloud?: boolean;
  children: React.ReactNode;
}) {
  return (
    <>
      <div className="voice">
        <div className="orb" data-state="Offline" />
        <h2>Conversation history</h2>
      </div>
      {children}
      <div className="row">
        <a
          href={
            "/workspace?" +
            (cloud ? "cloud=1&" : "") +
            "id=" +
            p.id +
            "&view=Discovery"
          }
        >
          Switch to text →
        </a>
      </div>

      <details>
        <summary>Text conversation history</summary>
        {p.questions.length ? (
          p.questions.map((q, i) => (
            <article key={i}>
              {q.text}
              <pre>{q.answer || q.status}</pre>
            </article>
          ))
        ) : (
          <p>No saved questions.</p>
        )}
      </details>
      <h3>Requirement preview</h3>
      {p.items.length
        ? p.items.map((x) => (
            <p key={x.id}>
              {x.text} · {x.status}
            </p>
          ))
        : "No requirements yet."}
    </>
  );
}
