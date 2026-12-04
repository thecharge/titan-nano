import { spyOn } from "bun:test";
import { promisify } from "node:util";
import { gunzip } from "node:zlib";
import { buildDashboardAsset } from "@titan/server";

export async function dashboardBuildFailure(message: string) {
  const spawn = spyOn(Bun, "spawn").mockImplementation(() => {
    throw new Error(message);
  });
  try {
    return await buildDashboardAsset();
  } finally {
    spawn.mockRestore();
  }
}
export async function dashboardBuildSource() {
  return (await promisify(gunzip)(Buffer.from(await buildDashboardAsset(), "base64"))).toString();
}
