# @xpert-ai/xpert-sdk

## 0.39.1

### Patch Changes

- 4a56189: Expose manual project types, installed application teams and single-attempt project creation through the AI projects client.

## 0.39.0

### Minor Changes

- 3e670cd: Expose an optional group key and display title on conversation resource cards. Cards without a group remain independent.
- d0faa6e: Preview assistant assignments and pipeline settings for new or existing projects. Create a project with its initial pipeline, apply a confirmed setup to an existing project, or read a saved configuration.

  The projects client now requires the Xpert `/api/ai/projects` routes. It sends setup creation and confirmation requests once, even when the client enables retries.

- 6bd0371: Allow a successful message Widget action to request a refresh of the originating Widget without invalidating thread history.

## 0.38.0

### Minor Changes

- d7dcb9d: Expose background task attempts in thread activity and read their authorized, read-only transcripts from the source thread. Task summaries include the executing agent's avatar when configured.

  `watchActivity` requests indexed updates on compatible servers and continues to yield complete snapshots, including after reconnecting to an older server.

## 0.37.0

### Minor Changes

- 03c816b: Expose optional task labels, delegated parent IDs and main conversation anchors on agent run summaries.

## 0.36.0

### Minor Changes

- 03ed142: Expose the optional `agentRuns` index on thread activity snapshots. Clients can follow delegated runs on the existing subscription and use transcript revisions to request only new content. Include the optional continuation execution ID for asynchronous worker replies.

## 0.35.0

### Minor Changes

- bd3388f: Add `client.runs.listAgentRuns` and `client.runs.getTranscript` to list delegated sub-agent and external assistant runs in a thread and read their transcripts incrementally. Export the run and transcript types and expose `Client.supportsAgentTranscript` for feature detection.
- ba13971: Include optional scoped CSS in the conversation resource card type.

## 0.34.0

### Minor Changes

- 73ffc5b: Expose the resource card action request, receipt and declaration types. Add Client.resourceCards.execute with the authenticated client transport, abort support and no automatic request retries.

## 0.33.0

### Minor Changes

- 4bbde7d: Expose the optional `ThreadRunControl.recovery` hint and support the `force` action in `client.runs.cancel` for a stopping run when the server offers recovery. The default cancel action remains `interrupt`.

## 0.32.0

### Minor Changes

- 4491f12: Expose optional server-granted actions on the Assistant runtime capabilities response.

## 0.31.0

### Minor Changes

- 3740529: Add `conversations.getToolDetail` with scoped, abortable requests and validated, bounded pagination for immutable participant-visible tool input, output and error snapshots.

## 0.30.0

### Minor Changes

- afc85a9: Resolve standalone Assistant workspace files through ContentClient.resolveFile without a Project ID. Keep Project routing and reject explicitly empty scope identifiers.

## 0.29.0

### Minor Changes

- 2b998a4: Add typed personal conversation pin/archive listing, state reads and idempotent updates, including project filters and cancellation.

## 0.28.0

### Minor Changes

- 8b5e1a0: Support submitting server-owned message Widget actions in the current thread.

## 0.27.0

### Minor Changes

- 2ffaea7: Add `ContentClient.resolveFile` to resolve Project files through their authorized resource owner or registered file editor using the shared authenticated transport and cancellation signal. Extend editor navigation metadata with file paths, editor keys, content titles and catalog IDs.

  Requires a matching Xpert server that exposes the scoped `content-files/open` endpoint.

## 0.26.0

### Minor Changes

- Move browser draft persistence to the opt-in `@xpert-ai/xpert-sdk/workbench/browser` entry. Import `createLocalDraftBridge`, `createLocalDraftStore`, and `LocalDraftStorageError` from this entry instead of the package root. Protocol types, commands, and `ViewHostsClient.getLocalDraftBinding` remain available from the root.

  Trusted hosts must now supply storage budgets and the bridge's cached-write policy and resource-binding limit. Existing drafts remain recoverable when budgets are reduced; server authorization still owns resource access.

## 0.25.0

### Minor Changes

- 1e25196: Add explicit delegated-results execution and bounded controls to resource analysis policies, with separate receiving-owner consent. Existing callers retain viewer-permissions or view-only access.
- 1e25196: Add authenticated ViewHosts local-draft bindings and a trusted-host IndexedDB bridge. Draft recovery checks current resource access; opaque plugin frames cannot choose storage namespaces. Writes use optimistic revisions, enforce byte/count quotas, and preserve existing drafts on failures.

## 0.24.0

### Minor Changes

- 1645e1e: Preserve optional provider-declared resource icons in group history and navigation events, with graceful fallback for legacy or malformed decorative metadata.

### Patch Changes

- d4c63b5: Document and type the current-group message navigation target and its public message anchor.

## 0.23.0

### Minor Changes

- e838e53: Expose discriminated conversation resource targets and the generic Workbench resource-open command. Support Project content entries alongside accepted group references while retaining compatibility with historical reference messages.

  Normalize legacy group resource links at HTTP history, send-response and SSE boundaries. Public message and event types expose one canonical resource locator; malformed or conflicting identities are rejected before reaching consumers.

- 6499986: Expose optional server-filtered group display snapshots alongside text. Keep presentation payloads opaque to the transport, preserve them in history and stream snapshots, and document inert rendering and authorization boundaries.
- 530b4d5: Expose explicit group reply stages for partial and final answers. Validate stages in group events while retaining compatibility with legacy replies without a stage.

## 0.22.0

### Minor Changes

- c04055b: Export transport-independent ArtifactPresentation and ArtifactPresentationQuery types. Preserve the group-specific names as compatibility aliases and reuse the common presentation protocol in group responses.
- c04055b: Expose validated group resource-open events and host-authored resource links. Add optional paired request identity and timestamp to live Workbench navigation.

  Surface group SSE errors so clients can reconnect after an observer failure.

- c04055b: Expose typed group Artifact offers, acceptance, fixed-version viewing, read-only querying and removal through the existing authenticated group transport.
- c04055b: Expose generic resource analysis policy and explicit group-owner acceptance of conversational data analysis.

## 0.21.0

### Minor Changes

- 1e72dda: Export `ASSISTANT_COMPOSER_INSERT_COMMAND` and `AssistantComposerInsertPayload` from the SDK package root for View tasks that append prompts, workspace file references, and available skills to the current composer draft. Handling remains in the host; the command does not send a message or change the active thread.

  The composer insertion contract is beta and may change incompatibly during beta.

## 0.20.3

### Patch Changes

- 0ebb6d1: Allow group project creation to carry an explicit project type, discover independent or reusable group projects, and explicitly confirm cross-group reuse while preserving the existing creation identity and group credential scope.

## 0.20.2

### Patch Changes

- 715b48b: Preserve HTTP status codes from thread activity SSE error events so consumers can distinguish authorization failures from retryable errors, and cancel the underlying stream when a subscription exits.

## 0.20.1

### Patch Changes

- 1683a35: Support bounded resource metadata lookup for exact selected references through the existing resource catalog API.
- 8d97071: Expose optional conversation metadata on thread details and validated message counts on thread activity snapshots. These additive fields support shared history context and skipping unchanged completed-run message reads while preserving compatibility with older servers.

## 0.20.0

### Minor Changes

- eff99f2: Add typed conversation share preview, create, list, revoke, and read methods. Sharing uses independent snapshots with organization or explicit public audiences.

  Add interactive-user management methods for searching personal shares, reading owned snapshots, and revoking individual or all shares through a server-reviewed cutoff.

  Expose owner-only persisted share URLs for reopening and copying without replacement. Personal management supports listing, previewing and revoking existing links.

## 0.19.0

### Minor Changes

- 910ac42: Support explicit editor selection and provider-native selection IDs when resolving catalog resources. Keep content navigation behind the authenticated SDK transport.

## 0.18.0

### Minor Changes

- 74eb98e: Add authenticated View image preview reads with thumbnail and original variants. Preserve request hooks, runtime scope, cancellation, group routing and binary response validation without creating a file grant session.
- 2d9bed1: Add validated public thread control views, abortable reads and monotonic revision merging for recovery UI.

### Patch Changes

- 2d9bed1: Expose the optional event cursor on messages-tuple and custom stream events, matching the runtime shape and allowing packed consumers to read cursors across every stream mode.
- 2d9bed1: Ship the JSON Schema type dependency and preserve the subgraph stream types referenced by public declarations, so a clean package consumer can type-check without skipLibCheck or workspace-only dependencies.

## 0.17.0

### Minor Changes

- 39fd3e8: Add `client.runs.getStatus(threadId, runId)` for compact lifecycle and business-outcome polling. Keep `client.runs.get()` unchanged for callers that need the full run response. The new method requires a server exposing the run-status endpoint.
- 6c96008: Add `Client.content` with typed editor resolution, document review, revision preview, and review mutations scoped to an Assistant and Project. Requests reuse the SDK transport, authentication hooks, and cancellation signals, including in group clients.

  Expose content document, revision, proposal, and comment types, and add the optional `required` flag to Remote View client command declarations so hosts can check compatibility before mounting a view.

## 0.16.0

### Minor Changes

- 132cd0d: Add typed recovery controls for chat clients:
  - Expose `threads.getCapabilities()` and `ThreadCapabilities` so clients can check retry availability without starting or replaying a run.
  - Add the opt-in `displaySnapshot` option to `runs.joinStream()` to restore display state when the retained event prefix has been trimmed.
  - Export `ReadRequestOptions` and accept abort signals for thread, run, conversation, and message-history reads.
  - Export `HTTPError` with `retryAfterMs` derived from the server's `Retry-After` header so clients can respect recovery retry timing.

  Existing calls remain compatible, and display snapshot recovery stays disabled unless explicitly requested.

## 0.15.0

### Minor Changes

- 4453d2c: Add typed latest-sealed-reply thread copies with stable request IDs, preserving the historical-input edit contract and existing copy transport.

### Patch Changes

- f9d178c: Preserve the original authenticated native Workbench transport in group clients so conversation file requests use `/api/ai/conversations/:id/workspace/*`. Keep View requests on their group-scoped routes.

## 0.14.0

### Minor Changes

- 63edbbf: Expose pinned plugin skill command metadata through AssistantsClient.getResourceCommands, with typed command presentation, subcommands and explicit skill references.

## 0.13.2

### Patch Changes

- 62876e6: Add assistant_template runtime catalog components with optional title and description. Package selection continues to use bindingId and version. Release this SDK before updating ChatKit to display template sub-agents.

## 0.13.1

### Patch Changes

- 14e8608: Add the optional browse or selection purpose to Assistant resource catalog queries. Selection lookup supports restoring existing conversation resources that are hidden from plugin discovery, while omitted purpose preserves default browsing behavior.

## 0.13.0

### Minor Changes

- ae30677: Add optional limit and offset parameters to group invitation candidate queries. Preserve existing array responses, scoped authentication, and abort signals so clients can load subsequent pages without changing existing calls.

## 0.12.0

### Minor Changes

- 53c9e00: Add authorized MCP App history reads and explicit interaction resumption without replaying the opening tool. Expose typed session expiry errors while preserving access denials and unrelated transport failures.

## 0.11.0

### Minor Changes

- abf243d: Add group Project creation and selection with explicit Assistant participants, using the existing group authentication scope and retry-safe project identity.

  Expose per-delivery and per-execution error messages so clients can display persisted Assistant failures in group conversations and execution records.

## 0.10.0

### Minor Changes

- ced0cd4: Add ProjectsClient.create for interactive ChatKit project creation with typed Assistant bindings and cancellation.

## 0.9.2

### Patch Changes

- 86e25fa: Describe optional server-resolved read/write capabilities on workspace file documents. Older servers may omit this field; consumers must treat missing write authority as read-only.

## 0.9.1

### Patch Changes

- fd4f79c: Remove `GroupsClient.createSession`, which targeted the removed group-specific session endpoint. Hosts must use `POST /api/ai/v1/chatkit/sessions` with `{ scope: { kind: 'conversation', conversationId } }` and supply the returned ChatKit credential through the existing authentication hooks. Group requests and SSE use the same credential transport as other ChatKit APIs.

## 0.9.0

### Minor Changes

- a17b53d: Expose Client.groups for shared conversation membership, authored messages, delivery controls, scoped sessions, public SSE replay and claimed human interactions. All requests use the Client transport and authentication hooks.

### Patch Changes

- 4836f39: Use `/ai/conversations/:id/workspace/*` for conversation-scoped Workbench file operations so directory listings do not collide with parsed attachment APIs. Keep Assistant-scoped file routes unchanged. Requires the matching Xpert server update that exposes the conversation workspace routes.

## 0.8.2

### Patch Changes

- 9979f60: Read View file grants through the authenticated runtime content endpoint instead of relying on third-party cookies. Validate the grant URL before attaching credentials, preserve cancellation and binary content, and reject redirects and malformed paths.

## 0.8.1

### Patch Changes

- c32f4a9: Expose resource-card image galleries, file lists, summary fields, and stable provider file references. Support `workbench.file` targets with optional preview files, keeping the SDK wire types aligned with ChatKit.

## 0.8.0

### Minor Changes

- c2d4de5: Add `Client.viewHosts.readFileAccess` to read granted workspace file bytes through the trusted host's SDK transport. The method preserves session cookies, request hooks and cancellation, restricts requests to the configured workspace content service, and rejects redirects. Hosts can provide temporary previews to opaque-origin remote views without exposing credentials or relaxing iframe isolation.
- 641d5d0: Pause requests no longer accept or upload display snapshots. Return the durable run-control acknowledgement immediately by default; optional status polling remains available. Existing saved pauses resume through their server checkpoint and pause ID.

## 0.7.0

### Minor Changes

- 3d18a36: Add typed, abortable thread activity subscriptions for discovering asynchronous
  runs and task resource-card updates. Keep thread subscriptions independent of
  individual run cursors and disable the ordinary request timeout for SSE.

## 0.6.0

### Minor Changes

- 420b035: Add authenticated, cancellable Workbench downloads for immutable conversation artifacts, enabling native HTML previews and saved file-change reviews without Desktop host commands.

## 0.5.0

### Minor Changes

- b8c1ac6: Expose ConversationResourceCard, ResourceCardOpenTarget and TMessageContentResourceCard in the public message contract. Resource receipts retain typed Workbench targets through streamed and persisted messages; the server owns reply/execution identities.

## 0.4.4

### Patch Changes

- 6eddc8f: Route MCP App resource, RPC, approval and teardown requests through `/api/ai/mcp-apps` so ChatKit credentials use the Assistant API authentication boundary. Requires the matching backend AI MCP Apps controller; requests do not fall back to management routes.
- 00d790d: Add the `workbench.view.open` live event contract: `WORKBENCH_VIEW_OPEN_EVENT`, `WorkbenchViewOpenEvent`, `WorkbenchExtensionViewOpenRequest` and `parseWorkbenchViewOpenEvent` so Agents can request opening a Workbench extension view scoped to a project. Views declare `workbench.openMode: 'auto' | 'on-demand'`; the legacy `fixed` option is deprecated in favor of the manifest's `visible` field. Opening a view does not grant access; permissions still apply.

## 0.4.3

### Patch Changes

- 63b357f: Route thread sandbox service operations through the Assistant API at `/api/ai/sandbox`, preserving authentication hooks, headers, and cancellation. Keep conversation management and preview proxy URLs on `/api/sandbox`. Requires the matching backend AI sandbox endpoints; runtime errors never fall back to platform routes.

## 0.4.2

### Patch Changes

- 7160ae7: Add message file-change statistics and file delivery metadata to conversation APIs, including cancellation support for statistics requests. Define the required message and task-summary types within the SDK so consumers do not need `@xpert-ai/chatkit-types`.

## 0.4.1

### Patch Changes

- 12a9433: Allow conversations.search to receive an AbortSignal so inline conversation mention pickers can cancel obsolete title searches.

## 0.4.0

### Minor Changes

- 27628de: Add client.conversations.branch() to create an independent conversation through a selected assistant message using a stable requestId for retries. Expose typed branch requests, source metadata, message ancestry, and branching availability without changing threads.copy().

  Requires the corresponding Xpert backend branch API and migration. The server validates the message boundary and saved execution state; creating a branch does not start a model run.

### Patch Changes

- c91030f: Expose the optional isRoot marker on chat execution summaries so clients can identify root timing in live and branched conversation history.

## 0.3.0

### Minor Changes

- a9e9827: Expose optional typed Agent execution summaries on conversation messages, including digital expert identity, avatars, invocation kind, and execution status. Messages without execution summaries remain compatible.
- c15143c: Add typed Assistant resource catalogs, validation, workspace connection requirements, revisioned conversation selections, and first-message runtime resources. Resource metadata includes localized descriptions, avatars, and related middleware Views.

  Expose workspace connection scope and management metadata, credential-only Connector classification, and the opt-in `includeWorkspace` query. Route `connectors.runtimeOptions` through the Assistant AI API and add `connectors.runtimeStatus` for read-only readiness. Both the main AI URL and a directly configured Connector URL are supported.

  Deployment requirement: update Xpert with the Assistant Connector routes before adopting this SDK. The runtime APIs do not fall back to administrator routes on errors. Administrator connection APIs retain their existing routes; starting OAuth includes browser credentials for callback binding. The legacy MCP OAuth response type remains available for compatibility, while new servers use shared workspace connections.

## 0.2.1

### Patch Changes

- 04b9553: Add thread pause, resume, display-pause release, conversation branch listing, and optional copy-before-message options so clients can freeze a run, continue it later, and edit a human message onto a new branch.

## 0.2.0

### Minor Changes

- 615bb9f: Expose Project application/type classification, server-side filters, the type catalog, and governed application entry resolution through ProjectsClient. Requires matching host Project type endpoints. ChatKit carries a temporary 0.1.1 patch until this SDK release is published.

## 0.1.1

### Patch Changes

- 34782f2: Add an optional `status` field to `ThreadContextUsage` so clients can distinguish current measurements, stale measurements retained after a failed run, and unavailable usage. Keep compatibility with servers that do not return the field and clarify that `run_id` and `updated_at` identify the measured usage.

## 0.1.0

### Minor Changes

- 554b8bf: Add Project and conversation runtime scope to View manifests, actions, uploads, file sessions, and host events so Agent and Project entry points can share one authoritative Project data scope.

### Patch Changes

- 554b8bf: Add Xpert-scoped project discovery, scope-aware Connector bindings, runtime options, personal account and consent clients, Project-aware runtime capabilities, and typed conversation Connector selections. Also add project/Xpert/conversation workspace-file lookup and preserve plain-text SSE error payloads so clients can surface the original server message.

## 0.0.17

### Patch Changes

- 1656ba9: Add Assistant runtime model catalog and preference APIs, provider avatars, model-aware chat input types, and historical message model metadata.

## 0.0.16

### Patch Changes

- 4504d63: Add typed MCP publication management and MCP App runtime clients aligned with the host tenant and organization scoped contracts.

## 0.0.15

### Patch Changes

- 472c3df: Add typed Xpert extension view-host APIs, remote component entry loading, JSON and file actions, workspace file access grants, and SDK root exports for Remote View contracts.
- 2f73204: Allow thread creation to bind an assistant atomically.

## 0.0.14

### Patch Changes

- cd119d1: Export conversation task summary types from the package root.

## 0.0.13

### Patch Changes

- e29e935: Add conversation task summary snapshot and section pagination APIs.

## 0.0.12

### Patch Changes

- 9e409e0: Add conversation goal management methods and align the ESM package entry with the built output.
- 8267934: goal client

## 0.0.11

### Patch Changes

- 68ebf20: Add sandbox managed services APIs for thread-scoped runtime service listing and stopping.

## 0.0.10

### Patch Changes

- b39d399: Add sub-agent runtime capability response and selection types.

## 0.0.9

### Patch Changes

- de6f4b2: meta of skill & middleware

## 0.0.8

### Patch Changes

- fd15018: chat follow up types

## 0.0.7

### Patch Changes

- Add the `follow_up` chat run input type.

## 0.0.6

### Patch Changes

- ece7bf9: Add assistant runtime capabilities API and request payload types.

## 0.0.5

### Patch Changes

- c1efa65: new chatRequest type

## 0.0.4

### Patch Changes

- ab00402: update for xpert 3.9.0
- 85c15db: new chatRequest type

## 1.0.0

### Major Changes

- context usage api

## 0.0.2

### Major Changes

- f36f0b2: Add conversations client.
