import type { ProjectSetupNewPreviewInput, ProjectSetupPreview, ProjectSetupCreateInput, ProjectSetupCreateResult, ProjectSetupPreviewInput, ProjectSetupApplyInput, ProjectSetupResult, ProjectPipelineSavedConfiguration } from "./project-setup.js";
import type { XpertViewLocalDraftBinding } from './view-extension.js';
import type { ConversationSidebarPatch, ConversationSidebarQuery, ConversationSidebarState } from './conversation-sidebar.js';
import type {
  ConversationShareCreate,
  ConversationShareCreated,
  ConversationShareInfo,
  ConversationSharePreview,
  ConversationShareListQuery,
  ConversationShareList,
  ConversationShareRevokeAll,
  SharedConversation,
} from './conversation-sharing.js';
import { isThreadControlView, type ThreadControlView } from './thread-control-view.js';
import { ContentClient } from './content.js';
import { isToolDetailPage, type ToolDetailPage, type ToolDetailReference } from './tool-details.js';
import type { ResourceCardActionRequest, ResourceCardActionResult } from './resource-card-action.js';
import { GroupsClient, type GroupTransport } from './groups.js';
import { activityIndexReader } from './activity-index.js';
import { activityStreamError, isThreadActivitySnapshot, type ThreadActivitySnapshot } from './thread-activity.js';
import { workspaceFileContentRoute } from './workspace-file-content.js';
import { readViewFilePreviewResponse, type XpertViewFilePreviewRequest, type XpertViewFilePreviewResult } from './view-file-preview.js';
import { WorkbenchClient, type WorkbenchTransport } from "./workbench.js";
import type { MessageFileChangeStats } from "./types.messages.js";
import {
  Assistant,
  AssistantGraph,
  AssistantSortBy,
  AssistantSelectField,
  AssistantVersion,
  CancelAction,
  Checkpoint,
  Config,
  Cron,
  CronSelectField,
  CronCreateForThreadResponse,
  CronCreateResponse,
  CronSortBy,
  DefaultValues,
  GraphSchema,
  Item,
  ListNamespaceResponse,
  Metadata,
  Run,
  RunSelectField,
  RunStatus,
  SearchItemsResponse,
  SortOrder,
  Subgraphs,
  Thread,
  ThreadContextUsage,
  ThreadSelectField,
  ThreadSortBy,
  ThreadState,
  ThreadStatus,
  ThreadPauseResult,
  ThreadCopyOptions,
  ThreadCapabilities,
  Knowledgebase,
  ChatConversation,
  ConversationBranchRequest,
  ChatMessage,
  ChatMessageFeedback,
  ChatTaskSummarySection,
  ChatTaskSummarySectionPage,
  ChatTaskSummarySnapshot,
  Pagination,
  RuntimeCapabilitiesResponse,
  AssistantModelsResponse,
  SandboxManagedService,
  SandboxManagedServiceLogs,
  SandboxManagedServicePreviewSession,
  SandboxManagedServiceStartInput,
  ThreadGoal,
  ThreadGoalPatchRequest,
  ThreadGoalSetRequest,
  XpertProject,
  PublicProjectHistory,
  PublicProjectTranscript,
  XpertProjectListOptions,
  XpertProjectCreateInput,
  XpertProjectTypeRef,
  XpertProjectTypeCatalog,
  ProjectCreationTeam,
  XpertProjectEntry,
  XpertWorkspaceFile,
  XpertWorkspaceFileListOptions,
  XpertWorkspace,
  XpertWorkspaceDefaultOptions,
  ConnectorConnectRequest,
  ConnectorConnectResponse,
  ConnectorConsentRequest,
  ConnectorBinding,
  ConnectorBindingCreateRequest,
  ConnectorPersonalAccountInstance,
  ConnectorRuntimeOptionsResponse,
  ConnectorRuntimeStatus,
  ConnectorScope,
  ConnectorOAuthStatusResponse,
  ConnectorStrategyDefinition,
} from "./schema.js";
import type {
  RuntimeResourceAuthorization,
  RuntimeResourceCatalog,
  RuntimeResourceCommand,
  RuntimeResourceKind,
  RuntimeResourcesSelection,
} from "./runtime-resources.js";
import type {
  Command,
  CronsCreatePayload,
  OnConflictBehavior,
  RunsCreatePayload,
  RunsStreamPayload,
  RunsWaitPayload,
  StreamEvent,
} from "./types.js";
import type {
  StreamMode,
  ThreadStreamMode,
  TypedAsyncGenerator,
} from "./types.stream.js";
import { AsyncCaller, AsyncCallerParams } from "./utils/async_caller.js";
import { getEnvironmentVariable } from "./utils/env.js";
import { mergeSignals } from "./utils/signals.js";
import { BytesLineDecoder, SSEDecoder } from "./utils/sse.js";
import { IterableReadableStream } from "./utils/stream.js";
import type {
  XpertExtensionViewManifest,
  XpertViewActionRequest,
  XpertViewActionResult,
  XpertViewDataResult,
  XpertViewFileAccessGrantResult,
  XpertViewFileAccessRequest,
  XpertViewFileAccessSessionResult,
  XpertViewFileActionRequest,
  XpertViewHostType,
  XpertViewParameterOptionsQuery,
  XpertViewParameterOptionsResult,
  XpertViewQuery,
  XpertViewRequestOptions,
  XpertViewRuntimeScopeInput,
} from "./view-extension.js";
import { McpClient } from "./mcp/index.js";
import type { McpTransportRequestOptions } from "./mcp/transport.js";

type HeaderValue = string | undefined | null;

function* iterateHeaders(
  headers: HeadersInit | Record<string, HeaderValue>
): IterableIterator<[string, string | null]> {
  let iter: Iterable<(HeaderValue | HeaderValue | null[])[]>;
  let shouldClear = false;

  if (headers instanceof Headers) {
    const entries: [string, string][] = [];
    headers.forEach((value, name) => {
      entries.push([name, value]);
    });
    iter = entries;
  } else if (Array.isArray(headers)) {
    iter = headers;
  } else {
    shouldClear = true;
    iter = Object.entries(headers ?? {});
  }

  for (const item of iter) {
    const name = item[0];
    if (typeof name !== "string")
      throw new TypeError(
        `Expected header name to be a string, got ${typeof name}`
      );
    const values = Array.isArray(item[1]) ? item[1] : [item[1]];
    let didClear = false;

    for (const value of values) {
      if (value === undefined) continue;

      // New object keys should always overwrite older headers
      // Yield a null to clear the header in the headers object
      // before adding the new value
      if (shouldClear && !didClear) {
        didClear = true;
        yield [name, null];
      }
      yield [name, value];
    }
  }
}

function mergeHeaders(
  ...headerObjects: (
    | HeadersInit
    | Record<string, HeaderValue>
    | undefined
    | null
  )[]
) {
  const outputHeaders = new Headers();
  for (const headers of headerObjects) {
    if (!headers) continue;
    for (const [name, value] of iterateHeaders(headers)) {
      if (value === null) outputHeaders.delete(name);
      else outputHeaders.append(name, value);
    }
  }
  const headerEntries: [string, string][] = [];
  outputHeaders.forEach((value, name) => {
    headerEntries.push([name, value]);
  });
  return Object.fromEntries(headerEntries);
}

/**
 * Get the API key from the environment.
 * Precedence:
 *   1. explicit argument
 *   2. LANGGRAPH_API_KEY
 *   3. LANGSMITH_API_KEY
 *   4. LANGCHAIN_API_KEY
 *
 * @param apiKey - Optional API key provided as an argument
 * @returns The API key if found, otherwise undefined
 */
export function getApiKey(apiKey?: string): string | undefined {
  if (apiKey) {
    return apiKey;
  }

  const prefixes = ["LANGGRAPH", "LANGSMITH", "LANGCHAIN"];

  for (const prefix of prefixes) {
    const envKey = getEnvironmentVariable(`${prefix}_API_KEY`);
    if (envKey) {
      // Remove surrounding quotes
      return envKey.trim().replace(/^["']|["']$/g, "");
    }
  }

  return undefined;
}

const REGEX_RUN_METADATA =
  /(\/threads\/(?<thread_id>.+))?\/runs\/(?<run_id>.+)/;

function getRunMetadataFromResponse(
  response: Response
): { run_id: string; thread_id?: string } | undefined {
  const contentLocation = response.headers.get("Content-Location");
  if (!contentLocation) return undefined;

  const match = REGEX_RUN_METADATA.exec(contentLocation);

  if (!match?.groups?.run_id) return undefined;
  return {
    run_id: match.groups.run_id,
    thread_id: match.groups.thread_id || undefined,
  };
}

function deriveSandboxApiUrl(apiUrl: string | undefined): string | undefined {
  if (!apiUrl) return undefined;

  const normalized = apiUrl.replace(/\/+$/, "");
  if (normalized.endsWith("/api/ai")) {
    return `${normalized.slice(0, -"/api/ai".length)}/api/sandbox`;
  }

  return normalized;
}

function deriveXpertApiUrl(
  apiUrl: string | undefined,
  servicePath:
    | "connector"
    | "view-hosts"
    | "workspace-files"
    | "xpert"
    | "ai/projects"
    | "xpert-workspace"
): string | undefined {
  if (!apiUrl) return undefined;

  const normalized = apiUrl.replace(/\/+$/, "");
  if (normalized.endsWith("/api/ai")) {
    return `${normalized.slice(0, -"/api/ai".length)}/api/${servicePath}`;
  }

  return normalized;
}

function deriveMcpApiUrl(apiUrl: string | undefined): string | undefined {
  if (!apiUrl) return undefined;
  const normalized = apiUrl.replace(/\/+$/, "");
  return normalized.endsWith("/api/ai")
    ? normalized.slice(0, -"/ai".length)
    : normalized;
}

export type RequestHook = (
  url: URL,
  init: RequestInit
) => Promise<RequestInit> | RequestInit;

export interface ReadRequestOptions {
  signal?: AbortSignal;
}

export interface ClientConfig {
  apiUrl?: string;
  apiKey?: string;
  callerOptions?: AsyncCallerParams;
  timeoutMs?: number;
  defaultHeaders?: Record<string, HeaderValue>;
  onRequest?: RequestHook;
}

class BaseClient {
  protected asyncCaller: AsyncCaller;

  protected timeoutMs: number | undefined;

  protected apiUrl: string;

  protected defaultHeaders: Record<string, HeaderValue>;

  protected onRequest?: RequestHook;

  constructor(config?: ClientConfig) {
    const callerOptions = {
      maxRetries: 4,
      maxConcurrency: 4,
      ...config?.callerOptions,
    };

    let defaultApiUrl = "http://localhost:8123";
    if (
      !config?.apiUrl &&
      typeof globalThis === "object" &&
      globalThis != null
    ) {
      const fetchSmb = Symbol.for("langgraph_api:fetch");
      const urlSmb = Symbol.for("langgraph_api:url");

      const global = globalThis as unknown as {
        [fetchSmb]?: typeof fetch;
        [urlSmb]?: string;
      };

      if (global[fetchSmb]) callerOptions.fetch ??= global[fetchSmb];
      if (global[urlSmb]) defaultApiUrl = global[urlSmb];
    }

    this.asyncCaller = new AsyncCaller(callerOptions);
    this.timeoutMs = config?.timeoutMs;

    // default limit being capped by Chrome
    // https://github.com/nodejs/undici/issues/1373
    // Regex to remove trailing slash, if present
    this.apiUrl = config?.apiUrl?.replace(/\/$/, "") || defaultApiUrl;
    this.defaultHeaders = config?.defaultHeaders || {};
    this.onRequest = config?.onRequest;
    const apiKey = getApiKey(config?.apiKey);
    if (apiKey) {
      this.defaultHeaders["x-api-key"] = apiKey;
    }
  }

  protected prepareFetchOptions(
    path: string,
    options?: RequestInit & {
      json?: unknown;
      params?: Record<string, unknown>;
      emptyResponse?: unknown;
      timeoutMs?: number | null;
      withResponse?: boolean;
    }
  ): [url: URL, init: RequestInit] {
    const mutatedOptions = {
      ...options,
      headers: mergeHeaders(this.defaultHeaders, options?.headers),
    };

    if (mutatedOptions.json) {
      mutatedOptions.body = JSON.stringify(mutatedOptions.json);
      mutatedOptions.headers = mergeHeaders(mutatedOptions.headers, {
        "content-type": "application/json",
      });
      delete mutatedOptions.json;
    }

    if (mutatedOptions.withResponse) {
      delete mutatedOptions.withResponse;
    }
    if ("emptyResponse" in mutatedOptions) {
      delete mutatedOptions.emptyResponse;
    }

    let timeoutSignal: AbortSignal | null = null;
    if (typeof options?.timeoutMs !== "undefined") {
      if (options.timeoutMs != null) {
        timeoutSignal = AbortSignal.timeout(options.timeoutMs);
      }
    } else if (this.timeoutMs != null) {
      timeoutSignal = AbortSignal.timeout(this.timeoutMs);
    }

    mutatedOptions.signal = mergeSignals(timeoutSignal, mutatedOptions.signal);
    const targetUrl = new URL(`${this.apiUrl}${path}`);

    if (mutatedOptions.params) {
      for (const [key, value] of Object.entries(mutatedOptions.params)) {
        if (value == null) continue;

        const strValue =
          typeof value === "string" || typeof value === "number"
            ? value.toString()
            : JSON.stringify(value);

        targetUrl.searchParams.append(key, strValue);
      }
      delete mutatedOptions.params;
    }

    return [targetUrl, mutatedOptions];
  }

  protected async fetch<T>(
    path: string,
    options: RequestInit & {
      json?: unknown;
      params?: Record<string, unknown>;
      emptyResponse?: unknown;
      timeoutMs?: number | null;
      signal?: AbortSignal;
      withResponse: true;
    }
  ): Promise<[T, Response]>;

  protected async fetch<T>(
    path: string,
    options?: RequestInit & {
      json?: unknown;
      params?: Record<string, unknown>;
      emptyResponse?: unknown;
      timeoutMs?: number | null;
      signal?: AbortSignal;
      withResponse?: false;
    }
  ): Promise<T>;

  protected async fetch<T>(
    path: string,
    options?: RequestInit & {
      json?: unknown;
      params?: Record<string, unknown>;
      emptyResponse?: unknown;
      timeoutMs?: number | null;
      signal?: AbortSignal;
      withResponse?: boolean;
    }
  ): Promise<T | [T, Response]> {
    const [url, init] = this.prepareFetchOptions(path, options);

    let finalInit = init;
    if (this.onRequest) {
      finalInit = await this.onRequest(url, init);
    }

    const response = await this.asyncCaller.fetch(url, finalInit);

    const body = (async () => {
      if (response.status === 202 || response.status === 204) {
        return options?.emptyResponse as T;
      }
      const text = await response.text();
      if (!text) {
        return options?.emptyResponse as T;
      }
      return JSON.parse(text) as T;
    })();

    if (options?.withResponse) {
      return [await body, response];
    }

    return body;
  }

  protected async fetchText(
    path: string,
    options?: RequestInit & {
      json?: unknown;
      params?: Record<string, unknown>;
      timeoutMs?: number | null;
      signal?: AbortSignal;
    }
  ): Promise<string> {
    const [url, init] = this.prepareFetchOptions(path, options);
    const finalInit = this.onRequest ? await this.onRequest(url, init) : init;
    const response = await this.asyncCaller.fetch(url, finalInit);
    return response.text();
  }
}

/** Client for actions bound to persisted resource cards. */
export class ResourceCardsClient extends BaseClient {
  constructor(config?: ClientConfig) {
    // An interrupted confirmation might already have reached the recipient.
    super({ ...config, callerOptions: { ...config?.callerOptions, maxRetries: 0 } });
  }

  async execute(
    request: ResourceCardActionRequest,
    options?: { signal?: AbortSignal },
  ): Promise<ResourceCardActionResult> {
    return this.fetch('/resource-cards/actions', {
      method: 'POST',
      json: request,
      signal: options?.signal,
    });
  }
}

export class CronsClient extends BaseClient {
  /**
   *
   * @param threadId The ID of the thread.
   * @param assistantId Assistant ID to use for this cron job.
   * @param payload Payload for creating a cron job.
   * @returns The created background run.
   */
  async createForThread(
    threadId: string,
    assistantId: string,
    payload?: CronsCreatePayload
  ): Promise<CronCreateForThreadResponse> {
    const json: Record<string, unknown> = {
      schedule: payload?.schedule,
      input: payload?.input,
      config: payload?.config,
      context: payload?.context,
      metadata: payload?.metadata,
      assistant_id: assistantId,
      interrupt_before: payload?.interruptBefore,
      interrupt_after: payload?.interruptAfter,
      webhook: payload?.webhook,
      multitask_strategy: payload?.multitaskStrategy,
      if_not_exists: payload?.ifNotExists,
      checkpoint_during: payload?.checkpointDuring,
      durability: payload?.durability,
    };
    return this.fetch<CronCreateForThreadResponse>(
      `/threads/${threadId}/runs/crons`,
      {
        method: "POST",
        json,
      }
    );
  }

  /**
   *
   * @param assistantId Assistant ID to use for this cron job.
   * @param payload Payload for creating a cron job.
   * @returns
   */
  async create(
    assistantId: string,
    payload?: CronsCreatePayload
  ): Promise<CronCreateResponse> {
    const json: Record<string, unknown> = {
      schedule: payload?.schedule,
      input: payload?.input,
      config: payload?.config,
      context: payload?.context,
      metadata: payload?.metadata,
      assistant_id: assistantId,
      interrupt_before: payload?.interruptBefore,
      interrupt_after: payload?.interruptAfter,
      webhook: payload?.webhook,
      multitask_strategy: payload?.multitaskStrategy,
      if_not_exists: payload?.ifNotExists,
      checkpoint_during: payload?.checkpointDuring,
      durability: payload?.durability,
    };
    return this.fetch<CronCreateResponse>(`/runs/crons`, {
      method: "POST",
      json,
    });
  }

  /**
   *
   * @param cronId Cron ID of Cron job to delete.
   */
  async delete(cronId: string): Promise<void> {
    await this.fetch<void>(`/runs/crons/${cronId}`, {
      method: "DELETE",
    });
  }

  /**
   *
   * @param query Query options.
   * @returns List of crons.
   */
  async search(query?: {
    assistantId?: string;
    threadId?: string;
    limit?: number;
    offset?: number;
    sortBy?: CronSortBy;
    sortOrder?: SortOrder;
    select?: CronSelectField[];
  }): Promise<Cron[]> {
    return this.fetch<Cron[]>("/runs/crons/search", {
      method: "POST",
      json: {
        assistant_id: query?.assistantId ?? undefined,
        thread_id: query?.threadId ?? undefined,
        limit: query?.limit ?? 10,
        offset: query?.offset ?? 0,
        sort_by: query?.sortBy ?? undefined,
        sort_order: query?.sortOrder ?? undefined,
        select: query?.select ?? undefined,
      },
    });
  }

  /**
   * Count cron jobs matching filters.
   *
   * @param query.assistantId Assistant ID to filter by.
   * @param query.threadId Thread ID to filter by.
   * @returns Number of cron jobs matching the criteria.
   */
  async count(query?: {
    assistantId?: string;
    threadId?: string;
  }): Promise<number> {
    return this.fetch<number>(`/runs/crons/count`, {
      method: "POST",
      json: {
        assistant_id: query?.assistantId ?? undefined,
        thread_id: query?.threadId ?? undefined,
      },
    });
  }
}

export class AssistantsClient extends BaseClient {
  /**
   * Get an assistant by ID.
   *
   * @param assistantId The ID of the assistant.
   * @returns Assistant
   */
  async get(assistantId: string): Promise<Assistant> {
    return this.fetch<Assistant>(`/assistants/${assistantId}`);
  }

  /**
   * Get the JSON representation of the graph assigned to a runnable
   * @param assistantId The ID of the assistant.
   * @param options.xray Whether to include subgraphs in the serialized graph representation. If an integer value is provided, only subgraphs with a depth less than or equal to the value will be included.
   * @returns Serialized graph
   */
  async getGraph(
    assistantId: string,
    options?: { xray?: boolean | number }
  ): Promise<AssistantGraph> {
    return this.fetch<AssistantGraph>(`/assistants/${assistantId}/graph`, {
      params: { xray: options?.xray },
    });
  }

  /**
   * Get the state and config schema of the graph assigned to a runnable
   * @param assistantId The ID of the assistant.
   * @returns Graph schema
   */
  async getSchemas(assistantId: string): Promise<GraphSchema> {
    return this.fetch<GraphSchema>(`/assistants/${assistantId}/schemas`);
  }

  /** Validate a complete, version-pinned selection without persisting it. */
  async validateResources(
    assistantId: string,
    selection: RuntimeResourcesSelection,
    projectId?: string
  ): Promise<RuntimeResourcesSelection> {
    return this.fetch(
      `/assistants/${encodeURIComponent(assistantId)}/resources/validate`,
      { method: "POST", json: { runtimeResources: selection, projectId } }
    );
  }

  /** Resolve the workspace connection required by a selected plugin component. */
  async authorizeResource(
    assistantId: string,
    input: { bindingId: string; version: string; serverName: string; projectId?: string }
  ): Promise<RuntimeResourceAuthorization> {
    return this.fetch(
      `/assistants/${encodeURIComponent(assistantId)}/resources/authorize`,
      { method: "POST", json: input }
    );
  }

  /** Search resources available to an Assistant in the current project context. */
  async getResources(
    assistantId: string,
    options?: {
      projectId?: string;
      search?: string;
      kind?: RuntimeResourceKind;
      /** Include assistant-role packages only to restore existing selections. Defaults to browse. */
      purpose?: 'browse' | 'selection';
      /** Exact selected references. Requires purpose=selection; never scans candidate pages. */
      references?: RuntimeResourcesSelection['resources'];
      offset?: number;
      limit?: number;
      signal?: AbortSignal;
    }
  ): Promise<RuntimeResourceCatalog> {
    const { signal, ...params } = options ?? {};
    return this.fetch(`/assistants/${encodeURIComponent(assistantId)}/resources`, { params, signal });
  }

  /** Read command metadata from the exact selected plugin versions. */
  async getResourceCommands(
    assistantId: string,
    selection: RuntimeResourcesSelection,
    options?: { projectId?: string; signal?: AbortSignal }
  ): Promise<RuntimeResourceCommand[]> {
    return this.fetch(`/assistants/${encodeURIComponent(assistantId)}/resources/commands`, {
      method: "POST",
      json: { runtimeResources: selection, ...(options?.projectId ? { projectId: options.projectId } : {}) },
      signal: options?.signal,
    });
  }

  /**
   * Get runtime-selectable skills and plugin middlewares for an assistant.
   *
   * @param assistantId The ID of the assistant.
   * @param options.projectId Optional Project used to resolve Project-scoped capabilities.
   * @param options.signal Optional abort signal.
   * @returns Runtime capabilities available to the assistant.
   */
  async getRuntimeCapabilities(
    assistantId: string,
    options?: { projectId?: string; signal?: AbortSignal }
  ): Promise<RuntimeCapabilitiesResponse> {
    return this.fetch<RuntimeCapabilitiesResponse>(
      `/assistants/${assistantId}/runtime-capabilities`,
      {
        params: options?.projectId
          ? { projectId: options.projectId }
          : undefined,
        signal: options?.signal,
      }
    );
  }

  /** Get the Primary and user-selectable runtime models for an Assistant. */
  async getModels(
    assistantId: string,
    options?: { signal?: AbortSignal }
  ): Promise<AssistantModelsResponse> {
    return this.fetch<AssistantModelsResponse>(
      `/assistants/${assistantId}/models`,
      { signal: options?.signal }
    );
  }

  /** Persist a preferred model, or pass null to restore the Primary model. */
  async setModelPreference(
    assistantId: string,
    modelId: string | null,
    options?: { signal?: AbortSignal }
  ): Promise<AssistantModelsResponse> {
    return this.fetch<AssistantModelsResponse>(
      `/assistants/${assistantId}/model-preference`,
      {
        method: "PUT",
        json: { model_id: modelId },
        signal: options?.signal,
      }
    );
  }

  /**
   * Get the schemas of an assistant by ID.
   *
   * @param assistantId The ID of the assistant to get the schema of.
   * @param options Additional options for getting subgraphs, such as namespace or recursion extraction.
   * @returns The subgraphs of the assistant.
   */
  async getSubgraphs(
    assistantId: string,
    options?: {
      namespace?: string;
      recurse?: boolean;
    }
  ): Promise<Subgraphs> {
    if (options?.namespace) {
      return this.fetch<Subgraphs>(
        `/assistants/${assistantId}/subgraphs/${options.namespace}`,
        { params: { recurse: options?.recurse } }
      );
    }
    return this.fetch<Subgraphs>(`/assistants/${assistantId}/subgraphs`, {
      params: { recurse: options?.recurse },
    });
  }

  /**
   * Create a new assistant.
   * @param payload Payload for creating an assistant.
   * @returns The created assistant.
   */
  async create(payload: {
    graphId: string;
    config?: Config;
    context?: unknown;
    metadata?: Metadata;
    assistantId?: string;
    ifExists?: OnConflictBehavior;
    name?: string;
    description?: string;
  }): Promise<Assistant> {
    return this.fetch<Assistant>("/assistants", {
      method: "POST",
      json: {
        graph_id: payload.graphId,
        config: payload.config,
        context: payload.context,
        metadata: payload.metadata,
        assistant_id: payload.assistantId,
        if_exists: payload.ifExists,
        name: payload.name,
        description: payload.description,
      },
    });
  }

  /**
   * Update an assistant.
   * @param assistantId ID of the assistant.
   * @param payload Payload for updating the assistant.
   * @returns The updated assistant.
   */
  async update(
    assistantId: string,
    payload: {
      graphId?: string;
      config?: Config;
      context?: unknown;
      metadata?: Metadata;
      name?: string;
      description?: string;
    }
  ): Promise<Assistant> {
    return this.fetch<Assistant>(`/assistants/${assistantId}`, {
      method: "PATCH",
      json: {
        graph_id: payload.graphId,
        config: payload.config,
        context: payload.context,
        metadata: payload.metadata,
        name: payload.name,
        description: payload.description,
      },
    });
  }

  /**
   * Delete an assistant.
   *
   * @param assistantId ID of the assistant.
   */
  async delete(assistantId: string): Promise<void> {
    return this.fetch<void>(`/assistants/${assistantId}`, {
      method: "DELETE",
    });
  }

  /**
   * List assistants.
   * @param query Query options.
   * @returns List of assistants.
   */
  async search(query?: {
    graphId?: string;
    metadata?: Metadata;
    limit?: number;
    offset?: number;
    sortBy?: AssistantSortBy;
    sortOrder?: SortOrder;
    select?: AssistantSelectField[];
  }): Promise<Assistant[]> {
    return this.fetch<Assistant[]>("/assistants/search", {
      method: "POST",
      json: {
        graph_id: query?.graphId ?? undefined,
        metadata: query?.metadata ?? undefined,
        limit: query?.limit ?? 10,
        offset: query?.offset ?? 0,
        sort_by: query?.sortBy ?? undefined,
        sort_order: query?.sortOrder ?? undefined,
        select: query?.select ?? undefined,
      },
    });
  }

  /**
   * Count assistants matching filters.
   *
   * @param query.metadata Metadata to filter by. Exact match for each key/value.
   * @param query.graphId Optional graph id to filter by.
   * @returns Number of assistants matching the criteria.
   */
  async count(query?: {
    metadata?: Metadata;
    graphId?: string;
  }): Promise<number> {
    return this.fetch<number>(`/assistants/count`, {
      method: "POST",
      json: {
        metadata: query?.metadata ?? undefined,
        graph_id: query?.graphId ?? undefined,
      },
    });
  }

  /**
   * List all versions of an assistant.
   *
   * @param assistantId ID of the assistant.
   * @returns List of assistant versions.
   */
  async getVersions(
    assistantId: string,
    payload?: {
      metadata?: Metadata;
      limit?: number;
      offset?: number;
    }
  ): Promise<AssistantVersion[]> {
    return this.fetch<AssistantVersion[]>(
      `/assistants/${assistantId}/versions`,
      {
        method: "POST",
        json: {
          metadata: payload?.metadata ?? undefined,
          limit: payload?.limit ?? 10,
          offset: payload?.offset ?? 0,
        },
      }
    );
  }

  /**
   * Change the version of an assistant.
   *
   * @param assistantId ID of the assistant.
   * @param version The version to change to.
   * @returns The updated assistant.
   */
  async setLatest(assistantId: string, version: number): Promise<Assistant> {
    return this.fetch<Assistant>(`/assistants/${assistantId}/latest`, {
      method: "POST",
      json: { version },
    });
  }
}

export class ThreadsClient<
  TStateType = DefaultValues,
  TUpdateType = TStateType
> extends BaseClient {
  /** Dispatch a named server action for one Widget in an assistant message. */
  async submitWidgetAction(
    threadId: string,
    input: { messageId: string; widgetId: string; action: string; context: Record<string, unknown> },
    options?: ReadRequestOptions
  ): Promise<{ refresh?: "thread" | "widget" }> {
    const segments = [threadId, input.messageId, input.widgetId, input.action];
    if (segments.some(segment => !segment || segment === "." || segment === "..")) {
      throw new TypeError("Invalid Widget action address");
    }
    const [thread, message, widget, action] = segments.map(encodeURIComponent);
    return this.fetch(`/threads/${thread}/messages/${message}/widgets/${widget}/actions/${action}`, {
      method: "POST",
      json: input.context,
      signal: options?.signal,
      emptyResponse: {},
    });
  }

  /** Reveal completed output after a display pause; does not resume execution. */
  async releaseDisplayPause(threadId: string, pauseId: string): Promise<void> {
    return this.fetch(`/threads/${threadId}/display-pause/${encodeURIComponent(pauseId)}`, {
      method: "DELETE",
    });
  }

  /**
   * Get a thread by ID.
   *
   * @param threadId ID of the thread.
   * @returns The thread.
   */
  async get<ValuesType = TStateType>(
    threadId: string,
    options?: ReadRequestOptions
  ): Promise<Thread<ValuesType>> {
    return this.fetch<Thread<ValuesType>>(`/threads/${threadId}`, { signal: options?.signal });
  }

  /**
   * Get the last measured context usage for an agent in a thread.
   *
   * @param threadId ID of the thread.
   * @param options.agentKey Agent key for usage filtering.
   * @returns Usage and freshness; run_id and updated_at identify the measurement.
   */
  async getContextUsage(
    threadId: string,
    options?: { agentKey?: string }
  ): Promise<ThreadContextUsage> {
    return this.fetch<ThreadContextUsage>(`/threads/${threadId}/context-usage`, {
      params: {
        agentKey: options?.agentKey,
      },
    });
  }

  /**
   * Create a new thread.
   *
   * @param payload Payload for creating a thread.
   * @returns The created thread.
   */
  async create(payload?: {
    /**
     * Assistant ID to bind to the thread when it is created.
     */
    assistantId?: string;
    /**
     * Metadata for the thread.
     */
    metadata?: Metadata;
    /**
     * ID of the thread to create.
     *
     * If not provided, a random UUID will be generated.
     */
    threadId?: string;
    /**
     * How to handle duplicate creation.
     *
     * @default "raise"
     */
    ifExists?: OnConflictBehavior;
    /**
     * Graph ID to associate with the thread.
     */
    graphId?: string;
    /**
     * Apply a list of supersteps when creating a thread, each containing a sequence of updates.
     *
     * Used for copying a thread between deployments.
     */
    supersteps?: Array<{
      updates: Array<{ values: unknown; command?: Command; asNode: string }>;
    }>;
    /**
     * Optional time-to-live in minutes for the thread.
     * If a number is provided, it is treated as minutes and defaults to strategy "delete".
     * You may also provide an object { ttl: number, strategy?: "delete" }.
     */
    ttl?: number | { ttl: number; strategy?: "delete" };
  }): Promise<Thread<TStateType>> {
    // Normalize ttl to an object if a number is provided
    const ttlPayload =
      typeof payload?.ttl === "number"
        ? { ttl: payload.ttl, strategy: "delete" as const }
        : payload?.ttl;

    return this.fetch<Thread<TStateType>>(`/threads`, {
      method: "POST",
      json: {
        assistant_id: payload?.assistantId,
        metadata: {
          ...payload?.metadata,
          graph_id: payload?.graphId,
        },
        thread_id: payload?.threadId,
        if_exists: payload?.ifExists,
        supersteps: payload?.supersteps?.map((s) => ({
          updates: s.updates.map((u) => ({
            values: u.values,
            command: u.command,
            as_node: u.asNode,
          })),
        })),
        ttl: ttlPayload,
      },
    });
  }

  /**
   * Copy an existing thread
   * @param threadId ID of the thread to be copied
   * @returns Newly copied thread
   */
  async copy(
    threadId: string,
    options?: ThreadCopyOptions
  ): Promise<Thread<TStateType>> {
    return this.fetch<Thread<TStateType>>(`/threads/${threadId}/copy`, {
      method: "POST",
      ...(options ? { json: options } : {}),
    });
  }

  /** Read one authorized, versioned state/action snapshot without starting work. */
  async getControlView(threadId: string, options?: ReadRequestOptions): Promise<ThreadControlView> {
    const value = await this.fetch<unknown>(`/threads/${encodeURIComponent(threadId)}/control-view`, { signal: options?.signal });
    if (!isThreadControlView(value) || value.threadId !== threadId) throw new Error('Invalid thread control view');
    return value;
  }

  /** Read action availability without starting or replaying a run. */
  async getCapabilities(threadId: string): Promise<ThreadCapabilities> {
    return this.fetch<ThreadCapabilities>(`/threads/${encodeURIComponent(threadId)}/capabilities`);
  }

  /**
   * Update a thread.
   *
   * @param threadId ID of the thread.
   * @param payload Payload for updating the thread.
   * @returns The updated thread.
   */
  async update(
    threadId: string,
    payload?: {
      /**
       * Metadata for the thread.
       */
      metadata?: Metadata;
      /**
       * Optional time-to-live in minutes for the thread.
       * If a number is provided, it is treated as minutes and defaults to strategy "delete".
       * You may also provide an object { ttl: number, strategy?: "delete" }.
       */
      ttl?: number | { ttl: number; strategy?: "delete" };
    }
  ): Promise<Thread> {
    const ttlPayload =
      typeof payload?.ttl === "number"
        ? { ttl: payload.ttl, strategy: "delete" as const }
        : payload?.ttl;

    return this.fetch<Thread>(`/threads/${threadId}`, {
      method: "PATCH",
      json: { metadata: payload?.metadata, ttl: ttlPayload },
    });
  }

  /**
   * Delete a thread.
   *
   * @param threadId ID of the thread.
   */
  async delete(threadId: string): Promise<void> {
    return this.fetch<void>(`/threads/${threadId}`, {
      method: "DELETE",
    });
  }

  /**
   * List threads
   *
   * @param query Query options
   * @returns List of threads
   */
  async search<ValuesType = TStateType>(query?: {
    /**
     * Metadata to filter threads by.
     */
    metadata?: Metadata;
    /**
     * Filter by specific thread IDs.
     */
    ids?: string[];
    /**
     * Maximum number of threads to return.
     * Defaults to 10
     */
    limit?: number;
    /**
     * Offset to start from.
     */
    offset?: number;
    /**
     * Thread status to filter on.
     */
    status?: ThreadStatus;
    /**
     * Sort by.
     */
    sortBy?: ThreadSortBy;
    /**
     * Sort order.
     * Must be one of 'asc' or 'desc'.
     */
    sortOrder?: SortOrder;
    select?: ThreadSelectField[];
  }): Promise<Thread<ValuesType>[]> {
    return this.fetch<Thread<ValuesType>[]>("/threads/search", {
      method: "POST",
      json: {
        metadata: query?.metadata ?? undefined,
        ids: query?.ids ?? undefined,
        limit: query?.limit ?? 10,
        offset: query?.offset ?? 0,
        status: query?.status,
        sort_by: query?.sortBy,
        sort_order: query?.sortOrder,
        select: query?.select ?? undefined,
      },
    });
  }

  /**
   * Count threads matching filters.
   *
   * @param query.metadata Thread metadata to filter on.
   * @param query.values State values to filter on.
   * @param query.status Thread status to filter on.
   * @returns Number of threads matching the criteria.
   */
  async count<ValuesType = TStateType>(query?: {
    metadata?: Metadata;
    values?: ValuesType;
    status?: ThreadStatus;
  }): Promise<number> {
    return this.fetch<number>(`/threads/count`, {
      method: "POST",
      json: {
        metadata: query?.metadata ?? undefined,
        values: query?.values ?? undefined,
        status: query?.status ?? undefined,
      },
    });
  }

  /**
   * Get state for a thread.
   *
   * @param threadId ID of the thread.
   * @returns Thread state.
   */
  async getState<ValuesType = TStateType>(
    threadId: string,
    checkpoint?: Checkpoint | string,
    options?: { subgraphs?: boolean }
  ): Promise<ThreadState<ValuesType>> {
    if (checkpoint != null) {
      if (typeof checkpoint !== "string") {
        return this.fetch<ThreadState<ValuesType>>(
          `/threads/${threadId}/state/checkpoint`,
          {
            method: "POST",
            json: { checkpoint, subgraphs: options?.subgraphs },
          }
        );
      }

      // deprecated
      return this.fetch<ThreadState<ValuesType>>(
        `/threads/${threadId}/state/${checkpoint}`,
        { params: { subgraphs: options?.subgraphs } }
      );
    }

    return this.fetch<ThreadState<ValuesType>>(`/threads/${threadId}/state`, {
      params: { subgraphs: options?.subgraphs },
    });
  }

  /**
   * Add state to a thread.
   *
   * @param threadId The ID of the thread.
   * @returns
   */
  async updateState<ValuesType = TUpdateType>(
    threadId: string,
    options: {
      values: ValuesType;
      checkpoint?: Checkpoint;
      checkpointId?: string;
      asNode?: string;
    }
  ): Promise<Pick<Config, "configurable">> {
    return this.fetch<Pick<Config, "configurable">>(
      `/threads/${threadId}/state`,
      {
        method: "POST",
        json: {
          values: options.values,
          checkpoint_id: options.checkpointId,
          checkpoint: options.checkpoint,
          as_node: options?.asNode,
        },
      }
    );
  }

  /**
   * Patch the metadata of a thread.
   *
   * @param threadIdOrConfig Thread ID or config to patch the state of.
   * @param metadata Metadata to patch the state with.
   */
  async patchState(
    threadIdOrConfig: string | Config,
    metadata: Metadata
  ): Promise<void> {
    let threadId: string;

    if (typeof threadIdOrConfig !== "string") {
      if (typeof threadIdOrConfig.configurable?.thread_id !== "string") {
        throw new Error(
          "Thread ID is required when updating state with a config."
        );
      }
      threadId = threadIdOrConfig.configurable.thread_id;
    } else {
      threadId = threadIdOrConfig;
    }

    return this.fetch<void>(`/threads/${threadId}/state`, {
      method: "PATCH",
      json: { metadata },
    });
  }

  /**
   * Get all past states for a thread.
   *
   * @param threadId ID of the thread.
   * @param options Additional options.
   * @returns List of thread states.
   */
  async getHistory<ValuesType = TStateType>(
    threadId: string,
    options?: {
      limit?: number;
      before?: Config;
      checkpoint?: Partial<Omit<Checkpoint, "thread_id">>;
      metadata?: Metadata;
    }
  ): Promise<ThreadState<ValuesType>[]> {
    return this.fetch<ThreadState<ValuesType>[]>(
      `/threads/${threadId}/history`,
      {
        method: "POST",
        json: {
          limit: options?.limit ?? 10,
          before: options?.before,
          metadata: options?.metadata,
          checkpoint: options?.checkpoint,
        },
      }
    );
  }

  /** Observe committed runs and task cards without starting or resuming execution. */
  async *watchActivity(threadId: string, options?: { signal?: AbortSignal; lastEventId?: string }): AsyncGenerator<ThreadActivitySnapshot> {
    const expand = activityIndexReader(threadId);
    for await (const item of this.joinStream(threadId, { ...options, activityIndex: true })) {
      if (item.event === 'thread.index') yield expand(item.id, item.data);
      if (item.event === 'error') throw activityStreamError(item.data);
      if (item.event === 'thread.snapshot' && isThreadActivitySnapshot(item.data) && item.data.threadId === threadId) {
        yield item.data;
      }
    }
  }

  async *joinStream(
    threadId: string,
    options?: {
      signal?: AbortSignal;
      lastEventId?: string;
      activityIndex?: boolean;
      streamMode?: ThreadStreamMode | ThreadStreamMode[];
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ): AsyncGenerator<{ id?: string; event: StreamEvent; data: any }> {
    const [url, preparedInit] = this.prepareFetchOptions(
      `/threads/${threadId}/stream`,
      {
        method: "GET",
        timeoutMs: null,
        signal: options?.signal,
        headers: options?.lastEventId
          ? { "Last-Event-ID": options.lastEventId }
          : undefined,
        params: {
          ...(options?.streamMode && { stream_mode: options.streamMode }),
          ...(options?.activityIndex && { activity_index: 1 }),
        },
      }
    );
    const init =
      this.onRequest != null
        ? await this.onRequest(url, preparedInit)
        : preparedInit;
    const response = await this.asyncCaller.fetch(url, init);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const stream: ReadableStream<{ event: string; data: any }> = (
      response.body || new ReadableStream({ start: (ctrl) => ctrl.close() })
    )
      .pipeThrough(BytesLineDecoder())
      .pipeThrough(SSEDecoder());

    const reader = stream.getReader();
    try {
      while (true) {
        const item = await reader.read();
        if (item.done) break;
        yield item.value;
      }
    } finally {
      // An error event stops discovery even if the server has not closed the socket yet.
      await reader.cancel().catch(() => undefined);
      reader.releaseLock();
    }
  }
}

export class RunsClient<
  TStateType = DefaultValues,
  TUpdateType = TStateType,
  TCustomEventType = unknown
> extends BaseClient {
  stream<
    TStreamMode extends StreamMode | StreamMode[] = StreamMode,
    TSubgraphs extends boolean = false
  >(
    threadId: null,
    assistantId: string,
    payload?: Omit<
      RunsStreamPayload<TStreamMode, TSubgraphs>,
      "multitaskStrategy" | "onCompletion"
    >
  ): TypedAsyncGenerator<
    TStreamMode,
    TSubgraphs,
    TStateType,
    TUpdateType,
    TCustomEventType
  >;

  stream<
    TStreamMode extends StreamMode | StreamMode[] = StreamMode,
    TSubgraphs extends boolean = false
  >(
    threadId: string,
    assistantId: string,
    payload?: RunsStreamPayload<TStreamMode, TSubgraphs>
  ): TypedAsyncGenerator<
    TStreamMode,
    TSubgraphs,
    TStateType,
    TUpdateType,
    TCustomEventType
  >;

  /**
   * Create a run and stream the results.
   *
   * @param threadId The ID of the thread.
   * @param assistantId Assistant ID to use for this run.
   * @param payload Payload for creating a run.
   */
  async *stream<
    TStreamMode extends StreamMode | StreamMode[] = StreamMode,
    TSubgraphs extends boolean = false
  >(
    threadId: string | null,
    assistantId: string,
    payload?: RunsStreamPayload<TStreamMode, TSubgraphs>
  ): TypedAsyncGenerator<
    TStreamMode,
    TSubgraphs,
    TStateType,
    TUpdateType,
    TCustomEventType
  > {
    const json: Record<string, unknown> = {
      input: payload?.input,
      command: payload?.command,
      config: payload?.config,
      context: payload?.context,
      metadata: payload?.metadata,
      stream_mode: payload?.streamMode,
      stream_subgraphs: payload?.streamSubgraphs,
      stream_resumable: payload?.streamResumable,
      feedback_keys: payload?.feedbackKeys,
      assistant_id: assistantId,
      interrupt_before: payload?.interruptBefore,
      interrupt_after: payload?.interruptAfter,
      checkpoint: payload?.checkpoint,
      checkpoint_id: payload?.checkpointId,
      webhook: payload?.webhook,
      multitask_strategy: payload?.multitaskStrategy,
      on_completion: payload?.onCompletion,
      on_disconnect: payload?.onDisconnect,
      after_seconds: payload?.afterSeconds,
      if_not_exists: payload?.ifNotExists,
      checkpoint_during: payload?.checkpointDuring,
      durability: payload?.durability,
    };

    const endpoint =
      threadId == null ? `/runs/stream` : `/threads/${threadId}/runs/stream`;

    const [url, preparedInit] = this.prepareFetchOptions(endpoint, {
      method: "POST",
      json,
      timeoutMs: null,
      signal: payload?.signal,
    });
    const init =
      this.onRequest != null
        ? await this.onRequest(url, preparedInit)
        : preparedInit;
    const response = await this.asyncCaller.fetch(url, init);

    const runMetadata = getRunMetadataFromResponse(response);
    if (runMetadata) payload?.onRunCreated?.(runMetadata);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const stream: ReadableStream<{ event: any; data: any }> = (
      response.body || new ReadableStream({ start: (ctrl) => ctrl.close() })
    )
      .pipeThrough(BytesLineDecoder())
      .pipeThrough(SSEDecoder());

    yield* IterableReadableStream.fromReadableStream(stream);
  }

  /**
   * Create a run.
   *
   * @param threadId The ID of the thread.
   * @param assistantId Assistant ID to use for this run.
   * @param payload Payload for creating a run.
   * @returns The created run.
   */
  async create(
    threadId: string | null,
    assistantId: string,
    payload?: RunsCreatePayload
  ): Promise<Run> {
    const json: Record<string, unknown> = {
      input: payload?.input,
      command: payload?.command,
      config: payload?.config,
      context: payload?.context,
      metadata: payload?.metadata,
      stream_mode: payload?.streamMode,
      stream_subgraphs: payload?.streamSubgraphs,
      stream_resumable: payload?.streamResumable,
      assistant_id: assistantId,
      interrupt_before: payload?.interruptBefore,
      interrupt_after: payload?.interruptAfter,
      webhook: payload?.webhook,
      checkpoint: payload?.checkpoint,
      checkpoint_id: payload?.checkpointId,
      multitask_strategy: payload?.multitaskStrategy,
      after_seconds: payload?.afterSeconds,
      if_not_exists: payload?.ifNotExists,
      checkpoint_during: payload?.checkpointDuring,
      durability: payload?.durability,
      langsmith_tracer: payload?._langsmithTracer
        ? {
            project_name: payload?._langsmithTracer?.projectName,
            example_id: payload?._langsmithTracer?.exampleId,
          }
        : undefined,
    };

    const endpoint = threadId === null ? "/runs" : `/threads/${threadId}/runs`;
    const [run, response] = await this.fetch<Run>(endpoint, {
      method: "POST",
      json,
      signal: payload?.signal,
      withResponse: true,
    });

    const runMetadata = getRunMetadataFromResponse(response);
    if (runMetadata) payload?.onRunCreated?.(runMetadata);

    return run;
  }

  /**
   * Create a batch of stateless background runs.
   *
   * @param payloads An array of payloads for creating runs.
   * @returns An array of created runs.
   */
  async createBatch(
    payloads: (RunsCreatePayload & { assistantId: string })[]
  ): Promise<Run[]> {
    const filteredPayloads = payloads
      .map((payload) => ({ ...payload, assistant_id: payload.assistantId }))
      .map((payload) => {
        return Object.fromEntries(
          Object.entries(payload).filter(([_, v]) => v !== undefined)
        );
      });

    return this.fetch<Run[]>("/runs/batch", {
      method: "POST",
      json: filteredPayloads,
    });
  }

  async wait(
    threadId: null,
    assistantId: string,
    payload?: Omit<RunsWaitPayload, "multitaskStrategy" | "onCompletion">
  ): Promise<ThreadState["values"]>;

  async wait(
    threadId: string,
    assistantId: string,
    payload?: RunsWaitPayload
  ): Promise<ThreadState["values"]>;

  /**
   * Create a run and wait for it to complete.
   *
   * @param threadId The ID of the thread.
   * @param assistantId Assistant ID to use for this run.
   * @param payload Payload for creating a run.
   * @returns The last values chunk of the thread.
   */
  async wait(
    threadId: string | null,
    assistantId: string,
    payload?: RunsWaitPayload
  ): Promise<ThreadState["values"]> {
    const json: Record<string, unknown> = {
      input: payload?.input,
      command: payload?.command,
      config: payload?.config,
      context: payload?.context,
      metadata: payload?.metadata,
      assistant_id: assistantId,
      interrupt_before: payload?.interruptBefore,
      interrupt_after: payload?.interruptAfter,
      checkpoint: payload?.checkpoint,
      checkpoint_id: payload?.checkpointId,
      webhook: payload?.webhook,
      multitask_strategy: payload?.multitaskStrategy,
      on_completion: payload?.onCompletion,
      on_disconnect: payload?.onDisconnect,
      after_seconds: payload?.afterSeconds,
      if_not_exists: payload?.ifNotExists,
      checkpoint_during: payload?.checkpointDuring,
      durability: payload?.durability,
      langsmith_tracer: payload?._langsmithTracer
        ? {
            project_name: payload?._langsmithTracer?.projectName,
            example_id: payload?._langsmithTracer?.exampleId,
          }
        : undefined,
    };
    const endpoint =
      threadId == null ? `/runs/wait` : `/threads/${threadId}/runs/wait`;
    const [run, response] = await this.fetch<ThreadState["values"]>(endpoint, {
      method: "POST",
      json,
      timeoutMs: null,
      signal: payload?.signal,
      withResponse: true,
    });

    const runMetadata = getRunMetadataFromResponse(response);
    if (runMetadata) payload?.onRunCreated?.(runMetadata);

    const raiseError =
      payload?.raiseError !== undefined ? payload.raiseError : true;
    if (
      raiseError &&
      "__error__" in run &&
      typeof run.__error__ === "object" &&
      run.__error__ &&
      "error" in run.__error__ &&
      "message" in run.__error__
    ) {
      throw new Error(`${run.__error__?.error}: ${run.__error__?.message}`);
    }
    return run;
  }

  /**
   * List all runs for a thread.
   *
   * @param threadId The ID of the thread.
   * @param options Filtering and pagination options.
   * @returns List of runs.
   */
  async list(
    threadId: string,
    options?: {
      /**
       * Maximum number of runs to return.
       * Defaults to 10
       */
      limit?: number;

      /**
       * Offset to start from.
       * Defaults to 0.
       */
      offset?: number;

      /**
       * Status of the run to filter by.
       */
      status?: RunStatus;
      select?: RunSelectField[];
    }
  ): Promise<Run[]> {
    return this.fetch<Run[]>(`/threads/${threadId}/runs`, {
      params: {
        limit: options?.limit ?? 10,
        offset: options?.offset ?? 0,
        status: options?.status ?? undefined,
        select: options?.select ?? undefined,
      },
    });
  }

  /**
   * Get a run by ID.
   *
   * @param threadId The ID of the thread.
   * @param runId The ID of the run.
   * @returns The run.
   */
  async get(threadId: string, runId: string, options?: ReadRequestOptions): Promise<Run> {
    return this.fetch<Run>(`/threads/${threadId}/runs/${runId}`, { signal: options?.signal });
  }

  /** Read delegated executions belonging to an authorized thread. */
  async listAgentRuns(
    threadId: string,
    options: ReadRequestOptions & {
      after?: number;
      limit?: number;
      invocationKind?: "sub_agent" | "external_assistant";
    } = {}
  ): Promise<import("./agent-transcript.js").AgentRunPage> {
    const { signal, ...params } = options;
    return this.fetch(`/threads/${encodeURIComponent(threadId)}/agent-runs`, { signal, params });
  }

  /** Merge updates by id, display by firstSeq, and acknowledge nextCursor. */
  async getTranscript(
    threadId: string, runId: string, options: ReadRequestOptions & {
      background: true; targetConversationId?: string; targetThreadId?: string; after?: number; limit?: number;
    }
  ): Promise<Omit<import("./agent-transcript.js").AgentTranscriptPage, 'run'> & {
    run: import('./thread-activity.js').BackgroundTaskSummary;
  }>;
  async getTranscript(
    threadId: string, runId: string, options?: ReadRequestOptions & { after?: number; limit?: number }
  ): Promise<import("./agent-transcript.js").AgentTranscriptPage>;
  async getTranscript(
    threadId: string,
    runId: string,
    options: ReadRequestOptions & { background?: boolean; targetConversationId?: string; targetThreadId?: string; after?: number; limit?: number } = {}
  ): Promise<Omit<import("./agent-transcript.js").AgentTranscriptPage, 'run'> & {
    run: import('./thread-activity.js').BackgroundTaskSummary | import("./agent-transcript.js").AgentRunSummary;
  }> {
    const { signal, ...params } = options;
    return this.fetch(`/threads/${encodeURIComponent(threadId)}/runs/${encodeURIComponent(runId)}/transcript`, { signal, params });
  }

  /** Read lifecycle and business outcome only; presentation and history remain on get(). */
  async getStatus(threadId: string, runId: string): Promise<Run> {
    return this.fetch<Run>(`/threads/${threadId}/runs/${runId}/status`);
  }

  /**
   * Cancel a run.
   *
   * @param threadId The ID of the thread.
   * @param runId The ID of the run.
   * @param wait Whether to block when canceling
   * @param action Action to take when cancelling the run. Use `force` only after the server offers recovery for the same stopping run. Default is `interrupt`.
   * @returns
   */
  async cancel(
    threadId: string,
    runId: string,
    wait: boolean = false,
    action: CancelAction = "interrupt"
  ): Promise<void> {
    return this.fetch<void>(`/threads/${threadId}/runs/${runId}/cancel`, {
      method: "POST",
      params: {
        wait: wait ? "1" : "0",
        action,
      },
    });
  }

  /** Request a durable pause and return the latest server-side run-control state. */
  async pause(
    threadId: string,
    runId: string,
    options?: {
      pollIntervalMs?: number;
      pollTimeoutMs?: number;
    },
  ): Promise<ThreadPauseResult> {
    const requested = await this.fetch<ThreadPauseResult>(`/threads/${threadId}/runs/${runId}/pause`, {
      method: "POST",
    });

    const pollIntervalMs = Math.max(100, options?.pollIntervalMs ?? 500);
    const pollTimeoutMs = Math.max(0, options?.pollTimeoutMs ?? 0);
    if (requested.state !== "pausing" || pollTimeoutMs === 0) return requested;

    const deadline = Date.now() + pollTimeoutMs;
    let latest = requested;
    while (latest.state === "pausing" && Date.now() < deadline) {
      await new Promise<void>((resolve) => setTimeout(resolve, pollIntervalMs));
      if (Date.now() >= deadline) break;
      let thread: Thread<TStateType>;
      try {
        thread = await this.fetch<Thread<TStateType>>(`/threads/${threadId}`);
      } catch {
        // The pause request is durable; a transient status read must not turn
        // a successful pause into a client-side error or restart the stream.
        return latest;
      }
      if (thread.runControl?.executionId !== runId || !thread.runControl) return latest;
      latest = thread.runControl;
    }
    return latest;
  }

  /** Continue a saved pause as a new execution attempt; join the returned run. */
  async resume(threadId: string, runId: string, pauseId: string): Promise<Run> {
    return this.fetch(`/threads/${threadId}/runs/${runId}/resume`, {
      method: "POST",
      json: { pauseId },
    });
  }

  /**
   * Block until a run is done.
   *
   * @param threadId The ID of the thread.
   * @param runId The ID of the run.
   * @returns
   */
  async join(
    threadId: string,
    runId: string,
    options?: { signal?: AbortSignal }
  ): Promise<TStateType> {
    return this.fetch<TStateType>(`/threads/${threadId}/runs/${runId}/join`, {
      timeoutMs: null,
      signal: options?.signal,
    });
  }

  /**
   * Stream output from a run in real-time, until the run is done.
   *
   * @param threadId The ID of the thread. Can be set to `null` | `undefined` for stateless runs.
   * @param runId The ID of the run.
   * @param options Additional options for controlling the stream behavior:
   *   - signal: An AbortSignal that can be used to cancel the stream request
   *   - lastEventId: The ID of the last event received. Can be used to reconnect to a stream without losing events.
   *   - cancelOnDisconnect: When true, automatically cancels the run if the client disconnects from the stream
   *   - streamMode: Controls what types of events to receive from the stream (can be a single mode or array of modes)
   *        Must be a subset of the stream modes passed when creating the run. Background runs default to having the union of all
   *        stream modes enabled.
   * @returns An async generator yielding stream parts.
   */
  async *joinStream(
    threadId: string | undefined | null,
    runId: string,
    options?:
      | {
          signal?: AbortSignal;
          cancelOnDisconnect?: boolean;
          lastEventId?: string;
          /** Restore display state when the retained event prefix has been trimmed. */
          displaySnapshot?: boolean;
          streamMode?: StreamMode | StreamMode[];
        }
      | AbortSignal
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ): AsyncGenerator<{ id?: string; event: StreamEvent; data: any }> {
    const opts =
      typeof options === "object" &&
      options != null &&
      options instanceof AbortSignal
        ? { signal: options }
        : options;

    const [url, preparedInit] = this.prepareFetchOptions(
      threadId != null
        ? `/threads/${threadId}/runs/${runId}/stream`
        : `/runs/${runId}/stream`,
      {
        method: "GET",
        timeoutMs: null,
        signal: opts?.signal,
        headers: {
          ...(opts?.lastEventId ? { "Last-Event-ID": opts.lastEventId } : {}),
          ...(opts?.displaySnapshot ? { "X-Xpert-Display-Snapshot": "1" } : {}),
        },
        params: {
          cancel_on_disconnect: opts?.cancelOnDisconnect ? "1" : "0",
          stream_mode: opts?.streamMode,
        },
      }
    );

    const init =
      this.onRequest != null
        ? await this.onRequest(url, preparedInit)
        : preparedInit;
    const response = await this.asyncCaller.fetch(url, init);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const stream: ReadableStream<{ event: string; data: any }> = (
      response.body || new ReadableStream({ start: (ctrl) => ctrl.close() })
    )
      .pipeThrough(BytesLineDecoder())
      .pipeThrough(SSEDecoder());

    yield* IterableReadableStream.fromReadableStream(stream);
  }

  /**
   * Delete a run.
   *
   * @param threadId The ID of the thread.
   * @param runId The ID of the run.
   * @returns
   */
  async delete(threadId: string, runId: string): Promise<void> {
    return this.fetch<void>(`/threads/${threadId}/runs/${runId}`, {
      method: "DELETE",
    });
  }
}

interface APIItem {
  namespace: string[];
  key: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  value: Record<string, any>;
  created_at: string;
  updated_at: string;
}
interface APISearchItemsResponse {
  items: APIItem[];
}

export class StoreClient extends BaseClient {
  /**
   * Store or update an item.
   *
   * @param namespace A list of strings representing the namespace path.
   * @param key The unique identifier for the item within the namespace.
   * @param value A dictionary containing the item's data.
   * @param options.index Controls search indexing - null (use defaults), false (disable), or list of field paths to index.
   * @param options.ttl Optional time-to-live in minutes for the item, or null for no expiration.
   * @returns Promise<void>
   *
   * @example
   * ```typescript
   * await client.store.putItem(
   *   ["documents", "user123"],
   *   "item456",
   *   { title: "My Document", content: "Hello World" },
   *   { ttl: 60 } // expires in 60 minutes
   * );
   * ```
   */
  async putItem(
    namespace: string[],
    key: string,
    value: Record<string, unknown>,
    options?: {
      index?: false | string[] | null;
      ttl?: number | null;
    }
  ): Promise<void> {
    namespace.forEach((label) => {
      if (label.includes(".")) {
        throw new Error(
          `Invalid namespace label '${label}'. Namespace labels cannot contain periods ('.')`
        );
      }
    });

    const payload = {
      namespace,
      key,
      value,
      index: options?.index,
      ttl: options?.ttl,
    };

    return this.fetch<void>("/store/items", {
      method: "PUT",
      json: payload,
    });
  }

  /**
   * Retrieve a single item.
   *
   * @param namespace A list of strings representing the namespace path.
   * @param key The unique identifier for the item.
   * @param options.refreshTtl Whether to refresh the TTL on this read operation. If null, uses the store's default behavior.
   * @returns Promise<Item>
   *
   * @example
   * ```typescript
   * const item = await client.store.getItem(
   *   ["documents", "user123"],
   *   "item456",
   *   { refreshTtl: true }
   * );
   * console.log(item);
   * // {
   * //   namespace: ["documents", "user123"],
   * //   key: "item456",
   * //   value: { title: "My Document", content: "Hello World" },
   * //   createdAt: "2024-07-30T12:00:00Z",
   * //   updatedAt: "2024-07-30T12:00:00Z"
   * // }
   * ```
   */
  async getItem(
    namespace: string[],
    key: string,
    options?: {
      refreshTtl?: boolean | null;
    }
  ): Promise<Item | null> {
    namespace.forEach((label) => {
      if (label.includes(".")) {
        throw new Error(
          `Invalid namespace label '${label}'. Namespace labels cannot contain periods ('.')`
        );
      }
    });

    const params: Record<string, unknown> = {
      namespace: namespace.join("."),
      key,
    };

    if (options?.refreshTtl !== undefined) {
      params.refresh_ttl = options.refreshTtl;
    }

    const response = await this.fetch<APIItem>("/store/items", {
      params,
    });

    return response
      ? {
          ...response,
          createdAt: response.created_at,
          updatedAt: response.updated_at,
        }
      : null;
  }

  /**
   * Delete an item.
   *
   * @param namespace A list of strings representing the namespace path.
   * @param key The unique identifier for the item.
   * @returns Promise<void>
   */
  async deleteItem(namespace: string[], key: string): Promise<void> {
    namespace.forEach((label) => {
      if (label.includes(".")) {
        throw new Error(
          `Invalid namespace label '${label}'. Namespace labels cannot contain periods ('.')`
        );
      }
    });

    return this.fetch<void>("/store/items", {
      method: "DELETE",
      json: { namespace, key },
    });
  }

  /**
   * Search for items within a namespace prefix.
   *
   * @param namespacePrefix List of strings representing the namespace prefix.
   * @param options.filter Optional dictionary of key-value pairs to filter results.
   * @param options.limit Maximum number of items to return (default is 10).
   * @param options.offset Number of items to skip before returning results (default is 0).
   * @param options.query Optional search query.
   * @param options.refreshTtl Whether to refresh the TTL on items returned by this search. If null, uses the store's default behavior.
   * @returns Promise<SearchItemsResponse>
   *
   * @example
   * ```typescript
   * const results = await client.store.searchItems(
   *   ["documents"],
   *   {
   *     filter: { author: "John Doe" },
   *     limit: 5,
   *     refreshTtl: true
   *   }
   * );
   * console.log(results);
   * // {
   * //   items: [
   * //     {
   * //       namespace: ["documents", "user123"],
   * //       key: "item789",
   * //       value: { title: "Another Document", author: "John Doe" },
   * //       createdAt: "2024-07-30T12:00:00Z",
   * //       updatedAt: "2024-07-30T12:00:00Z"
   * //     },
   * //     // ... additional items ...
   * //   ]
   * // }
   * ```
   */
  async searchItems(
    namespacePrefix: string[],
    options?: {
      filter?: Record<string, unknown>;
      limit?: number;
      offset?: number;
      query?: string;
      refreshTtl?: boolean | null;
    }
  ): Promise<SearchItemsResponse> {
    const payload = {
      namespace_prefix: namespacePrefix,
      filter: options?.filter,
      limit: options?.limit ?? 10,
      offset: options?.offset ?? 0,
      query: options?.query,
      refresh_ttl: options?.refreshTtl,
    };

    const response = await this.fetch<APISearchItemsResponse>(
      "/store/items/search",
      {
        method: "POST",
        json: payload,
      }
    );
    return {
      items: response.items.map((item) => ({
        ...item,
        createdAt: item.created_at,
        updatedAt: item.updated_at,
      })),
    };
  }

  /**
   * List namespaces with optional match conditions.
   *
   * @param options.prefix Optional list of strings representing the prefix to filter namespaces.
   * @param options.suffix Optional list of strings representing the suffix to filter namespaces.
   * @param options.maxDepth Optional integer specifying the maximum depth of namespaces to return.
   * @param options.limit Maximum number of namespaces to return (default is 100).
   * @param options.offset Number of namespaces to skip before returning results (default is 0).
   * @returns Promise<ListNamespaceResponse>
   */
  async listNamespaces(options?: {
    prefix?: string[];
    suffix?: string[];
    maxDepth?: number;
    limit?: number;
    offset?: number;
  }): Promise<ListNamespaceResponse> {
    const payload = {
      prefix: options?.prefix,
      suffix: options?.suffix,
      max_depth: options?.maxDepth,
      limit: options?.limit ?? 100,
      offset: options?.offset ?? 0,
    };

    return this.fetch<ListNamespaceResponse>("/store/namespaces", {
      method: "POST",
      json: payload,
    });
  }
}

class UiClient extends BaseClient {
  private static promiseCache: Record<string, Promise<unknown> | undefined> =
    {};

  private static getOrCached<T>(key: string, fn: () => Promise<T>): Promise<T> {
    if (UiClient.promiseCache[key] != null) {
      return UiClient.promiseCache[key] as Promise<T>;
    }

    const promise = fn();
    UiClient.promiseCache[key] = promise;
    return promise;
  }

  async getComponent(assistantId: string, agentName: string): Promise<string> {
    return UiClient.getOrCached(
      `${this.apiUrl}-${assistantId}-${agentName}`,
      () =>
        this.fetchText(`/ui/${assistantId}`, {
          headers: {
            Accept: "text/html",
            "Content-Type": "application/json",
          },
          method: "POST",
          json: { name: agentName },
        })
    );
  }
}

export class Client<
  TStateType = DefaultValues,
  TUpdateType = TStateType,
  TCustomEventType = unknown
> {
  /** Enables negotiation of separated run transcripts with compatible servers. */
  static readonly supportsAgentTranscript = true;

  /**
   * The client for interacting with assistants.
   */
  public assistants: AssistantsClient;

  /**
   * The client for interacting with threads.
   */
  public threads: ThreadsClient<TStateType, TUpdateType>;

  /**
   * The client for interacting with runs.
   */
  public runs: RunsClient<TStateType, TUpdateType, TCustomEventType>;

  /**
   * The client for interacting with cron runs.
   */
  public crons: CronsClient;

  /**
   * The client for interacting with the KV store.
   */
  public store: StoreClient;

  /**
   * The client for interacting with contexts (files, etc.).
   */
  public contexts: ContextsClient;

  /**
   * The client for interacting with knowledgebases.
   */
  public knowledges: KnowledgesClient;

  /**
   * The client for interacting with conversations.
   */
  public conversations: ConversationsClient;

  /**
   * The client for interacting with sandbox runtime resources.
   */
  public sandbox: SandboxClient;

  public workbench: WorkbenchClient;
  public content: ContentClient;
  public groups: GroupsClient;
  public resourceCards: ResourceCardsClient;

  /**
   * The client for Xpert extension views and their workspace-file grants.
   */
  public viewHosts: ViewHostsClient;

  /**
   * The client for projects available to the current Xpert user.
   */
  public projects: ProjectsClient;

  /**
   * The client for Xpert-specific workspace resources.
   */
  public xperts: XpertsClient;

  /**
   * The client for workspaces available to the current Xpert user.
   */
  public workspaces: WorkspacesClient;

  /**
   * The client for scoped Connector definitions and authorizations.
   */
  public connectors: ConnectorsClient;

  /**
   * The client for MCP publications and MCP App runtime operations.
   */
  public mcp: McpClient;

  /**
   * The client for interacting with the UI.
   * @internal Used by LoadExternalComponent and the API might change in the future.
   */
  public "~ui": UiClient;

  /**
   * @internal Used to obtain a stable key representing the client.
   */
  private "~configHash": string | undefined;

  private readonly config: ClientConfig;

  /** Original Workbench APIs with group-scoped authorization and the same view protocol. */
  forGroupWorkbench(groupId: string): Client<TStateType> {
    if (!this.config.apiUrl) throw new Error("Group Workbench requires apiUrl");
    const client = new Client<TStateType>({
      ...this.config,
      apiUrl: `${this.config.apiUrl.replace(/\/+$/, "")}/groups/${encodeURIComponent(groupId)}/workbench`,
    });
    client.groups = this.groups;
    client.resourceCards = this.resourceCards;
    // Native resources use the original authenticated API; only Views use the group namespace.
    client.workbench = this.workbench;
    client.content = this.content;
    client.viewHosts = new ViewHostsClient({ ...this.config, apiUrl: client.config.apiUrl }, this.config.apiUrl);
    return client;
  }

  /** Existing Composer APIs, constrained to one authorized group member. */
  forGroupComposer(groupId: string, participantId: string): Client {
    if (!this.config.apiUrl) throw new Error("Group Composer requires apiUrl");
    return new Client({
      ...this.config,
      apiUrl: `${this.config.apiUrl.replace(/\/+$/, "")}/groups/${encodeURIComponent(groupId)}/members/${encodeURIComponent(participantId)}/composer`,
    });
  }

  constructor(config?: ClientConfig) {
    this.config = config ?? {};
    this["~configHash"] = (() =>
      JSON.stringify({
        apiUrl: config?.apiUrl,
        apiKey: config?.apiKey,
        timeoutMs: config?.timeoutMs,
        defaultHeaders: config?.defaultHeaders,

        maxConcurrency: config?.callerOptions?.maxConcurrency,
        maxRetries: config?.callerOptions?.maxRetries,

        callbacks: {
          onFailedResponseHook:
            config?.callerOptions?.onFailedResponseHook != null,
          onRequest: config?.onRequest != null,
          fetch: config?.callerOptions?.fetch != null,
        },
      }))();

    this.assistants = new AssistantsClient(config);
    this.threads = new ThreadsClient(config);
    this.runs = new RunsClient(config);
    this.crons = new CronsClient(config);
    this.store = new StoreClient(config);
    this.contexts = new ContextsClient(config);
    this.knowledges = new KnowledgesClient(config);
    this.conversations = new ConversationsClient(config);
    this.sandbox = new SandboxClient(config);
    this.workbench = new WorkbenchClient(new WorkbenchTransportClient(config));
    this.content = new ContentClient(new WorkbenchTransportClient(config));
    this.groups = new GroupsClient(new GroupsTransportClient(config));
    this.resourceCards = new ResourceCardsClient(config);
    this.viewHosts = new ViewHostsClient(config);
    this.projects = new ProjectsClient(config);
    this.xperts = new XpertsClient(config);
    this.workspaces = new WorkspacesClient(config);
    this.connectors = new ConnectorsClient(config);
    this.mcp = new McpClient(new McpTransportClient(config));
    this["~ui"] = new UiClient(config);
  }
}

class McpTransportClient extends BaseClient {
  constructor(config?: ClientConfig) {
    super({ ...config, apiUrl: deriveMcpApiUrl(config?.apiUrl) });
  }

  request<T>(path: string, options?: McpTransportRequestOptions): Promise<T> {
    return this.fetch<T>(path, options);
  }
}

function workspaceFileListParams(options: XpertWorkspaceFileListOptions) {
  return {
    path: options.path,
    deepth: options.depth,
  };
}

// A lost response may follow a committed project. Never replay a confirmation.
class ProjectWrites extends BaseClient {
  create(input: XpertProjectCreateInput, options: { entryXpertId: string; viewKey?: string; signal?: AbortSignal }) {
    const { entryXpertId, viewKey, signal } = options;
    return this.fetch<XpertProject>("", { method: "POST", json: input, params: { entryXpertId, viewKey }, signal });
  }

  submit<T>(path: string, input: ProjectSetupCreateInput | ProjectSetupApplyInput, signal?: AbortSignal) {
    return this.fetch<T>(path, { method: "POST", json: input, signal });
  }
}

export class ProjectsClient extends BaseClient {
  private readonly writes: ProjectWrites;

  constructor(config?: ClientConfig) {
    const apiUrl = deriveXpertApiUrl(config?.apiUrl, "ai/projects");
    super({ ...config, apiUrl });
    this.writes = new ProjectWrites({
      ...config,
      apiUrl,
      callerOptions: { ...config?.callerOptions, maxRetries: 0 },
    });
  }

  async list(
    options: XpertProjectListOptions
  ): Promise<Pagination<XpertProject>> {
    return this.fetch<Pagination<XpertProject>>("/available", {
      params: {
        xpertId: options.xpertId,
        ...(options.groupProjectUsage ? { groupProjectUsage: options.groupProjectUsage } : {}),
        ...(options.applicationKey ? { applicationKey: options.applicationKey } : {}),
        ...(options.projectTypeKey ? { projectTypeKey: options.projectTypeKey } : {}),
        ...(options.search ? { search: options.search } : {}),
        ...(options.unclassified ? { unclassified: true } : {}),
        status: options.status ?? "active",
        skip: options.skip ?? 0,
        take: options.take ?? 100,
      },
      signal: options.signal,
    });
  }

  /** Read the current public project's approved history without joining the project. */
  listPublicConversations(projectId: string, options?: ReadRequestOptions): Promise<PublicProjectHistory> {
    return this.fetch<PublicProjectHistory>(`/${encodeURIComponent(projectId)}/public-conversations`, {
      signal: options?.signal,
    });
  }

  /** Read passive messages. This endpoint grants no live thread or tool access. */
  getPublicConversation(
    projectId: string,
    conversationId: string,
    options?: ReadRequestOptions,
  ): Promise<PublicProjectTranscript> {
    return this.fetch<PublicProjectTranscript>(
      `/${encodeURIComponent(projectId)}/public-conversations/${encodeURIComponent(conversationId)}/messages`,
      { signal: options?.signal },
    );
  }

  /** Create a Project using the current interactive user's permissions. */
  async create(
    input: XpertProjectCreateInput,
    options: { signal?: AbortSignal; entryXpertId?: string; viewKey?: string } = {},
  ): Promise<XpertProject> {
    // Interactive confirmations carry their Assistant scope and must never be replayed.
    if (options.entryXpertId !== undefined) {
      return this.writes.create(input, { ...options, entryXpertId: options.entryXpertId });
    }
    return this.fetch<XpertProject>("", {
      method: "POST",
      json: input,
      signal: options.signal,
    });
  }

  async previewSetup(input: ProjectSetupNewPreviewInput, options?: { signal?: AbortSignal }): Promise<ProjectSetupPreview> {
    return this.fetch<ProjectSetupPreview>("/pipeline-setup/preview", { method: "POST", json: input, signal: options?.signal });
  }

  async createWithSetup(input: ProjectSetupCreateInput, options?: { signal?: AbortSignal }): Promise<ProjectSetupCreateResult> {
    return this.writes.submit<ProjectSetupCreateResult>("/pipeline-setup/create", input, options?.signal);
  }

  async previewExistingSetup(projectId: string, input: ProjectSetupPreviewInput, options?: { signal?: AbortSignal }): Promise<ProjectSetupPreview> {
    return this.fetch<ProjectSetupPreview>(`/${encodeURIComponent(projectId)}/pipeline-setup/preview`, { method: "POST", json: input, signal: options?.signal });
  }

  async applySetup(projectId: string, input: ProjectSetupApplyInput, options?: { signal?: AbortSignal }): Promise<ProjectSetupResult> {
    return this.writes.submit<ProjectSetupResult>(`/${encodeURIComponent(projectId)}/pipeline-setup/apply`, input, options?.signal);
  }

  async getSetupBinding(projectId: string, bindingId: string, options?: { signal?: AbortSignal }): Promise<ProjectPipelineSavedConfiguration> {
    return this.fetch<ProjectPipelineSavedConfiguration>(`/${encodeURIComponent(projectId)}/pipelines/configurations/${encodeURIComponent(bindingId)}`, { params: { protocol: 3 }, signal: options?.signal });
  }

  async types(options: { xpertId?: string; purpose?: "creation"; signal?: AbortSignal } = {}): Promise<XpertProjectTypeCatalog> {
    const { xpertId, purpose, signal } = options;
    return this.fetch<XpertProjectTypeCatalog>("/types", { params: { xpertId, purpose }, signal });
  }

  async assistants({ xpertId, viewKey, signal }: { xpertId: string; viewKey?: string; signal?: AbortSignal }) {
    return this.fetch<ProjectCreationTeam>("/assistants", { params: { xpertId, viewKey }, signal });
  }

  async typeEntry(type: XpertProjectTypeRef, options: { projectId?: string; xpertId?: string; signal?: AbortSignal } = {}): Promise<XpertProjectEntry> {
    return this.fetch<XpertProjectEntry>("/type-entry", { params: { ...type, projectId: options.projectId, xpertId: options.xpertId }, signal: options.signal });
  }

  async get(
    projectId: string,
    options?: { signal?: AbortSignal }
  ): Promise<XpertProject> {
    return this.fetch<XpertProject>(`/${encodeURIComponent(projectId)}`, {
      signal: options?.signal,
    });
  }

  async listFiles(
    projectId: string,
    options: XpertWorkspaceFileListOptions = {}
  ): Promise<XpertWorkspaceFile[]> {
    return this.fetch<XpertWorkspaceFile[]>(
      `/${encodeURIComponent(projectId)}/files`,
      {
        params: workspaceFileListParams(options),
        signal: options.signal,
      }
    );
  }
}

export class XpertsClient extends BaseClient {

  async listWorkspaceFiles(
    xpertId: string,
    options: XpertWorkspaceFileListOptions = {}
  ): Promise<XpertWorkspaceFile[]> {
    return this.fetch<XpertWorkspaceFile[]>(
      `/assistants/${encodeURIComponent(xpertId)}/workspace/files`,
      {
        params: workspaceFileListParams(options),
        signal: options.signal,
      }
    );
  }
}

export class WorkspacesClient extends BaseClient {
  constructor(config?: ClientConfig) {
    super({
      ...config,
      apiUrl: deriveXpertApiUrl(config?.apiUrl, "xpert-workspace"),
    });
  }

  async getDefault(
    options: XpertWorkspaceDefaultOptions = {}
  ): Promise<XpertWorkspace | null> {
    return this.fetch<XpertWorkspace | null>("/my/default", {
      params: options.purpose ? { purpose: options.purpose } : undefined,
      signal: options.signal,
    });
  }
}

class ConnectorRuntimeClient extends BaseClient {
  options(
    assistantId: string,
    options?: { projectId?: string; includeWorkspace?: boolean; signal?: AbortSignal }
  ): Promise<ConnectorRuntimeOptionsResponse> {
    return this.fetch(`/assistants/${encodeURIComponent(assistantId)}/connectors`, {
      params: {
        projectId: options?.projectId,
        includeWorkspace: options?.includeWorkspace ? "true" : undefined,
      },
      signal: options?.signal,
    });
  }

  status(
    assistantId: string,
    bindingId: string,
    options?: { signal?: AbortSignal }
  ): Promise<ConnectorRuntimeStatus> {
    return this.fetch(
      `/assistants/${encodeURIComponent(assistantId)}/connectors/${encodeURIComponent(bindingId)}/status`,
      { signal: options?.signal }
    );
  }
}

export class ConnectorsClient extends BaseClient {
  private readonly runtimeClient: ConnectorRuntimeClient;

  constructor(config?: ClientConfig) {
    super({
      ...config,
      apiUrl: deriveXpertApiUrl(config?.apiUrl, "connector"),
    });
    const apiUrl = config?.apiUrl?.replace(/\/+$/, "");
    this.runtimeClient = new ConnectorRuntimeClient({
      ...config,
      apiUrl: apiUrl?.endsWith("/api/connector")
        ? `${apiUrl.slice(0, -"/api/connector".length)}/api/ai`
        : apiUrl,
    });
  }

  /** Read Assistant-authorized connections; requires the Assistant Connector API. */
  async runtimeOptions(
    xpertId: string,
    options?: { projectId?: string; includeWorkspace?: boolean; signal?: AbortSignal }
  ): Promise<ConnectorRuntimeOptionsResponse> {
    return this.runtimeClient.options(xpertId, options);
  }

  /** Read readiness without starting OAuth or returning account credentials. */
  async runtimeStatus(
    assistantId: string,
    bindingId: string,
    options?: { signal?: AbortSignal }
  ): Promise<ConnectorRuntimeStatus> {
    return this.runtimeClient.status(assistantId, bindingId, options);
  }

  async listBindings(
    scope: ConnectorScope,
    options?: { signal?: AbortSignal }
  ): Promise<ConnectorBinding[]> {
    return this.fetch<ConnectorBinding[]>("/bindings", {
      params: connectorScopeParams(scope),
      signal: options?.signal,
    });
  }

  async definitions(
    scope: ConnectorScope,
    options?: { signal?: AbortSignal }
  ): Promise<ConnectorStrategyDefinition[]> {
    return this.fetch<ConnectorStrategyDefinition[]>("/definitions", {
      params: connectorScopeParams(scope),
      signal: options?.signal,
    });
  }

  async createBinding(
    input: ConnectorBindingCreateRequest,
    options?: { signal?: AbortSignal }
  ): Promise<ConnectorBinding> {
    return this.fetch<ConnectorBinding>("/bindings", {
      method: "POST",
      json: input,
      signal: options?.signal,
    });
  }

  async deleteBinding(
    bindingId: string,
    options?: { signal?: AbortSignal }
  ): Promise<void> {
    await this.fetch<void>(`/bindings/${encodeURIComponent(bindingId)}`, {
      method: "DELETE",
      signal: options?.signal,
    });
  }

  async connect(
    bindingId: string,
    input: ConnectorConnectRequest,
    options?: { signal?: AbortSignal }
  ): Promise<ConnectorConnectResponse> {
    return this.fetch<ConnectorConnectResponse>(
      `/bindings/${encodeURIComponent(bindingId)}/connect`,
      {
        method: "POST",
        credentials: "include",
        json: input,
        signal: options?.signal,
      }
    );
  }

  async authorizationStatus(
    bindingId: string,
    options?: { xpertId?: string; signal?: AbortSignal }
  ): Promise<ConnectorOAuthStatusResponse> {
    return this.fetch<ConnectorOAuthStatusResponse>(
      `/bindings/${encodeURIComponent(bindingId)}/authorization-status`,
      {
        params: options?.xpertId ? { xpertId: options.xpertId } : undefined,
        signal: options?.signal,
      }
    );
  }

  async consent(
    bindingId: string,
    input: ConnectorConsentRequest = {},
    options?: { signal?: AbortSignal }
  ): Promise<ConnectorBinding> {
    return this.fetch<ConnectorBinding>(
      `/bindings/${encodeURIComponent(bindingId)}/consent`,
      {
        method: "POST",
        json: input,
        signal: options?.signal,
      }
    );
  }

  async disconnectPersonalAccount(
    accountId: string,
    options?: { signal?: AbortSignal }
  ): Promise<void> {
    await this.fetch<void>(
      `/personal-accounts/${encodeURIComponent(accountId)}`,
      {
        method: "DELETE",
        signal: options?.signal,
      }
    );
  }

  async listPersonalAccounts(options?: {
    signal?: AbortSignal;
  }): Promise<ConnectorPersonalAccountInstance[]> {
    return this.fetch<ConnectorPersonalAccountInstance[]>(
      "/personal-accounts",
      {
        signal: options?.signal,
      }
    );
  }
}

function connectorScopeParams(scope: ConnectorScope) {
  return scope.type === "project"
    ? { scopeType: scope.type, scopeId: scope.projectId }
    : { scopeType: scope.type, scopeId: scope.workspaceId };
}

/**
 * @internal Used to obtain a stable key representing the client.
 */
export function getClientConfigHash(client: Client): string | undefined {
  return client["~configHash"];
}


export class ContextsClient extends BaseClient {
  async uploadFile<TResponse = unknown>(
    file: Blob | BufferSource | string,
    options?: { filename?: string }
  ): Promise<TResponse> {
    if (typeof FormData === "undefined" || typeof Blob === "undefined") {
      throw new Error(
        "File uploads require FormData and Blob support in the current environment."
      );
    }

    const isBlob = file instanceof Blob;
    const blob = isBlob ? file : new Blob([file]);

    let filename = options?.filename;
    if (
      filename == null &&
      typeof File !== "undefined" &&
      isBlob &&
      file instanceof File
    ) {
      filename = file.name;
    }
    if (filename == null || filename.trim() === "") {
      filename = "upload";
    }

    const formData = new FormData();
    formData.append("file", blob, filename);

    return this.fetch<TResponse>("/contexts/file", {
      method: "POST",
      body: formData,
    });
  }

  async deleteFile(id: string): Promise<void> {
    await this.fetch<void>(`/contexts/file/${id}`, {
      method: "DELETE",
    });
  }
}

export class KnowledgesClient extends BaseClient {
  async create(payload: Partial<Knowledgebase>): Promise<Knowledgebase> {
    return this.fetch<Knowledgebase>(`/knowledges`, {
      method: "POST",
      json: payload,
    });
  }
}

type SandboxServiceRequestOptions = {
  organizationId?: string;
  signal?: AbortSignal;
};

type SandboxServiceLogsOptions = SandboxServiceRequestOptions & {
  tail?: number;
};

function encodeSandboxPathSegment(value: string): string {
  return encodeURIComponent(value);
}

function normalizeSandboxProxyPath(path?: string): string {
  if (!path || path === "/") return "/";
  return path.startsWith("/") ? path : `/${path}`;
}

/** Reuses the SDK transport and credentials for Assistant-authorized services. */
class SandboxRuntimeClient extends BaseClient {
  request<T>(
    path: string,
    options: RequestInit & {
      json?: SandboxManagedServiceStartInput;
      params?: { organizationId?: string; tail?: number };
      signal?: AbortSignal;
    }
  ): Promise<T> {
    return this.fetch<T>(`/sandbox${path}`, options);
  }
}

export class SandboxClient extends BaseClient {
  private readonly runtimeClient: SandboxRuntimeClient;

  constructor(config?: ClientConfig) {
    super({
      ...config,
      apiUrl: deriveSandboxApiUrl(config?.apiUrl),
    });
    const apiUrl = config?.apiUrl?.replace(/\/+$/, "");
    // Thread operations use Assistant authorization; conversation management
    // and cookie-protected previews keep the platform sandbox API.
    this.runtimeClient = new SandboxRuntimeClient({
      ...config,
      apiUrl: apiUrl?.endsWith("/api/sandbox")
        ? `${apiUrl.slice(0, -"/api/sandbox".length)}/api/ai`
        : apiUrl,
    });
  }

  async listConversationServices(
    conversationId: string,
    options?: SandboxServiceRequestOptions
  ): Promise<SandboxManagedService[]> {
    return this.fetch<SandboxManagedService[]>(
      `/conversations/${encodeSandboxPathSegment(conversationId)}/services`,
      {
        params: { organizationId: options?.organizationId },
        signal: options?.signal,
      }
    );
  }

  async listThreadServices(
    threadId: string,
    options?: SandboxServiceRequestOptions
  ): Promise<SandboxManagedService[]> {
    return this.runtimeClient.request<SandboxManagedService[]>(
      `/threads/${encodeSandboxPathSegment(threadId)}/services`,
      {
        params: { organizationId: options?.organizationId },
        signal: options?.signal,
      }
    );
  }

  async getConversationService(
    conversationId: string,
    serviceId: string,
    options?: SandboxServiceRequestOptions
  ): Promise<SandboxManagedService> {
    return this.fetch<SandboxManagedService>(
      `/conversations/${encodeSandboxPathSegment(conversationId)}/services/${encodeSandboxPathSegment(serviceId)}`,
      {
        params: { organizationId: options?.organizationId },
        signal: options?.signal,
      }
    );
  }

  async getThreadService(
    threadId: string,
    serviceId: string,
    options?: SandboxServiceRequestOptions
  ): Promise<SandboxManagedService> {
    return this.runtimeClient.request<SandboxManagedService>(
      `/threads/${encodeSandboxPathSegment(threadId)}/services/${encodeSandboxPathSegment(serviceId)}`,
      {
        params: { organizationId: options?.organizationId },
        signal: options?.signal,
      }
    );
  }

  async startConversationService(
    conversationId: string,
    input: SandboxManagedServiceStartInput,
    options?: SandboxServiceRequestOptions
  ): Promise<SandboxManagedService> {
    return this.fetch<SandboxManagedService>(
      `/conversations/${encodeSandboxPathSegment(conversationId)}/services/start`,
      {
        method: "POST",
        json: input,
        params: { organizationId: options?.organizationId },
        signal: options?.signal,
      }
    );
  }

  async startThreadService(
    threadId: string,
    input: SandboxManagedServiceStartInput,
    options?: SandboxServiceRequestOptions
  ): Promise<SandboxManagedService> {
    return this.runtimeClient.request<SandboxManagedService>(
      `/threads/${encodeSandboxPathSegment(threadId)}/services/start`,
      {
        method: "POST",
        json: input,
        params: { organizationId: options?.organizationId },
        signal: options?.signal,
      }
    );
  }

  async getConversationServiceLogs(
    conversationId: string,
    serviceId: string,
    options?: SandboxServiceLogsOptions
  ): Promise<SandboxManagedServiceLogs> {
    return this.fetch<SandboxManagedServiceLogs>(
      `/conversations/${encodeSandboxPathSegment(conversationId)}/services/${encodeSandboxPathSegment(serviceId)}/logs`,
      {
        params: {
          organizationId: options?.organizationId,
          tail: options?.tail,
        },
        signal: options?.signal,
      }
    );
  }

  async getThreadServiceLogs(
    threadId: string,
    serviceId: string,
    options?: SandboxServiceLogsOptions
  ): Promise<SandboxManagedServiceLogs> {
    return this.runtimeClient.request<SandboxManagedServiceLogs>(
      `/threads/${encodeSandboxPathSegment(threadId)}/services/${encodeSandboxPathSegment(serviceId)}/logs`,
      {
        params: {
          organizationId: options?.organizationId,
          tail: options?.tail,
        },
        signal: options?.signal,
      }
    );
  }

  async stopConversationService(
    conversationId: string,
    serviceId: string,
    options?: SandboxServiceRequestOptions
  ): Promise<SandboxManagedService> {
    return this.fetch<SandboxManagedService>(
      `/conversations/${encodeSandboxPathSegment(conversationId)}/services/${encodeSandboxPathSegment(serviceId)}/stop`,
      {
        method: "POST",
        params: { organizationId: options?.organizationId },
        signal: options?.signal,
      }
    );
  }

  async stopThreadService(
    threadId: string,
    serviceId: string,
    options?: SandboxServiceRequestOptions
  ): Promise<SandboxManagedService> {
    return this.runtimeClient.request<SandboxManagedService>(
      `/threads/${encodeSandboxPathSegment(threadId)}/services/${encodeSandboxPathSegment(serviceId)}/stop`,
      {
        method: "POST",
        params: { organizationId: options?.organizationId },
        signal: options?.signal,
      }
    );
  }

  async restartConversationService(
    conversationId: string,
    serviceId: string,
    options?: SandboxServiceRequestOptions
  ): Promise<SandboxManagedService> {
    return this.fetch<SandboxManagedService>(
      `/conversations/${encodeSandboxPathSegment(conversationId)}/services/${encodeSandboxPathSegment(serviceId)}/restart`,
      {
        method: "POST",
        params: { organizationId: options?.organizationId },
        signal: options?.signal,
      }
    );
  }

  async restartThreadService(
    threadId: string,
    serviceId: string,
    options?: SandboxServiceRequestOptions
  ): Promise<SandboxManagedService> {
    return this.runtimeClient.request<SandboxManagedService>(
      `/threads/${encodeSandboxPathSegment(threadId)}/services/${encodeSandboxPathSegment(serviceId)}/restart`,
      {
        method: "POST",
        params: { organizationId: options?.organizationId },
        signal: options?.signal,
      }
    );
  }

  async createConversationServicePreviewSession(
    conversationId: string,
    serviceId: string,
    options?: SandboxServiceRequestOptions
  ): Promise<SandboxManagedServicePreviewSession> {
    return this.fetch<SandboxManagedServicePreviewSession>(
      `/conversations/${encodeSandboxPathSegment(conversationId)}/services/${encodeSandboxPathSegment(serviceId)}/preview-session`,
      {
        method: "POST",
        params: { organizationId: options?.organizationId },
        signal: options?.signal,
      }
    );
  }

  async createThreadServicePreviewSession(
    threadId: string,
    serviceId: string,
    options?: SandboxServiceRequestOptions
  ): Promise<SandboxManagedServicePreviewSession> {
    return this.runtimeClient.request<SandboxManagedServicePreviewSession>(
      `/threads/${encodeSandboxPathSegment(threadId)}/services/${encodeSandboxPathSegment(serviceId)}/preview-session`,
      {
        method: "POST",
        params: { organizationId: options?.organizationId },
        signal: options?.signal,
      }
    );
  }

  getConversationServiceProxyUrl(
    conversationId: string,
    serviceId: string,
    path?: string
  ): string {
    const normalizedPath = normalizeSandboxProxyPath(path);
    return `${this.apiUrl}/conversations/${encodeSandboxPathSegment(conversationId)}/services/${encodeSandboxPathSegment(serviceId)}/proxy${normalizedPath}`;
  }
}

function encodeViewPathSegment(value: string): string {
  return encodeURIComponent(value);
}

function createViewQueryParams(query: XpertViewQuery): Record<string, unknown> {
  return {
    page: query.page,
    pageSize: query.pageSize,
    cursor: query.cursor,
    search: query.search,
    sortBy: query.sortBy,
    sortDirection: query.sortDirection,
    selectionId: query.selectionId,
    filters: query.filters?.length ? JSON.stringify(query.filters) : undefined,
    parameters:
      query.parameters && Object.keys(query.parameters).length > 0
        ? JSON.stringify(query.parameters)
        : undefined,
  };
}

function createParameterOptionsParams(
  query: XpertViewParameterOptionsQuery
): Record<string, unknown> {
  return {
    search: query.search,
    parameters:
      query.parameters && Object.keys(query.parameters).length > 0
        ? JSON.stringify(query.parameters)
        : undefined,
  };
}

function createViewFile(input: XpertViewFileActionRequest): {
  blob: Blob;
  fileName: string;
} {
  if (typeof Blob === "undefined") {
    throw new Error(
      "View file actions require Blob and FormData support in the current environment."
    );
  }

  const file = input.file;
  const blob =
    file instanceof Blob
      ? file
      : ArrayBuffer.isView(file)
      ? new Blob([
          new Uint8Array(file.buffer, file.byteOffset, file.byteLength).slice()
            .buffer,
        ])
      : new Blob([file]);
  const fileName =
    input.fileName?.trim() ||
    (typeof File !== "undefined" && file instanceof File
      ? file.name
      : "upload.bin");
  return { blob, fileName };
}

/**
 * Internal workspace-file transport used by Client.viewHosts in the trusted host.
 * A view first creates a scoped access session, then requests a grant for each
 * file and purpose (preview or download), and finally reads the granted bytes.
 * The host performs authenticated reads because isolated remote-view iframes
 * cannot reliably use the session cookie themselves. Callers decide how to
 * deliver the returned Blob to the view and revoke the session when it closes
 * or its runtime scope changes.
 */
class WorkspaceViewFilesClient extends BaseClient {
  constructor(config?: ClientConfig, private readonly contentApiUrl?: string) { super(config); }

  async readPreview(
    hostType: XpertViewHostType,
    hostId: string,
    viewKey: string,
    request: XpertViewFilePreviewRequest,
    options?: XpertViewRequestOptions
  ): Promise<XpertViewFilePreviewResult> {
    const [url, init] = this.prepareFetchOptions("/workspace-files/view-sessions/preview", {
      method: "POST",
      json: { hostType, hostId, viewKey, ...request, runtimeScope: options?.runtimeScope },
      headers: createViewRuntimeHeaders(options?.runtimeScope),
      credentials: "omit",
      redirect: "error",
      signal: options?.signal,
    });
    const finalInit = this.onRequest ? await this.onRequest(url, init) : init;
    return readViewFilePreviewResponse(await this.asyncCaller.fetch(url, finalInit));
  }

  /** Create a cookie-backed access session for the view and its runtime scope. */
  createSession(
    hostType: XpertViewHostType,
    hostId: string,
    viewKey: string,
    options?: XpertViewRequestOptions
  ): Promise<XpertViewFileAccessSessionResult> {
    return this.fetch<XpertViewFileAccessSessionResult>("/workspace-files/view-sessions", {
      method: "POST",
      credentials: "include",
      json: { hostType, hostId, viewKey, runtimeScope: options?.runtimeScope },
      headers: createViewRuntimeHeaders(options?.runtimeScope),
      signal: options?.signal,
    });
  }

  /** Request a server-authorized file URL for a specific purpose in the session. */
  createGrant(
    sessionId: string,
    request: XpertViewFileAccessRequest,
    options?: XpertViewRequestOptions
  ): Promise<XpertViewFileAccessGrantResult> {
    return this.fetch<XpertViewFileAccessGrantResult>(
      `/workspace-files/view-sessions/${encodeViewPathSegment(sessionId)}/grants`,
      {
        method: "POST",
        json: request,
        signal: options?.signal,
      }
    );
  }

  /** Revoke the access session when the view closes or changes runtime scope. */
  async revokeSession(
    sessionId: string,
    options?: XpertViewRequestOptions
  ): Promise<void> {
    await this.fetch<{ success: boolean }>(
      `/workspace-files/view-sessions/${encodeViewPathSegment(sessionId)}`,
      {
        method: "DELETE",
        credentials: "include",
        signal: options?.signal,
      }
    );
  }

  /**
   * Read a server-issued grant through the authenticated runtime API, without cookies.
   * Only the configured workspace content service is allowed; redirects are
   * rejected to avoid forwarding credentials to another endpoint. Request hooks
   * and cancellation are preserved, and the response is returned as a Blob.
   */
  async readContent(
    grantUrl: string,
    options?: XpertViewRequestOptions
  ): Promise<Blob> {
    const base = new URL(
      `${deriveXpertApiUrl(this.contentApiUrl ?? this.apiUrl, "workspace-files")}/`
    );
    const route = workspaceFileContentRoute(grantUrl, base);
    const [url, init] = this.prepareFetchOptions(route, {
      credentials: "omit",
      redirect: "error",
      signal: options?.signal,
    });
    const finalInit = this.onRequest ? await this.onRequest(url, init) : init;
    const response = await this.asyncCaller.fetch(url, finalInit);
    return response.blob();
  }
}

export class ViewHostsClient extends BaseClient {
  private workspaceFiles: WorkspaceViewFilesClient;

  constructor(config?: ClientConfig, fileContentApiUrl?: string) {
    super({
      ...config,
      apiUrl: deriveXpertApiUrl(config?.apiUrl, "view-hosts"),
    });
    this.workspaceFiles = new WorkspaceViewFilesClient(config, fileContentApiUrl);
  }

  listSlotViews(
    hostType: XpertViewHostType,
    hostId: string,
    slot: string,
    options?: XpertViewRequestOptions
  ): Promise<XpertExtensionViewManifest[]> {
    return this.fetch<XpertExtensionViewManifest[]>(
      `/${encodeViewPathSegment(hostType)}/${encodeViewPathSegment(
        hostId
      )}/slots/${encodeViewPathSegment(slot)}/views`,
      {
        signal: options?.signal,
        headers: createViewRuntimeHeaders(options?.runtimeScope),
      }
    );
  }

  getLocalDraftBinding(
    hostType: XpertViewHostType,
    hostId: string,
    viewKey: string,
    resourceId: string,
    options?: XpertViewRequestOptions
  ): Promise<XpertViewLocalDraftBinding> {
    return this.fetch<XpertViewLocalDraftBinding>(
      `/${encodeViewPathSegment(hostType)}/${encodeViewPathSegment(hostId)}/views/${encodeViewPathSegment(viewKey)}/local-draft-binding`,
      { params: { resourceId }, signal: options?.signal, headers: createViewRuntimeHeaders(options?.runtimeScope) }
    );
  }

  getManifest(
    hostType: XpertViewHostType,
    hostId: string,
    viewKey: string,
    options?: XpertViewRequestOptions
  ): Promise<XpertExtensionViewManifest> {
    return this.fetch<XpertExtensionViewManifest>(
      `/${encodeViewPathSegment(hostType)}/${encodeViewPathSegment(
        hostId
      )}/views/${encodeViewPathSegment(viewKey)}/manifest`,
      {
        signal: options?.signal,
        headers: createViewRuntimeHeaders(options?.runtimeScope),
      }
    );
  }

  getData<TItem = unknown, TSummary = unknown>(
    hostType: XpertViewHostType,
    hostId: string,
    viewKey: string,
    query: XpertViewQuery = {},
    options?: XpertViewRequestOptions
  ): Promise<XpertViewDataResult<TItem, TSummary>> {
    return this.fetch<XpertViewDataResult<TItem, TSummary>>(
      `/${encodeViewPathSegment(hostType)}/${encodeViewPathSegment(
        hostId
      )}/views/${encodeViewPathSegment(viewKey)}/data`,
      {
        params: createViewQueryParams(query),
        headers: createViewRuntimeHeaders(options?.runtimeScope),
        signal: options?.signal,
      }
    );
  }

  getRemoteComponentEntry(
    hostType: XpertViewHostType,
    hostId: string,
    viewKey: string,
    options?: XpertViewRequestOptions
  ): Promise<string> {
    return this.fetchText(
      `/${encodeViewPathSegment(hostType)}/${encodeViewPathSegment(
        hostId
      )}/views/${encodeViewPathSegment(viewKey)}/remote-component/entry`,
      {
        headers: {
          Accept: "text/html",
          ...createViewRuntimeHeaders(options?.runtimeScope),
        },
        signal: options?.signal,
      }
    );
  }

  getParameterOptions(
    hostType: XpertViewHostType,
    hostId: string,
    viewKey: string,
    parameterKey: string,
    query: XpertViewParameterOptionsQuery = {},
    options?: XpertViewRequestOptions
  ): Promise<XpertViewParameterOptionsResult> {
    return this.fetch<XpertViewParameterOptionsResult>(
      `/${encodeViewPathSegment(hostType)}/${encodeViewPathSegment(
        hostId
      )}/views/${encodeViewPathSegment(
        viewKey
      )}/parameters/${encodeViewPathSegment(parameterKey)}/options`,
      {
        params: createParameterOptionsParams(query),
        headers: createViewRuntimeHeaders(options?.runtimeScope),
        signal: options?.signal,
      }
    );
  }

  executeAction<TData = unknown>(
    hostType: XpertViewHostType,
    hostId: string,
    viewKey: string,
    actionKey: string,
    request: XpertViewActionRequest = {},
    options?: XpertViewRequestOptions
  ): Promise<XpertViewActionResult<TData>> {
    return this.fetch<XpertViewActionResult<TData>>(
      `/${encodeViewPathSegment(hostType)}/${encodeViewPathSegment(
        hostId
      )}/views/${encodeViewPathSegment(
        viewKey
      )}/actions/${encodeViewPathSegment(actionKey)}`,
      {
        method: "POST",
        json: request,
        headers: createViewRuntimeHeaders(options?.runtimeScope),
        signal: options?.signal,
      }
    );
  }

  executeFileAction<TData = unknown>(
    hostType: XpertViewHostType,
    hostId: string,
    viewKey: string,
    actionKey: string,
    request: XpertViewFileActionRequest,
    options?: XpertViewRequestOptions
  ): Promise<XpertViewActionResult<TData>> {
    if (typeof FormData === "undefined") {
      throw new Error(
        "View file actions require Blob and FormData support in the current environment."
      );
    }

    const { blob, fileName } = createViewFile(request);
    const formData = new FormData();
    formData.append("file", blob, fileName);
    if (request.targetId) {
      formData.append("targetId", request.targetId);
    }
    if (request.input) {
      formData.append("input", JSON.stringify(request.input));
    }
    if (request.parameters && Object.keys(request.parameters).length > 0) {
      formData.append("parameters", JSON.stringify(request.parameters));
    }

    return this.fetch<XpertViewActionResult<TData>>(
      `/${encodeViewPathSegment(hostType)}/${encodeViewPathSegment(
        hostId
      )}/views/${encodeViewPathSegment(
        viewKey
      )}/actions/${encodeViewPathSegment(actionKey)}/file`,
      {
        method: "POST",
        body: formData,
        headers: createViewRuntimeHeaders(options?.runtimeScope),
        signal: options?.signal,
      }
    );
  }

  createFileAccessSession(
    hostType: XpertViewHostType,
    hostId: string,
    viewKey: string,
    options?: XpertViewRequestOptions
  ): Promise<XpertViewFileAccessSessionResult> {
    return this.workspaceFiles.createSession(
      hostType,
      hostId,
      viewKey,
      options
    );
  }

  /** Read an authorized image directly; thumbnails do not download the original file. */
  readFilePreview(
    hostType: XpertViewHostType,
    hostId: string,
    viewKey: string,
    request: XpertViewFilePreviewRequest,
    options?: XpertViewRequestOptions
  ): Promise<XpertViewFilePreviewResult> {
    return this.workspaceFiles.readPreview(hostType, hostId, viewKey, request, options);
  }

  createFileAccessGrant(
    sessionId: string,
    request: XpertViewFileAccessRequest,
    options?: XpertViewRequestOptions
  ): Promise<XpertViewFileAccessGrantResult> {
    return this.workspaceFiles.createGrant(sessionId, request, options);
  }

  /** Read a granted file in the trusted host before previewing it in an isolated iframe. */
  readFileAccess(
    grantUrl: string,
    options?: XpertViewRequestOptions
  ): Promise<Blob> {
    return this.workspaceFiles.readContent(grantUrl, options);
  }

  revokeFileAccessSession(
    sessionId: string,
    options?: XpertViewRequestOptions
  ): Promise<void> {
    return this.workspaceFiles.revokeSession(sessionId, options);
  }
}

function createViewRuntimeHeaders(
  scope?: XpertViewRuntimeScopeInput
): Record<string, string> {
  return {
    ...(scope?.projectId ? { "x-xpert-view-project-id": scope.projectId } : {}),
    ...(scope?.conversationId
      ? { "x-xpert-view-conversation-id": scope.conversationId }
      : {}),
  };
}

// Conversations Client
export class ConversationsClient extends BaseClient {
  /** Read one bounded page using the same authenticated conversation transport. */
  async getToolDetail(
    ref: ToolDetailReference,
    options?: ReadRequestOptions & { offset?: number },
  ): Promise<ToolDetailPage> {
    const offset = options?.offset ?? 0;
    if (!Number.isSafeInteger(offset) || offset < 0) {
      throw new Error('Invalid tool detail offset.');
    }
    const { conversationId, id, executionId, toolCallId, phase, sha256 } = ref;
    const page: unknown = await this.fetch(
      `/conversations/${encodeURIComponent(conversationId)}/tool-details/${encodeURIComponent(id)}`,
      {
        params: { executionId, toolCallId, phase, sha256, offset },
        signal: options?.signal,
      },
    );
    if (!isToolDetailPage(page) || page.offset !== offset) {
      throw new Error('Invalid tool detail response.');
    }
    return page;
  }

  /** List the current user's private conversations, with pins ordered before pagination. */
  async listSidebar(query: ConversationSidebarQuery, options?: ReadRequestOptions): Promise<Pagination<ChatConversation>> {
    return this.fetch('/conversations/sidebar/search', {
      method: 'POST', json: query, signal: options?.signal,
    });
  }

  /** Read personal preferences without retrieving the transcript. */
  async getSidebar(conversationId: string, options?: ReadRequestOptions): Promise<ConversationSidebarState> {
    return this.fetch(`/conversations/${encodeURIComponent(conversationId)}/sidebar`, { signal: options?.signal });
  }

  /** Update only supplied fields. Authorization and persistence belong to the server. */
  async updateSidebar(conversationId: string, patch: ConversationSidebarPatch): Promise<ConversationSidebarState> {
    return this.fetch(`/conversations/${encodeURIComponent(conversationId)}/sidebar`, { method: 'PATCH', json: patch });
  }

  /** Personal management requires an interactive user session, never an Assistant client secret. */
  async listMyShares(query?: ConversationShareListQuery): Promise<ConversationShareList> {
    return this.fetch('/conversation-shares', { params: { ...query } });
  }

  async previewMyShare(id: string): Promise<SharedConversation> {
    return this.fetch(`/conversation-shares/${encodeURIComponent(id)}`);
  }

  async revokeMyShare(id: string): Promise<void> {
    return this.fetch(`/conversation-shares/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }

  async revokeAllMyShares(input: ConversationShareRevokeAll): Promise<{ revoked: number }> {
    return this.fetch('/conversation-shares/revoke-all', { method: 'POST', json: input });
  }

  async previewShare(id: string, threadId: string): Promise<ConversationSharePreview> {
    return this.fetch(`/conversations/${encodeURIComponent(id)}/share-preview`, {
      method: 'POST',
      json: { threadId },
    });
  }

  async createShare(id: string, input: ConversationShareCreate): Promise<ConversationShareCreated> {
    return this.fetch(`/conversations/${encodeURIComponent(id)}/shares`, {
      method: 'POST',
      json: input,
    });
  }

  async listShares(id: string): Promise<ConversationShareInfo[]> {
    return this.fetch(`/conversations/${encodeURIComponent(id)}/shares`);
  }

  async revokeShare(id: string, shareId: string): Promise<void> {
    return this.fetch(
      `/conversations/${encodeURIComponent(id)}/shares/${encodeURIComponent(shareId)}`,
      { method: 'DELETE' }
    );
  }

  async readShare(
    token: string,
    options?: { authenticated?: boolean; signal?: AbortSignal }
  ): Promise<SharedConversation> {
    return this.fetch(
      `/shared-conversations/${encodeURIComponent(token)}${options?.authenticated ? '/authenticated' : ''}`,
      { signal: options?.signal }
    );
  }

  /** Create an independent conversation through the selected assistant message, without starting a run. */
  async branch(conversationId: string, input: ConversationBranchRequest): Promise<ChatConversation> {
    return this.fetch(`/conversations/${encodeURIComponent(conversationId)}/branch`, {
      method: 'POST',
      json: input,
    });
  }

  /** Read the persisted resource versions and current concurrency revision. */
  async getRuntimeResources(id: string): Promise<RuntimeResourcesSelection> {
    return this.fetch(`/conversations/${encodeURIComponent(id)}/runtime-resources`);
  }

  /** Replace the full selection; stale revisions fail with HTTP 409. */
  async updateRuntimeResources(
    id: string,
    selection: RuntimeResourcesSelection
  ): Promise<RuntimeResourcesSelection> {
    return this.fetch(`/conversations/${encodeURIComponent(id)}/runtime-resources`, {
      method: "PUT",
      json: selection,
    });
  }

  async create(payload: Partial<ChatConversation>): Promise<ChatConversation> {
    return this.fetch<ChatConversation>(`/conversations`, {
      method: "POST",
      json: payload,
    });
  }

  async get(conversationId: string, options?: ReadRequestOptions): Promise<ChatConversation> {
    return this.fetch<ChatConversation>(`/conversations/${conversationId}`, { signal: options?.signal });
  }

  /** List the existing history branches of a conversation. */
  async listThreads(conversationId: string, options?: ReadRequestOptions): Promise<Thread[]> {
    return this.fetch(
      `/conversations/${encodeURIComponent(conversationId)}/threads`,
      { signal: options?.signal }
    );
  }

  async listWorkspaceFiles(
    conversationId: string,
    options: XpertWorkspaceFileListOptions = {}
  ): Promise<XpertWorkspaceFile[]> {
    return this.fetch<XpertWorkspaceFile[]>(
      `/conversations/${encodeURIComponent(conversationId)}/files`,
      {
        params: workspaceFileListParams(options),
        signal: options.signal,
      }
    );
  }

  async update(
    conversationId: string,
    payload: Partial<ChatConversation>
  ): Promise<ChatConversation> {
    return this.fetch<ChatConversation>(`/conversations/${conversationId}`, {
      method: "PATCH",
      json: payload,
    });
  }

  async delete(conversationId: string): Promise<void> {
    await this.fetch<void>(`/conversations/${conversationId}`, {
      method: "DELETE",
    });
  }

  async search(query?: {
    where?: Record<string, unknown>;
    order?: Record<string, "ASC" | "DESC">;
    limit?: number;
    offset?: number;
    search?: string;
  }, options?: { signal?: AbortSignal }): Promise<Pagination<ChatConversation>> {
    return this.fetch<Pagination<ChatConversation>>(`/conversations/search`, {
      method: "POST",
      signal: options?.signal,
      json: {
        where: query?.where,
        order: query?.order,
        limit: query?.limit,
        offset: query?.offset,
        search: query?.search,
      },
    });
  }

  async getGoal(
    conversationId: string,
    options?: { signal?: AbortSignal }
  ): Promise<ThreadGoal | null> {
    return this.fetch<ThreadGoal | null>(
      `/conversations/${conversationId}/goal`,
      {
        signal: options?.signal,
        emptyResponse: null,
      }
    );
  }

  async getMessageFileChangeStats(
    conversationId: string,
    messageId: string,
    options?: { signal?: AbortSignal }
  ): Promise<MessageFileChangeStats> {
    return this.fetch<MessageFileChangeStats>(
      `/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}/file-changes`,
      { signal: options?.signal }
    );
  }

  async getTaskSummary(
    conversationId: string,
    options?: { signal?: AbortSignal }
  ): Promise<ChatTaskSummarySnapshot> {
    return this.fetch<ChatTaskSummarySnapshot>(
      `/conversations/${conversationId}/task-summary`,
      { signal: options?.signal }
    );
  }

  async listTaskSummaryItems(
    conversationId: string,
    section: ChatTaskSummarySection,
    query?: { offset?: number; limit?: number; signal?: AbortSignal }
  ): Promise<ChatTaskSummarySectionPage> {
    return this.fetch<ChatTaskSummarySectionPage>(
      `/conversations/${conversationId}/task-summary/${section}`,
      {
        params: {
          offset: query?.offset,
          limit: query?.limit,
        },
        signal: query?.signal,
      }
    );
  }

  async setGoal(
    conversationId: string,
    payload: ThreadGoalSetRequest,
    options?: { signal?: AbortSignal }
  ): Promise<ThreadGoal> {
    const goal = await this.fetch<ThreadGoal | null>(
      `/conversations/${conversationId}/goal`,
      {
        method: "PUT",
        json: payload,
        signal: options?.signal,
        emptyResponse: null,
      }
    );
    return this.requireGoalWriteResult(conversationId, goal, options);
  }

  async updateGoal(
    conversationId: string,
    payload: ThreadGoalPatchRequest,
    options?: { signal?: AbortSignal }
  ): Promise<ThreadGoal> {
    const goal = await this.fetch<ThreadGoal | null>(
      `/conversations/${conversationId}/goal`,
      {
        method: "PATCH",
        json: payload,
        signal: options?.signal,
        emptyResponse: null,
      }
    );
    return this.requireGoalWriteResult(conversationId, goal, options);
  }

  private async requireGoalWriteResult(
    conversationId: string,
    goal: ThreadGoal | null,
    options?: { signal?: AbortSignal }
  ): Promise<ThreadGoal> {
    if (goal) {
      return goal;
    }

    const loadedGoal = await this.getGoal(conversationId, options);
    if (loadedGoal) {
      return loadedGoal;
    }

    throw new Error(
      `Conversation goal API returned an empty response for "${conversationId}".`
    );
  }

  async clearGoal(
    conversationId: string,
    options?: { signal?: AbortSignal }
  ): Promise<ThreadGoal | null> {
    return this.fetch<ThreadGoal | null>(
      `/conversations/${conversationId}/goal`,
      {
        method: "DELETE",
        signal: options?.signal,
        emptyResponse: null,
      }
    );
  }

  async listMessages(
    conversationId: string,
    query?: { limit?: number; offset?: number }
  ): Promise<Pagination<ChatMessage>> {
    return this.fetch<Pagination<ChatMessage>>(
      `/conversations/${conversationId}/messages`,
      {
        params: {
          limit: query?.limit,
          offset: query?.offset,
        },
      }
    );
  }

  async searchMessages(
    conversationId: string,
    query?: {
      where?: Record<string, unknown>;
      order?: Record<string, "ASC" | "DESC">;
      limit?: number;
      offset?: number;
    },
    options?: ReadRequestOptions
  ): Promise<Pagination<ChatMessage>> {
    return this.fetch<Pagination<ChatMessage>>(
      `/conversations/${conversationId}/messages/search`,
      {
        signal: options?.signal,
        method: "POST",
        json: {
          where: query?.where,
          order: query?.order,
          limit: query?.limit,
          offset: query?.offset,
        },
      }
    );
  }

  async createMessage(
    conversationId: string,
    payload: Partial<ChatMessage>
  ): Promise<ChatMessage> {
    return this.fetch<ChatMessage>(`/conversations/${conversationId}/messages`, {
      method: "POST",
      json: payload,
    });
  }

  async getMessage(
    conversationId: string,
    messageId: string
  ): Promise<ChatMessage> {
    return this.fetch<ChatMessage>(
      `/conversations/${conversationId}/messages/${messageId}`
    );
  }

  async updateMessage(
    conversationId: string,
    messageId: string,
    payload: Partial<ChatMessage>
  ): Promise<ChatMessage> {
    return this.fetch<ChatMessage>(
      `/conversations/${conversationId}/messages/${messageId}`,
      {
        method: "PATCH",
        json: payload,
      }
    );
  }

  async deleteMessage(
    conversationId: string,
    messageId: string
  ): Promise<void> {
    await this.fetch<void>(
      `/conversations/${conversationId}/messages/${messageId}`,
      {
        method: "DELETE",
      }
    );
  }

  async listFeedbacks(
    conversationId: string,
    messageId: string,
    query?: { limit?: number; offset?: number }
  ): Promise<Pagination<ChatMessageFeedback>> {
    return this.fetch<Pagination<ChatMessageFeedback>>(
      `/conversations/${conversationId}/messages/${messageId}/feedbacks`,
      {
        params: {
          limit: query?.limit,
          offset: query?.offset,
        },
      }
    );
  }

  async searchFeedbacks(
    conversationId: string,
    messageId: string,
    query?: {
      where?: Record<string, unknown>;
      order?: Record<string, "ASC" | "DESC">;
      limit?: number;
      offset?: number;
    }
  ): Promise<Pagination<ChatMessageFeedback>> {
    return this.fetch<Pagination<ChatMessageFeedback>>(
      `/conversations/${conversationId}/messages/${messageId}/feedbacks/search`,
      {
        method: "POST",
        json: {
          where: query?.where,
          order: query?.order,
          limit: query?.limit,
          offset: query?.offset,
        },
      }
    );
  }

  async createFeedback(
    conversationId: string,
    messageId: string,
    payload: Partial<ChatMessageFeedback>
  ): Promise<ChatMessageFeedback> {
    return this.fetch<ChatMessageFeedback>(
      `/conversations/${conversationId}/messages/${messageId}/feedbacks`,
      {
        method: "POST",
        json: payload,
      }
    );
  }

  async getFeedback(
    conversationId: string,
    messageId: string,
    feedbackId: string
  ): Promise<ChatMessageFeedback> {
    return this.fetch<ChatMessageFeedback>(
      `/conversations/${conversationId}/messages/${messageId}/feedbacks/${feedbackId}`
    );
  }

  async updateFeedback(
    conversationId: string,
    messageId: string,
    feedbackId: string,
    payload: Partial<ChatMessageFeedback>
  ): Promise<ChatMessageFeedback> {
    return this.fetch<ChatMessageFeedback>(
      `/conversations/${conversationId}/messages/${messageId}/feedbacks/${feedbackId}`,
      {
        method: "PATCH",
        json: payload,
      }
    );
  }

  async deleteFeedback(
    conversationId: string,
    messageId: string,
    feedbackId: string
  ): Promise<void> {
    await this.fetch<void>(
      `/conversations/${conversationId}/messages/${messageId}/feedbacks/${feedbackId}`,
      {
        method: "DELETE",
      }
    );
  }
}

class WorkbenchTransportClient extends BaseClient implements WorkbenchTransport {
  constructor(config?: ClientConfig) {
    super({ ...config, apiUrl: deriveMcpApiUrl(config?.apiUrl) });
  }
  json<T>(
    path: string,
    options?: RequestInit & { json?: unknown; params?: Record<string, unknown> },
  ): Promise<T> {
    return this.fetch<T>(path, { ...options, signal: options?.signal ?? undefined });
  }
  async blob(
    path: string,
    options?: RequestInit & { params?: Record<string, unknown> },
  ): Promise<Blob> {
    const [url, init] = this.prepareFetchOptions(path, options);
    const finalInit = this.onRequest ? await this.onRequest(url, init) : init;
    const response = await this.asyncCaller.fetch(url, finalInit);
    return response.blob();
  }
  async socketAuthentication() {
    const [url, init] = this.prepareFetchOptions("");
    const finalInit = this.onRequest ? await this.onRequest(url, init) : init;
    const headers = new Headers(finalInit.headers);
    const token =
      headers.get("x-client-secret") ??
      headers.get("authorization")?.replace(/^Bearer /, "") ??
      headers.get("x-api-key");
    if (!token) throw new Error("Terminal authentication is required.");
    const basePath = url.pathname.replace(/\/api\/?$/, "").replace(/\/$/, "");
    return {
      url: url.origin,
      path: `${basePath}/socket.io`,
      token,
      organizationId: headers.get("organization-id") ?? undefined,
    };
  }
}

class GroupsTransportClient extends BaseClient implements GroupTransport {
  json<T>(path: string, options?: RequestInit & { json?: unknown; params?: Record<string, unknown> }): Promise<T> {
    return this.fetch<T>(path, { ...options, signal: options?.signal ?? undefined });
  }
  async *stream(path: string, options?: { signal?: AbortSignal; lastEventId?: string }): AsyncGenerator<{ id?: string; event: string; data: unknown }> {
    const [url, prepared] = this.prepareFetchOptions(path, { method: "GET", signal: options?.signal, timeoutMs: null, headers: options?.lastEventId ? { "Last-Event-ID": options.lastEventId } : undefined });
    const init = this.onRequest ? await this.onRequest(url, prepared) : prepared;
    const response = await this.asyncCaller.fetch(url, init);
    if (!response.body) return;
    const stream: ReadableStream<{ id?: string; event: string; data: unknown }> = response.body.pipeThrough(BytesLineDecoder()).pipeThrough(SSEDecoder());
    yield* IterableReadableStream.fromReadableStream(stream);
  }
}
