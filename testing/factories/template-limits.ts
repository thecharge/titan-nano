import { Authoring } from "@titan/constants";
import { templateContent } from "./authoring.ts";
import { withPeople } from "./people.ts";

export async function templateTailLimit(tail: string, fits: boolean) {
  return withPeople(async (catalog, owner) => {
    const record = await catalog.create(owner, {
      requestKey: "create",
      content: {
        ...templateContent("email"),
        body: "{{status}}".repeat(Authoring.maximumOutput / Authoring.maximumValue) + tail,
        fields: [{ key: "status", type: "string" }],
      },
    });
    return catalog.render(owner, {
      id: record.id,
      revision: 1,
      values: {
        status: "x".repeat(Authoring.maximumValue - Buffer.byteLength(tail) - Number(fits)) + tail,
      },
    });
  });
}
