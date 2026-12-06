import { Window } from "happy-dom";
import { newPerson } from "./people.ts";
import { withPeopleServer } from "./people-server.ts";
import { projectChange, projectRequest } from "./projects.ts";

export async function projectPeoplePage(mode: string) {
  return withPeopleServer(async (catalog, owner, base) => {
    const created = await catalog.projects.create(owner, projectRequest());
    const members = [...created.members];
    for (let index = 0; index < 12; index++) {
      const person = await catalog.people.update(owner, {
        ...newPerson("reader"),
        name: `Project person ${index}`,
      });
      members.push({ identityId: person.identityId, role: "reader" });
    }
    await catalog.projects.update(owner, { ...projectChange(created), members });
    const url = new URL("/dashboard", base);
    url.search = new URLSearchParams({ view: "projects", id: created.id }).toString();
    if (mode === "search") url.searchParams.set("memberSearch", "Project person 11");
    if (mode === "invalid-after") url.searchParams.set("memberAfter", "not-a-uuid");
    if (mode === "long-search") url.searchParams.set("memberSearch", "x".repeat(161));
    const response = await fetch(url);
    const window = new Window({ settings: { disableJavaScriptFileLoading: true } });
    try {
      window.document.body.innerHTML = await response.text();
      const panel = window.document.querySelector('[aria-label="Current project members"]');
      const next = panel?.querySelector("a");
      let nextCount = 0;
      if (next) {
        const page = await fetch(new URL(next.getAttribute("href") ?? "", base));
        window.document.body.innerHTML = await page.text();
        nextCount = window.document.querySelectorAll(
          '[aria-label="Current project members"] li',
        ).length;
      }
      return {
        status: response.status,
        count: panel?.querySelectorAll("li").length ?? 0,
        next: Boolean(next),
        nextCount,
        search: panel?.querySelector("input[name=memberSearch]")?.getAttribute("value"),
        names: panel?.textContent,
      };
    } finally {
      await window.happyDOM.close();
    }
  });
}
