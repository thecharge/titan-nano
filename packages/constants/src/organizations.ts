export const OrgAccountKind = {
  personal: "personal",
  company: "company",
} as const;
export const OrgAccountKinds = [OrgAccountKind.personal, OrgAccountKind.company] as const;

export const OrgMemberRole = {
  owner: "owner",
  admin: "admin",
  member: "member",
  delegate: "delegate",
} as const;
export const OrgMemberRoles = [
  OrgMemberRole.owner,
  OrgMemberRole.admin,
  OrgMemberRole.member,
  OrgMemberRole.delegate,
] as const;

export const OrgMemberAction = {
  invite: "invite",
  enroll: "enroll",
  delegate: "delegate",
  switchWorkspace: "switch_workspace",
  remove: "remove",
  transferOwner: "transfer_owner",
} as const;
export const OrgMemberActions = [
  OrgMemberAction.invite,
  OrgMemberAction.enroll,
  OrgMemberAction.delegate,
  OrgMemberAction.switchWorkspace,
  OrgMemberAction.remove,
  OrgMemberAction.transferOwner,
] as const;

export const OrgBillingMode = {
  free: "free",
  manual: "manual",
} as const;
export const OrgBillingModes = [OrgBillingMode.free, OrgBillingMode.manual] as const;

export const OrgLifecycleAction = {
  archive: "archive",
  exportCopy: "export",
  placeHold: "place_hold",
  releaseHold: "release_hold",
  purgeItem: "purge_item",
  restorePoint: "restore_point",
} as const;
export const OrgLifecycleActions = [
  OrgLifecycleAction.archive,
  OrgLifecycleAction.exportCopy,
  OrgLifecycleAction.placeHold,
  OrgLifecycleAction.releaseHold,
  OrgLifecycleAction.purgeItem,
  OrgLifecycleAction.restorePoint,
] as const;

export const OrgOperations = {
  catalogSave: "orgs.catalog_save",
  onboard: "orgs.onboard",
  memberAction: "orgs.member_action",
  billingApply: "orgs.billing_apply",
  lifecycle: "orgs.lifecycle",
  read: "orgs.read",
  list: "orgs.list",
} as const;

export const OrgTools = {
  [OrgOperations.catalogSave]: "orgs_catalog_save",
  [OrgOperations.onboard]: "orgs_onboard",
  [OrgOperations.memberAction]: "orgs_member_action",
  [OrgOperations.billingApply]: "orgs_billing_apply",
  [OrgOperations.lifecycle]: "orgs_lifecycle",
  [OrgOperations.read]: "orgs_read",
  [OrgOperations.list]: "orgs_list",
} as const;

export const OrgLimits = {
  view: "orgs",
  href: "/dashboard?view=orgs",
  maxServices: 32,
  maxPlans: 32,
  maxMembers: 128,
  maxEvents: 128,
  maxItems: 128,
} as const;

export const OrgSql = {
  schema: `CREATE TABLE IF NOT EXISTS titan_org_catalog (
    workspace_id uuid PRIMARY KEY REFERENCES titan_workspace(id),
    revision integer NOT NULL CHECK(revision>0),
    record jsonb NOT NULL);
    CREATE TABLE IF NOT EXISTS titan_org_account (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id),
      id uuid NOT NULL,
      revision integer NOT NULL CHECK(revision>0),
      record jsonb NOT NULL,
      PRIMARY KEY(workspace_id, id));
    CREATE TABLE IF NOT EXISTS titan_org_request (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id),
      identity_id uuid NOT NULL,
      operation text NOT NULL,
      request_key text NOT NULL,
      digest text NOT NULL,
      response jsonb NOT NULL,
      PRIMARY KEY(workspace_id, identity_id, operation, request_key));`,
  catalogRead: `SELECT record FROM titan_org_catalog WHERE workspace_id=$1 FOR UPDATE`,
  catalogUpsert: `INSERT INTO titan_org_catalog(workspace_id,revision,record) VALUES ($1,$2,$3::jsonb)
    ON CONFLICT (workspace_id) DO UPDATE SET revision=EXCLUDED.revision,record=EXCLUDED.record`,
  orgRead: `SELECT record FROM titan_org_account WHERE workspace_id=$1 AND id=$2 FOR UPDATE`,
  orgList: `SELECT record FROM titan_org_account WHERE workspace_id=$1 ORDER BY id LIMIT $2`,
  orgUpsert: `INSERT INTO titan_org_account(workspace_id,id,revision,record) VALUES ($1,$2,$3,$4::jsonb)
    ON CONFLICT (workspace_id,id) DO UPDATE SET revision=EXCLUDED.revision,record=EXCLUDED.record`,
  replay: `SELECT digest,response FROM titan_org_request
    WHERE workspace_id=$1 AND identity_id=$2 AND operation=$3 AND request_key=$4`,
  saveRequest: `INSERT INTO titan_org_request(workspace_id,identity_id,operation,request_key,digest,response)
    VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
} as const;
