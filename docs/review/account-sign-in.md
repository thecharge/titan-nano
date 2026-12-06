# Account sign-in

Titan can run locally without a login. You can also require signed account tokens on that installation. A token is a short-lived account record signed by your sign-in server. Titan checks its signature, server, audience, account ID, issue time, and end time. The saved member record determines access. Token role and group fields grant no access.

## Set up accounts

1. Open **People and access** as the local owner.
2. Link your owner record to the sign-in server URL and its account ID.
3. Open **Sign-in settings** and select **Signed account tokens**.
4. Enter the server URL, audience, public signing keys, and maximum token age.
5. Enter a current owner token and save.

The account ID is the token's `sub` field. The server URL is its `iss` field. The audience identifies the intended client or service in the token's `aud` field. Use the exact issuer and audience values set by your sign-in server. Titan accepts public RS256 and ES256 signing keys. Each key needs a unique `kid`. Set `use` to `sig` and `key_ops` to `["verify"]`. Private keys, shared-secret keys, duplicate key IDs, and remote key URLs are refused.

Titan checks the owner token against the proposed rules before it saves them. The token's account must map to an active owner in this workspace. Titan does not save that proof token in the rule history. If the token belongs to your current account, the dashboard signs you in after saving. If it belongs to another owner, that person must sign in.

![Sign-in settings](./images/dashboard-access-1440.png)

## Connect a client

Use the SDK token setting. Get the token from your sign-in server through its normal account process. Do not put a real token in source code, a catalog item, a URL, or a guide.

```typescript
const titan = new TitanClient({ origin: serverUrl, token: accountToken });
const me = await titan.call("people.me", {});
console.log(me.result.name, me.result.role);
```

HTTP and MCP clients send the same account token in the `Authorization: Bearer` header. The browser sign-in page is `/login`. Its account cookie uses `HttpOnly` and `SameSite=Strict`. The cookie ends when the token or its allowed age ends. Signing out clears it. Titan checks current account links and membership on each call. Open event streams check access again while waiting and before reading their next page. If Titan cannot read the sign-in rules, it refuses protected requests, including About. It does not fall back to the local owner. Expired tokens, removed links, revoked membership, and changed signing keys stop further access.

Each protected database action checks the sign-in version used for that request. It also checks the current account link and member. A changed sign-in version or removed link refuses a waiting action. Send a fresh request after reading the current settings. An active database action keeps its checked access until its transaction ends. Sign-in and membership changes wait for those active actions before taking effect. Database rule reads have a five-second limit. A failed or timed-out read grants no access.

```mermaid
flowchart LR
  Client --> Signature[Check token signature and times]
  Signature --> Account[Find the linked account]
  Account --> Member[Check current membership]
  Member --> Operation[Check the requested action]
```

## Transfer owner access

Create the next owner and link that person's account. Save sign-in rules again with a current token for that owner. Then change the previous owner's role or remove that owner's access. Titan refuses to remove the last proved owner account. Adding an unproved owner record alone does not permit that transfer.

Local mode keeps the installation owner available. Titan refuses to remove that owner while local mode is active. Returning to local mode requires that same installation owner to remain active with the owner role. Restarting account mode retains the saved installation identity and the transferred account access. Changing the configured installation identity does not take over a workspace.

![Narrow sign-in settings](./images/dashboard-access-390.png)

## Current limits

These checks use real local HTTP, MCP, SDK, browser, and PostgreSQL calls with generated test accounts. They do not establish hosted deployment or native harness sign-in qualification. Hosted startup remains blocked until its identity and encrypted-ingress checks pass. Provider login redirects and automatic public-key refresh are not included in this account-token flow. All Titan v2 release requirements remain in the existing delivery change.

## Test results

Producer: `account-sign-in`.

Desktop and narrow dashboard journeys enabled signed account tokens, checked the private cookie, signed out and in, and restored local mode. Both journeys refused an invalid token and checked page errors, token disclosure, and horizontal overflow. Hosted startup, identity-provider login redirects, and native client sign-in remain separate qualification work.

Runtime: Bun 1.4.5.

Input SHA-256: `d01b7de05b21f05581d7e1c621bcccf3fd350b874319d8de922a31f30c361545`.

This output remains staged. The complete documentation gate has not passed.
