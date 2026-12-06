import { Window } from "happy-dom";
import { skill } from "./catalog.ts";
import { serverFixture } from "./server.ts";

async function pageRows(html: string, base: URL) {
  const window = new Window({ settings: { disableJavaScriptEvaluation: true } });
  try {
    window.document.body.innerHTML = html;
    const rows = [...window.document.querySelectorAll("article.row a")].map((link) =>
      new URL(link.getAttribute("href") ?? "", base).searchParams.get("id"),
    );
    const next = [...window.document.querySelectorAll("a")]
      .find((link) => link.textContent === "Next page")
      ?.getAttribute("href");
    return { rows, next };
  } finally {
    await window.happyDOM.close();
  }
}

export async function runPaging(count: number) {
  const fixture = await serverFixture();
  try {
    const saved = await fixture.catalog.create(fixture.identity, {
      requestKey: "skill",
      content: skill(),
    });
    const workflow = await fixture.catalog.create(fixture.identity, {
      requestKey: "workflow",
      content: {
        kind: "workflow",
        title: "Paged work",
        steps: [{ key: "work", skill: { id: saved.id, revision: 1 }, persona: null, after: [] }],
      },
    });
    const ids: string[] = [];
    for (let index = 0; index < count; index++) {
      const run = await fixture.catalog.runs.start(fixture.identity, {
        requestKey: String(index),
        workflow: { id: workflow.id, revision: 1 },
        brief: "Keep the saved work visible across pages.",
      });
      ids.push(run.id);
    }
    const response = await fetch(new URL("/dashboard?view=runs", fixture.server.url));
    const first = await pageRows(await response.text(), fixture.server.url);
    const next = first.next ? await fetch(new URL(first.next, fixture.server.url)) : null;
    const second = next ? await pageRows(await next.text(), fixture.server.url) : null;
    return {
      status: response.status,
      first: first.rows.length,
      second: second?.rows.length,
      repeated: first.rows.some((id) => second?.rows.includes(id)),
      ids: [...first.rows, ...(second?.rows ?? [])].sort(),
      expected: ids.sort(),
      more: second?.next ?? null,
    };
  } finally {
    await fixture.close();
  }
}
