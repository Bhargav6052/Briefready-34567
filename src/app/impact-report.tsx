import { scopeImpact } from "../lib/impact";
import type { Snapshot } from "../lib/project";

export function ImpactReport({
  baseline,
  comparison,
}: {
  baseline: Snapshot;
  comparison: Snapshot;
}) {
  const report = scopeImpact(baseline.items, comparison.items);
  return (
    <article>
      <h3>ImpactLens</h3>
      <p>
        Compare the selected baseline and comparison. Recorded dependencies
        identify items to review. Time and cost still require a developer
        estimate.
      </p>
      {report.direct.length ? (
        <>
          <h4>Direct scope changes</h4>
          <ul>
            {report.direct.map((change) => (
              <li key={change.id}>
                {change.action} · {change.name}
                {change.fields.length > 0 && " · " + change.fields.join(", ")}
                {change.excluded && " · Outside scope"}
              </li>
            ))}
          </ul>
          <h4>Potential downstream impact</h4>
          {report.affected.length ? (
            <ul>
              {report.affected.map((item) => (
                <li key={item.id}>
                  {item.name} · Review because {item.causes.join(", ")} changed
                </li>
              ))}
            </ul>
          ) : (
            <p>
              No additional affected requirements found in the recorded links.
            </p>
          )}
        </>
      ) : (
        <p>No scope changes in this comparison.</p>
      )}
    </article>
  );
}
