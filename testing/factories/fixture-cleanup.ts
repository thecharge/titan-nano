import { SQL } from "bun";
import { FixtureDatabase } from "./catalog.ts";

const workspaceDeletes = [
  "DELETE FROM titan_verification_request WHERE workspace_id=$1",
  "DELETE FROM titan_verification_publication WHERE workspace_id=$1",
  "DELETE FROM titan_verification_report WHERE workspace_id=$1",
  "DELETE FROM titan_platform_request WHERE workspace_id=$1",
  "DELETE FROM titan_starter_manifest WHERE workspace_id=$1",
  "DELETE FROM titan_async_operation WHERE workspace_id=$1",
  "DELETE FROM titan_adapter_request WHERE workspace_id=$1",
  "DELETE FROM titan_adapter_event WHERE workspace_id=$1",
  "DELETE FROM titan_adapter_connection WHERE workspace_id=$1",
  "DELETE FROM titan_org_request WHERE workspace_id=$1",
  "DELETE FROM titan_org_account WHERE workspace_id=$1",
  "DELETE FROM titan_org_catalog WHERE workspace_id=$1",
  "DELETE FROM titan_reliability_request WHERE workspace_id=$1",
  "DELETE FROM titan_cause_chain WHERE workspace_id=$1",
  "DELETE FROM titan_dead_letter_job WHERE workspace_id=$1",
  "DELETE FROM titan_merge_plan WHERE workspace_id=$1",
  "DELETE FROM titan_scoped_content WHERE workspace_id=$1",
  "DELETE FROM titan_executor_request WHERE workspace_id=$1",
  "DELETE FROM titan_executor_job WHERE workspace_id=$1",
  "DELETE FROM titan_executor WHERE workspace_id=$1",
  "DELETE FROM titan_import_entry WHERE workspace_id=$1",
  "DELETE FROM titan_component_request WHERE workspace_id=$1",
  "DELETE FROM titan_component_circuit WHERE workspace_id=$1",
  "DELETE FROM titan_component_job WHERE workspace_id=$1",
  "DELETE FROM titan_script_execution_request WHERE workspace_id=$1",
  "DELETE FROM titan_script_execution WHERE workspace_id=$1",
  "DELETE FROM titan_upgrade_request WHERE workspace_id=$1",
  "DELETE FROM titan_upgrade_state WHERE workspace_id=$1",
  "DELETE FROM titan_federation_request WHERE workspace_id=$1",
  "DELETE FROM titan_federation_graph WHERE workspace_id=$1",
  "DELETE FROM titan_federation_node WHERE workspace_id=$1",
  "DELETE FROM titan_extension_request WHERE workspace_id=$1",
  "DELETE FROM titan_extension_event WHERE workspace_id=$1",
  "DELETE FROM titan_extension WHERE workspace_id=$1",
  "DELETE FROM titan_demand_request WHERE workspace_id=$1",
  "DELETE FROM titan_demand WHERE workspace_id=$1",
  "DELETE FROM titan_artifact_transfer_request WHERE workspace_id=$1",
  "DELETE FROM titan_artifact_upload WHERE workspace_id=$1",
  "DELETE FROM titan_automation_request WHERE workspace_id=$1",
  "DELETE FROM titan_automation_run WHERE workspace_id=$1",
  "DELETE FROM titan_automation_occurrence WHERE workspace_id=$1",
  "DELETE FROM titan_automation_signal WHERE workspace_id=$1",
  "DELETE FROM titan_automation_schedule WHERE workspace_id=$1",
  "DELETE FROM titan_automation WHERE workspace_id=$1",
  "DELETE FROM titan_steering_request WHERE workspace_id=$1",
  "DELETE FROM titan_steering WHERE workspace_id=$1",
  "DELETE FROM titan_calibration_request WHERE workspace_id=$1",
  "DELETE FROM titan_calibration WHERE workspace_id=$1",
  "DELETE FROM titan_ingestion_request WHERE workspace_id=$1",
  "DELETE FROM titan_ingestion WHERE workspace_id=$1",
  "DELETE FROM titan_space_request WHERE workspace_id=$1",
  "DELETE FROM titan_board WHERE workspace_id=$1",
  "DELETE FROM titan_channel_message WHERE workspace_id=$1",
  "DELETE FROM titan_channel WHERE workspace_id=$1",
  "DELETE FROM titan_incident WHERE workspace_id=$1",
  "DELETE FROM titan_release WHERE workspace_id=$1",
  "DELETE FROM titan_backlog WHERE workspace_id=$1",
  "DELETE FROM titan_spec_request WHERE workspace_id=$1",
  "DELETE FROM titan_spec WHERE workspace_id=$1",
  "DELETE FROM titan_campaign_request WHERE workspace_id=$1",
  "DELETE FROM titan_campaign WHERE workspace_id=$1",
  "DELETE FROM titan_artifact_root_request WHERE workspace_id=$1",
  "DELETE FROM titan_artifact_revision WHERE workspace_id=$1",
  "DELETE FROM titan_artifact WHERE workspace_id=$1",
  "DELETE FROM titan_artifact_root WHERE workspace_id=$1",
  "DELETE FROM titan_project_context_revision WHERE workspace_id=$1",
  "DELETE FROM titan_project_context WHERE workspace_id=$1",
  "DELETE FROM titan_project_request WHERE workspace_id=$1",
  "DELETE FROM titan_project_member WHERE workspace_id=$1",
  "DELETE FROM titan_project_revision WHERE workspace_id=$1",
  "DELETE FROM titan_project WHERE workspace_id=$1",
  "DELETE FROM titan_subject_binding WHERE workspace_id=$1",
  "DELETE FROM titan_person_revision WHERE workspace_id=$1",
  "DELETE FROM titan_request_window WHERE workspace_id=$1",
  "DELETE FROM titan_access_bootstrap WHERE workspace_id=$1",
  "DELETE FROM titan_access_revision WHERE workspace_id=$1",
  "DELETE FROM titan_person_request WHERE workspace_id=$1",
  "DELETE FROM titan_settings_revision WHERE workspace_id=$1",
  "DELETE FROM titan_run_request WHERE workspace_id=$1",
  "DELETE FROM titan_run WHERE workspace_id=$1",
  "DELETE FROM titan_request WHERE workspace_id=$1",
  "DELETE FROM titan_event WHERE workspace_id=$1",
  "DELETE FROM titan_catalog_revision WHERE workspace_id=$1",
  "DELETE FROM titan_catalog WHERE workspace_id=$1",
  "DELETE FROM titan_telemetry WHERE workspace_id=$1",
  "DELETE FROM titan_membership WHERE workspace_id=$1",
  "DELETE FROM titan_workspace WHERE id=$1",
] as const;

export async function removeFixtureWorkspace(workspaceId: string): Promise<void> {
  const database = new SQL(FixtureDatabase.url, { max: 1, connectionTimeout: 5 });
  try {
    await database.begin(async (transaction) => {
      await transaction.unsafe("SET LOCAL lock_timeout='5s'; SET LOCAL statement_timeout='5s'");
      for (const statement of workspaceDeletes) await transaction.unsafe(statement, [workspaceId]);
    });
  } finally {
    await database.close();
  }
}

export async function closeFixtureResources(
  work: readonly (() => Promise<unknown>)[],
): Promise<void> {
  const failures: unknown[] = [];
  for (const step of work) await closeResource(step, failures);
  if (failures.length) throw new AggregateError(failures, "Fixture cleanup failed.");
}

export async function fixtureWorkspaceExists(workspaceId: string): Promise<boolean> {
  const database = new SQL(FixtureDatabase.url, { max: 1, connectionTimeout: 5 });
  try {
    const rows = await database.unsafe(
      "SELECT count(*)::integer AS count FROM titan_workspace WHERE id=$1",
      [workspaceId],
    );
    return rows[0]?.count !== 0;
  } finally {
    await database.close();
  }
}

export async function stopFixtureProcess(
  child: ReturnType<typeof Bun.spawn> | undefined,
): Promise<void> {
  child?.kill("SIGTERM");
  await child?.exited;
}

async function closeResource(work: () => Promise<unknown>, failures: unknown[]): Promise<void> {
  try {
    await work();
  } catch (error) {
    failures.push(error);
  }
}
