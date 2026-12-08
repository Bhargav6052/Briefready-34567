import type { Project } from "../lib/project";
export default function Voice({
  project: p,
  cloud = false,
  children,
  state = "Offline",
}: {
  project: Project;
  cloud?: boolean;
  children: React.ReactNode;
  state?: "Offline" | "Listening" | "Thinking" | "Speaking" | "Paused";
}) {
  return (
    <>
      <div className="voice">
        <div className="orb" data-state={state} />
        <h2>{state}</h2>Voice service unavailable. Microphone off. No audio is
        captured.
      </div>
      {children}
      <div className="row">
        {["Microphone", "Pause", "Resume", "End conversation"].map((x) => (
          <button disabled key={x}>
            {x}
          </button>
        ))}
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
      <h3>Live transcript</h3>No voice messages. Text history is in Discovery.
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
