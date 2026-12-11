import { brief, type Project } from "./project";

const escape = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ]!,
  );

/** Self-contained, escaped document. Browser Print → Save as PDF needs no service. */
export function briefDocument(project: Project, cloud = false) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>${escape(project.name)} · BriefReady</title>
<style>body{font:16px/1.65 system-ui,sans-serif;color:#18232d;background:#fff;margin:40px auto;padding:0 24px;max-width:850px}h1{line-height:1.2}pre{font:inherit;white-space:pre-wrap;overflow-wrap:anywhere}aside{color:#4a5560;border-bottom:1px solid #ccd5dd;padding-bottom:16px}@media print{body{margin:0;max-width:none}.instructions{display:none}pre{font-size:11pt}}</style>
</head><body><h1>${escape(project.name)}</h1><aside>BriefReady · Clear before you build<br>Review copy · approvals and unresolved decisions are recorded below.</aside>
<p class="instructions">Use your browser’s Print command to print this brief or save it as a PDF.</p>
<pre>${escape(brief(project, cloud))}</pre></body></html>`;
}

export function downloadDocument(
  content: string,
  name: string,
  mime = "text/plain;charset=utf-8",
) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
