import { SpaceOperations } from "@titan/constants";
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

export function boardPage(rows: string, selected: string): string {
  return `<div class="layout"><section class="panel" aria-label="Problem board list"><h2>Problem boards</h2>${rows || "<p>No problem boards yet.</p>"}</section><section aria-label="Board controls">${selected}<section class="panel"><h2>New problem board</h2><form class="run-controls" method="post" action="/dashboard/${SpaceOperations.boardCreate}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}"><label>Title<input name="title" required maxlength="160"></label><button type="submit">Create board</button></form></section></section></div>`;
}

export function boardRow(title: string, href: string, revision: number, entries: number): string {
  return `<article class="row"><div class="row-heading"><h3><a href="${escapeDashboard(href)}">${escapeDashboard(title)}</a></h3><span class="tag">v${revision}</span></div><p class="meta">${entries} entries</p></article>`;
}

export function boardDetail(
  title: string,
  revision: number,
  entriesHtml: string,
  formHtml: string,
): string {
  return `<section class="panel" aria-label="Selected problem board"><div class="row-heading"><h2>${escapeDashboard(title)}</h2><span class="tag">v${revision}</span></div>${entriesHtml || "<p>No board entries yet.</p>"}${formHtml}</section>`;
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
