import { expect, test } from "bun:test";
import { localConfigurationCase } from "../../factories/local-configuration.ts";

test.each(["podman", "docker"])(
  "keeps local configuration and container selection consistent: %s",
  (mode) => {
    const result = localConfigurationCase(mode);
    expect(result.engine).toBe(mode);
    expect(result.bootstrap.engine).toBe(mode);
    expect(result.configuration.host).toBe("127.0.0.1");
    expect(result.configuration.port).toBe(7734);
    expect(result.origin).toBe("http://127.0.0.1:7734");
    expect(result.documents.archive).toEndWith("documentation.json");
  },
);
test.each(["remote", "sqlite"])("refuses unsafe local configuration: %s", (mode) => {
  expect(() => localConfigurationCase(mode)).toThrow();
});
test.each(["paths", "podman"])("keeps explicit state and guide locations separate: %s", (mode) => {
  const result = localConfigurationCase(mode);
  expect(result.root).not.toBe(result.documents.root);
  expect(result.origin).toBe(mode === "paths" ? "http://127.0.0.1:7735" : "http://127.0.0.1:7734");
  expect(result.documents.archive === null).toBe(mode === "paths");
});
