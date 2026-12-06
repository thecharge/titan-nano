import { AdapterDeliveryMode, AdapterProvider } from "./adapters.ts";
import { Component } from "./components.ts";

export const AdapterKitSettings = {
  loopbackHosts: ["127.0.0.1", "localhost", "[::1]", "::1"] as readonly string[],
  httpProtocol: "http:",
  httpsProtocol: "https:",
  hmacAlgorithm: "sha256",
  hex: "hex",
  blueprintAction: "adapters.blueprint",
  blueprintPrefix: "blueprint-",
  githubVersion: "2025-11",
  gitlabVersion: "17.8-self-managed",
  jiraVersion: "cloud-v3",
  slackVersion: "2025-10",
  githubWriteScope: "pull_requests:write",
  githubReadScope: "issues:read",
  gitlabWriteScope: "merge_requests:write",
  gitlabReadScope: "issues:read",
  jiraWriteScope: "issues:transition",
  jiraReadScope: "issues:read",
  slackWriteScope: "chat:write",
  slackReadScope: "threads:read",
  githubReviewAction: "review_comment",
  gitlabMrAction: "mr_note",
  jiraTransitionAction: "transition_issue",
  slackReplyAction: "thread_reply",
  githubThreadPrefix: "github/pr/",
  gitlabThreadPrefix: "gitlab/mr/",
  jiraThreadPrefix: "jira/issue/",
  slackThreadPrefix: "slack/thread/",
  extensionApiVersion: 1,
  extensionInitialVersion: "1.0.0",
  extensionUpgradeVersion: "1.1.0",
  extensionDefaultCapability: "workspace.read",
  extensionDefaultOperation: "provider.sync",
  extensionIsolatedPrefix: "adapter_",
  requestPrefix: "kit-",
  slash: "/",
  colon: ":",
  comma: ", ",
  empty: "",
  defaultTimeoutMs: 5000,
  defaultConcurrency: 4,
} as const;

export const AdapterBlueprints = [
  {
    provider: AdapterProvider.github,
    title: "GitHub App Component",
    instructions:
      "Adaptable GitHub App API component for reading issues, verifying webhooks, and posting review comments without GitHub Actions.",
    defaultEndpoint: "http://127.0.0.1:9101",
    declaredVersion: AdapterKitSettings.githubVersion,
    deliveryMode: AdapterDeliveryMode.webhook,
    connectionType: Component.api,
    scopes: [AdapterKitSettings.githubReadScope, AdapterKitSettings.githubWriteScope],
    routes: [
      {
        key: "issues_read",
        target: "/repos/issues",
        description: "Read repository issues and pull request metadata.",
      },
      {
        key: "review_comment",
        target: "/repos/pulls/reviews",
        description: "Post authorized review comments with candidate evidence.",
      },
    ],
  },
  {
    provider: AdapterProvider.gitlab,
    title: "GitLab Component",
    instructions:
      "Adaptable hosted or self-managed GitLab API component for issues, merge requests, and token-rotated write-back.",
    defaultEndpoint: "http://127.0.0.1:9102",
    declaredVersion: AdapterKitSettings.gitlabVersion,
    deliveryMode: AdapterDeliveryMode.webhook,
    connectionType: Component.api,
    scopes: [AdapterKitSettings.gitlabReadScope, AdapterKitSettings.gitlabWriteScope],
    routes: [
      {
        key: "mr_read",
        target: "/api/v4/merge_requests",
        description: "Read issues and merge requests for a declared GitLab instance.",
      },
      {
        key: "mr_note",
        target: "/api/v4/merge_requests/notes",
        description: "Write authorized review notes to a merge request.",
      },
    ],
  },
  {
    provider: AdapterProvider.jira,
    title: "Jira Cloud Component",
    instructions:
      "Adaptable Jira Cloud OAuth component for issue links, comments, priorities, and guarded workflow transitions.",
    defaultEndpoint: "http://127.0.0.1:9103",
    declaredVersion: AdapterKitSettings.jiraVersion,
    deliveryMode: AdapterDeliveryMode.webhook,
    connectionType: Component.api,
    scopes: [AdapterKitSettings.jiraReadScope, AdapterKitSettings.jiraWriteScope],
    routes: [
      {
        key: "issue_read",
        target: "/rest/api/3/issue",
        description: "Read issue links, priority, and status transitions.",
      },
      {
        key: "transition_issue",
        target: "/rest/api/3/issue/transitions",
        description: "Transition a Jira issue or post an authorized comment.",
      },
    ],
  },
  {
    provider: AdapterProvider.slack,
    title: "Slack Component",
    instructions:
      "Adaptable Slack component supporting local Socket Mode and hosted HTTP callbacks for linked threads and scoped replies.",
    defaultEndpoint: "http://127.0.0.1:9104",
    declaredVersion: AdapterKitSettings.slackVersion,
    deliveryMode: AdapterDeliveryMode.socketMode,
    connectionType: Component.api,
    scopes: [AdapterKitSettings.slackReadScope, AdapterKitSettings.slackWriteScope],
    routes: [
      {
        key: "thread_read",
        target: "/api/conversations.replies",
        description: "Read linked Slack thread messages with mapped actors.",
      },
      {
        key: "thread_reply",
        target: "/api/chat.postMessage",
        description: "Post scoped thread replies respecting Slack rate limits.",
      },
    ],
  },
] as const;
