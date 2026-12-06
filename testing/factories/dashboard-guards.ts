import { serverFixture } from "./server.ts";

export async function dashboardCookie(path: string, protocol: string) {
  const fixture = await serverFixture();
  try {
    const url = new URL(path, fixture.server.url);
    url.protocol = protocol;
    const response = await fixture.server.fetch(new Request(url));
    await response.body?.cancel();
    return { status: response.status, cookies: response.headers.getSetCookie() };
  } finally {
    await fixture.close();
  }
}

export async function refusedDashboardRequest(input: string, form: boolean) {
  const fixture = await serverFixture();
  try {
    const url = new URL(form ? "/dashboard/catalog.create" : input, fixture.server.url);
    const response = await fixture.server.fetch(
      new Request(
        url,
        form
          ? {
              method: "POST",
              headers: { origin: url.origin, "content-type": input },
              body: "{}",
            }
          : {},
      ),
    );
    return {
      status: response.status,
      body: await response.text(),
      records: (await fixture.catalog.list(fixture.identity, {})).length,
    };
  } finally {
    await fixture.close();
  }
}
