import { BoardEntryKinds, SpaceLimits, SpaceOperations } from "@titan/constants";
import { escapeDashboard } from "./html.ts";

export const SpaceMessages = {
  title: "Problem boards",
  channelCreate: "Create a scoped team or problem channel with explicit members.",
  channelPost: "Post an ordered message with optional attachments to a channel you belong to.",
  channelRead: "Replay saved messages from a channel after a cursor. Foreign channels stay hidden.",
  channelAck: "Record a read receipt on a channel. A read receipt never approves work.",
  boardCreate: "Create a versioned problem board linked to an optional specification.",
  boardUpdate:
    "Add a hypothesis, question, decision, check, challenge, or dispute with version guard.",
  boardRead: "Read a shared problem board and all attributed entries.",
  boardList: "List problem boards you own or belong to.",
  missing: "This channel or problem board is not available.",
} as const;

export function boardPage(rows: string, selected: string, next = ""): string {
  if (selected) {
    return `<div class="detail-stack"><a class="back-link" href="${SpaceLimits.href}">Back to problem boards</a>${selected}</div>`;
  }
  return `<div class="detail-stack"><section class="panel" aria-label="Problem board list"><h2>Problem boards</h2><p>Track shared hypotheses, evidence, decisions, and independent challenges with optimistic version guards.</p>${rows || "<p>No problem boards yet.</p>"}${next}</section><details class="panel create-panel"><summary>New problem board</summary><form class="run-controls" method="post" action="/dashboard/${SpaceOperations.boardCreate}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><label>Title<input name="title" required maxlength="160"></label><button type="submit">Create board</button></form></details></div>`;
}

export function boardRow(title: string, href: string, revision: number, entries: number): string {
  return `<article class="row"><div class="row-heading"><h3><a href="${escapeDashboard(href)}">${escapeDashboard(title)}</a></h3><span class="tag">v${revision}</span></div><p class="meta">${entries} entries</p></article>`;
}

export function boardDetail(
  id: string,
  title: string,
  revision: number,
  entriesHtml: string,
): string {
  const kindOptions = BoardEntryKinds.map(
    (kind) => `<option value="${escapeDashboard(kind)}">${escapeDashboard(kind)}</option>`,
  ).join("");
  return `<section class="panel" aria-label="Selected problem board"><div class="row-heading"><h2>${escapeDashboard(title)}</h2><span class="tag">v${revision}</span></div>${entriesHtml || "<p>No board entries yet.</p>"}</section><section class="panel" aria-label="Post board entry"><h2>Post board entry</h2><form class="run-controls" method="post" action="/dashboard/${SpaceOperations.boardUpdate}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><input type="hidden" name="id" value="${escapeDashboard(id)}"><input type="hidden" name="expectedRevision" value="${revision}"><div class="form-grid"><label>Entry kind<select name="kind">${kindOptions}</select></label><label>Role or persona label<input name="personaLabel" maxlength="120" placeholder="Builder or independent reviewer"></label></div><label>Content<textarea name="content" required maxlength="16000"></textarea></label><button type="submit">Post entry</button></form></section>`;
}

export function boardEntryRow(
  kind: string,
  authorId: string,
  role: string,
  content: string,
  personaLabel?: string | null,
): string {
  const author = personaLabel ? `${personaLabel} (${role})` : `${authorId.slice(0, 8)} (${role})`;
  return `<article class="row"><div class="row-heading"><span class="tag tag-${escapeDashboard(kind)}">${escapeDashboard(kind)}</span><span class="meta" title="${escapeDashboard(authorId)}">${escapeDashboard(author)}</span></div><p>${escapeDashboard(content)}</p></article>`;
}
