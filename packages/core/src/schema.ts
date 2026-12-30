import type { ThreadControlView } from './thread-control-view.js';
import type { ConversationSidebarState } from './conversation-sidebar.js';
import type { ConversationShareSnapshot } from './conversation-sharing.js';
import type { JSONSchema7 } from "json-schema";
import type { RuntimeResourceSkillReference, RuntimeResourcesSelection } from "./runtime-resources.js";
import type {
  ChatFileChange,
  ChatTaskSummaryContribution,
  ChatTaskSummaryOutput,
  ChatTaskSummaryPlan,
  ChatTaskSummarySource,
  ChatTaskSummaryTodos,
} from "./types.messages.js";
export type {
  ChatFileChange,
  ChatTaskSummaryContribution,
  ChatTaskSummaryOutput,
  ChatTaskSummaryPlan,
  ChatTaskSummaryResourceReference,
  ChatTaskSummarySource,
  ChatTaskSummaryTodos,
} from "./types.messages.js";

type Optional<T> = T | null | undefined;

export type RunStatus =
  | "pending"
  | "running"
  | "error"
  | "success"
  | "timeout"
  | "interrupted";

export type ThreadStatus =
  | "idle"
  | "busy"
  | "pausing"
  | "paused"
  | "interrupted"
  | "error";

/** Client presentation only; never used as workflow state or model input. */
/** @deprecated Legacy UI metadata. Pause/resume use only ThreadRunControl. */
export type ThreadDisplayPause = {
  executionId: string;
  pauseId: string;
  createdAt: string;
  /** Versioned JSON presentation snapshot, returned by threads.get only. */
  snapshot?: string;
};

export type ThreadPauseResult = ThreadRunControl;

export type ThreadRunControl = {
  recovery?: "recover" | "force";
  executionId: string;
  state: "running" | "pausing" | "paused" | "terminating" | "settling" | "input_wait";
  pauseId?: string;
  graphRevision?: string;
  checkpoint?: { threadId: string; checkpointNs: string; checkpointId: string };
};

export type ThreadCopyOptions = {
  /** Stable identity for safely retrying this branch creation. */
  requestId: string;
} & (
  | {
      /** Fork before this human message, preserving the original branch and run. */
      beforeMessageId: string;
      mode?: never;
    }
  | {
      /** Fork the latest sealed assistant reply; the source may keep running. */
      mode: 'latest-sealed-reply';
      beforeMessageId?: never;
    }
);

export type ConversationBranchRequest = {
  sourceThreadId: string;
  afterMessageId: string;
  requestId: string;
};

/** Action availability for chat clients. Recovery diagnostics remain on the server. */
export type ThreadCapabilities = {
  controlView?: ThreadControlView;
  canRetry: boolean;
};

export type ConversationBranchSource = {
  conversationId: string;
  threadId: string;
  messageId: string;
  requestId: string;
};

export type ChatMessageBranchUnavailableReason =
  | 'message_not_complete'
  | 'checkpoint_unavailable'
  | 'graph_changed'
  | 'state_not_supported';

export type ChatMessageBranching = {
  available: boolean;
  reason?: ChatMessageBranchUnavailableReason;
};

type MultitaskStrategy = "reject" | "interrupt" | "rollback" | "enqueue";

export type CancelAction = "interrupt" | "rollback" | "force";

export type Config = {
  /**
   * Tags for this call and any sub-calls (eg. a Chain calling an LLM).
   * You can use these to filter calls.
   */
  tags?: string[];

  /**
   * Maximum number of times a call can recurse.
   * If not provided, defaults to 25.
   */
  recursion_limit?: number;

  /**
   * Runtime values for attributes previously made configurable on this Runnable.
   */
  configurable?: {
    /**
     * ID of the thread
     */
    thread_id?: Optional<string>;

    /**
     * Timestamp of the state checkpoint
     */
    checkpoint_id?: Optional<string>;

    [key: string]: unknown;
  };
};

export interface GraphSchema {
  /**
   * The ID of the graph.
   */
  graph_id: string;

  /**
   * The schema for the input state.
   * Missing if unable to generate JSON schema from graph.
   */
  input_schema?: JSONSchema7 | null | undefined;

  /**
   * The schema for the output state.
   * Missing if unable to generate JSON schema from graph.
   */
  output_schema?: JSONSchema7 | null | undefined;

  /**
   * The schema for the graph state.
   * Missing if unable to generate JSON schema from graph.
   */
  state_schema?: JSONSchema7 | null | undefined;

  /**
   * The schema for the graph config.
   * Missing if unable to generate JSON schema from graph.
   */
  config_schema?: JSONSchema7 | null | undefined;

  /**
   * The schema for the graph context.
   * Missing if unable to generate JSON schema from graph.
   */
  context_schema?: JSONSchema7 | null | undefined;
}

export type Subgraphs = Record<string, GraphSchema>;

export type Metadata = Optional<{
  source?: "input" | "loop" | "update" | (string & {}); // eslint-disable-line @typescript-eslint/ban-types

  step?: number;

  writes?: Record<string, unknown> | null;

  parents?: Record<string, string>;

  [key: string]: unknown;
}>;

export interface AssistantBase {
  /** The ID of the assistant. */
  assistant_id: string;

  /** The ID of the graph. */
  graph_id: string;

  /** The assistant config. */
  config: Config;

  /** The assistant context. */
  context: unknown;

  /** The time the assistant was created. */
  created_at: string;

  /** The assistant metadata. */
  metadata: Metadata;

  /** The version of the assistant. */
  version: number;

  /** The name of the assistant */
  name: string;

  /** The description of the assistant */
  description?: string;
}

export interface AssistantVersion extends AssistantBase {}

export interface Assistant extends AssistantBase {
  /** The last time the assistant was updated. */
  updated_at: string;
}

/** A runtime-selectable Primary model exposed by an Assistant. */
export interface AssistantModelAvatar {
  /** Public URL for the Copilot model provider's small icon. */
  url?: string;

  /** Provider-defined background color used behind transparent icons. */
  background?: string;
}

export interface AssistantModelOption {
  id: string;
  label: string;
  description?: string;
  avatar?: AssistantModelAvatar;
  default?: boolean;
  disabled?: boolean;
}

/** Runtime model catalog and the current user's saved selection. */
export interface AssistantModelsResponse {
  models: AssistantModelOption[];
  selected_model_id: string | null;
  preference_persistable: boolean;
}

export interface AssistantGraph {
  nodes: Array<{
    id: string | number;
    name?: string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    data?: Record<string, any> | string;
    metadata?: unknown;
  }>;
  edges: Array<{
    source: string;
    target: string;
    data?: string;
    conditional?: boolean;
  }>;
}

/**
 * An interrupt thrown inside a thread.
 */
export interface Interrupt<TValue = unknown> {
  /**
   * The ID of the interrupt.
   */
  id?: string;

  /**
   * The value of the interrupt.
   */
  value?: TValue;

  /**
   * Will be deprecated in the future.
   * @deprecated Will be removed in the future.
   */
  when?: "during" | (string & {}); // eslint-disable-line @typescript-eslint/ban-types

  /**
   * Whether the interrupt can be resumed.
   * @deprecated Will be removed in the future.
   */
  resumable?: boolean;

  /**
   * The namespace of the interrupt.
   * @deprecated Replaced by `interrupt_id`
   */
  ns?: string[];
}

export interface Thread<ValuesType = DefaultValues> {
  /** Authorized conversation metadata returned by a thread detail read, without messages. */
  conversation?: ChatConversation;
  /** The ID of the thread. */
  thread_id: string;

  /** The time the thread was created. */
  created_at: string;

  /** The last time the thread was updated. */
  updated_at: string;

  /** The thread metadata. */
  metadata: Metadata;

  /** The status of the thread */
  status: ThreadStatus;
  runControl?: ThreadRunControl | null;
  controlView?: ThreadControlView;
  displayPause?: ThreadDisplayPause | null;
  operation?: ChatConversation["operation"] | null;

  /** The current state of the thread. */
  values: ValuesType;

  /** Interrupts which were thrown in this thread */
  interrupts: Record<string, Array<Interrupt>>;
}

export interface ThreadContextUsage {
  thread_id: string;
  agent_key: string | null;
  run_id: string | null;
  updated_at: string | null;
  /** Freshness of the measurement. Optional for older servers. */
  status?: "current" | "stale" | "unavailable";
  usage: {
    context_tokens: number;
    input_tokens: number;
    output_tokens: number;
    total_tokens: number;
    embed_tokens: number;
    total_price: number;
    currency: string | null;
	};
}

export interface Cron {
  /** The ID of the cron */
  cron_id: string;

  /** The ID of the assistant */
  assistant_id: string;

  /** The ID of the thread */
  thread_id: Optional<string>;

  /** The end date to stop running the cron. */
  end_time: Optional<string>;

  /** The schedule to run, cron format. */
  schedule: string;

  /** The time the cron was created. */
  created_at: string;

  /** The last time the cron was updated. */
  updated_at: string;

  /** The run payload to use for creating new run. */
  payload: Record<string, unknown>;

  /** The user ID of the cron */
  user_id: Optional<string>;

  /** The next run date of the cron */
  next_run_date: Optional<string>;

  /** The metadata of the cron */
  metadata: Record<string, unknown>;
}

export type DefaultValues = Record<string, unknown>[] | Record<string, unknown>;

export interface ThreadState<ValuesType = DefaultValues> {
  /** The state values */
  values: ValuesType;

  /** The next nodes to execute. If empty, the thread is done until new input is received */
  next: string[];

  /** Checkpoint of the thread state */
  checkpoint: Checkpoint;

  /** Metadata for this state */
  metadata: Metadata;

  /** Time of state creation  */
  created_at: Optional<string>;

  /** The parent checkpoint. If missing, this is the root checkpoint */
  parent_checkpoint: Optional<Checkpoint>;

  /** Tasks to execute in this step. If already attempted, may contain an error */
  tasks: Array<ThreadTask>;
}

export interface ThreadTask {
  id: string;
  name: string;
  result?: unknown;
  error: Optional<string>;
  interrupts: Array<Interrupt>;
  checkpoint: Optional<Checkpoint>;
  state: Optional<ThreadState>;
}

export interface Run {
  /** Current thread controls; runId identifies the active execution independently of this historical run. */
  controlView?: ThreadControlView;
  /** The ID of the run */
  run_id: string;

  /** The ID of the thread */
  thread_id: string;

  /** The assistant that wwas used for this run */
  assistant_id: string;

  /** The time the run was created */
  created_at: string;

  /** The last time the run was updated */
  updated_at: string;

  /** The status of the run. */
  status: RunStatus;

  /** Run metadata */
  metadata: Metadata;

  /** Strategy to handle concurrent runs on the same thread */
  multitask_strategy: Optional<MultitaskStrategy>;
}

export type Checkpoint = {
  thread_id: string;
  checkpoint_ns: string;
  checkpoint_id: Optional<string>;
  checkpoint_map: Optional<Record<string, unknown>>;
};

export interface ListNamespaceResponse {
  namespaces: string[][];
}
export interface Item {
  namespace: string[];
  key: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  value: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface SearchItem extends Item {
  score?: number;
}
export interface SearchItemsResponse {
  items: SearchItem[];
}

export interface CronCreateResponse {
  cron_id: string;
  assistant_id: string;
  thread_id: string | undefined;
  user_id: string;
  payload: Record<string, unknown>;
  schedule: string;
  next_run_date: string;
  end_time: string | undefined;
  created_at: string;
  updated_at: string;
  metadata: Metadata;
}

export interface CronCreateForThreadResponse
  extends Omit<CronCreateResponse, "thread_id"> {
  thread_id: string;
}

export type AssistantSortBy =
  | "assistant_id"
  | "graph_id"
  | "name"
  | "created_at"
  | "updated_at";

export type ThreadSortBy = "thread_id" | "status" | "created_at" | "updated_at";

export type CronSortBy =
  | "cron_id"
  | "assistant_id"
  | "thread_id"
  | "created_at"
  | "updated_at"
  | "next_run_date";

export type SortOrder = "asc" | "desc";

// Select field aliases for client-side typing of `select` parameters.
// These mirror the server's allowed field sets.

export type AssistantSelectField =
  | "assistant_id"
  | "graph_id"
  | "name"
  | "description"
  | "config"
  | "context"
  | "created_at"
  | "updated_at"
  | "metadata"
  | "version";

export type ThreadSelectField =
  | "thread_id"
  | "created_at"
  | "updated_at"
  | "metadata"
  | "config"
  | "context"
  | "status"
  | "values"
  | "interrupts";

export type RunSelectField =
  | "run_id"
  | "thread_id"
  | "assistant_id"
  | "created_at"
  | "updated_at"
  | "status"
  | "metadata"
  | "kwargs"
  | "multitask_strategy";

export type CronSelectField =
  | "cron_id"
  | "assistant_id"
  | "thread_id"
  | "end_time"
  | "schedule"
  | "created_at"
  | "updated_at"
  | "user_id"
  | "payload"
  | "next_run_date"
  | "metadata"
  | "now";

// Knowledgebase types

export interface Knowledgebase {
  workspaceId: string;
  id: string;
  name: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
  permission?: KnowledgebasePermission
  recall?: TKBRecallParams
  copilotModel?: TCopilotModel
}

/**
 * Knowledgebase permission levels
 */
export enum KnowledgebasePermission {
  /**
   * Only visible to you
   * @default
   */
  Private = 'private',
  /**
   * Visible to all members in the organization
   */
  Organization = 'organization',
  /**
   * Visible to all members in the tenant
   */
  Public = 'public'
}

/**
 * Recall parameters
 */
export type TKBRecallParams = {
  /**
   * Top K of result chunks
   */
  topK?: number
  /**
   * At least the similarity threshold
   */
  score?: number

  /**
   * Weight in EnsembleRetriever
   */
  weight?: number
}

export type TCopilotModel = {
  copilotId?: string
  modelType?: AiModelTypeEnum
  model?: string
  /**
   * Details config for ai model
   */
  options?: TCopilotModelOptions
}

export enum AiModelTypeEnum {
  LLM = "llm",
  TEXT_EMBEDDING = "text-embedding",
  RERANK = "rerank",
  SPEECH2TEXT = "speech2text",
  MODERATION = "moderation",
  TTS = "tts",
  TEXT2IMG = "text2img"
}

export type TCopilotModelOptions = {
  [key: string]: any
}

// Chat request types

export type RuntimeCapabilitySkill = {
  /** Portable plugin skill selected explicitly for this message. */
  resource?: RuntimeResourceSkillReference;
  id: string;
  workspaceId: string;
  label: string;
  description?: string;
  repositoryName?: string;
  provider?: string;
  meta?: RuntimeCapabilitySkillMeta;
  default?: boolean;
};

export type IconDefinition = {
  type: "image" | "svg" | "font" | "emoji" | "lottie";
  value: string;
  color?: string;
  size?: number;
  alt?: string;
  style?: Record<string, string>;
};

export type RuntimeCapabilityIcon = IconDefinition;

export type RuntimeCapabilitySkillMeta = {
  icon?: IconDefinition;
  [key: string]: unknown;
};

export type RuntimeCapabilityPluginMeta = {
  icon?: IconDefinition;
  [key: string]: unknown;
};

export type RuntimeCapabilityPlugin = {
  nodeKey: string;
  provider: string;
  label: string;
  description?: string;
  meta?: RuntimeCapabilityPluginMeta;
  toolNames?: string[];
};

export type RuntimeCapabilitySubAgent = {
  nodeKey: string;
  type: "agent" | "xpert";
  label: string;
  name?: string;
  description?: string;
  avatar?: Record<string, unknown> | string;
  agentKey?: string;
  xpertId?: string;
  parameters?: unknown[];
  toolNames?: string[];
  toolsetNames?: string[];
  knowledgebaseNames?: string[];
};

export type RuntimeSlashCommandCapability =
  | {
      type: "skill";
      id: string;
    }
  | {
      type: "plugin";
      id: string;
    }
  | {
      type: "subAgent";
      id: string;
    };

export type RuntimeSlashCommandAction =
  | {
      type: "insert_text";
      template: string;
      runtimeCapabilities?: unknown;
    }
  | {
      type: "insert_invocation";
      template: string;
      runtimeCapabilities?: unknown;
    }
  | {
      type: "submit_prompt";
      template: string;
      runtimeCapabilities?: unknown;
    }
  | {
      type: "client_action";
      action: {
        type: string;
        payload?: Record<string, unknown>;
      };
    }
  | {
      type: "select_capability";
      capability: RuntimeSlashCommandCapability;
    };

export type RuntimeSlashCommandAvailability = {
  disabled?: boolean;
  reason?: string;
  [key: string]: unknown;
};

export type RuntimeSlashCommandKind = "command" | "prompt_workflow";

export type RuntimeI18nObject = {
  en_US?: string;
  zh_Hans?: string;
  [locale: string]: string | undefined;
};

export type RuntimeI18nText = string | RuntimeI18nObject;

export type XpertProjectStatus = "active" | "deprecated" | "archived";

export type XpertProjectAvailabilityStatus = "active" | "archived" | "all";

export type XpertProjectTypeRef = { applicationKey: string; projectTypeKey: string };
export type ProjectCreationTeam = {
  projectType: XpertProjectTypeRef;
  assistants: { id: string; name: string; requires?: string[] }[];
  roles?: { key: string; title: string; xpertIds: string[] }[];
};

export type XpertProjectTypeSummary = XpertProjectTypeRef & {
  /** Only installed applications can advertise team selection. */
  creation?: "application";
  applicationTitle: RuntimeI18nText;
  title: RuntimeI18nText;
  binding: { kind: "project" } | { kind: "entity"; providerKey: string };
  available: boolean;
};
export type XpertProjectTypeCatalog = { items: XpertProjectTypeSummary[]; defaultProjectType?: XpertProjectTypeRef };
export type XpertProjectEntry =
  | { kind: "project"; projectId?: string; projectType: XpertProjectTypeRef }
  | { kind: "assistant"; xpertId: string; slug: string; projectId?: string; viewKey: string; selectionId?: string };

/** Passive text and execution summaries scoped to one public project and its linked assistant. */
export type PublicProjectHistory = {
  projectName: string;
  assistantName: string;
  historyAvailable: boolean;
  items: {
    id: string;
    kind: "conversation" | "task";
    title: string;
    updatedAt: string;
  }[];
};

export type PublicProjectTranscript = {
  messages: ConversationShareSnapshot['messages'];
  /** Only completed, verified assistant tasks may supply a summary. */
  execution?: { startedAt: string; completedAt: string | null };
};

export type XpertProject = {
  applicationKey?: string | null;
  projectTypeKey?: string | null;
  applicationInstallationId?: string | null;
  projectTypeSnapshot?: Pick<XpertProjectTypeSummary, "applicationTitle" | "title" | "binding"> | null;
  id: string;
  name: string;
  description?: string;
  status: XpertProjectStatus;
  /** @deprecated Projects no longer use a workspace as their collaboration boundary. */
  workspaceId?: string;
  avatar?: Record<string, unknown> | string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type XpertProjectCreateInput = {
  name: string;
  xpertIds: string[];
  projectType?: XpertProjectTypeRef;
};

export type XpertProjectListOptions = {
  /** Group Composer only: independent by default; reuse explicitly lists Projects used by other groups. */
  groupProjectUsage?: 'independent' | 'reuse';
  search?: string;
  applicationKey?: string;
  projectTypeKey?: string;
  unclassified?: boolean;
  /** Only projects containing this Xpert are returned. */
  xpertId: string;
  status?: XpertProjectAvailabilityStatus;
  skip?: number;
  take?: number;
  signal?: AbortSignal;
};

/**
 * File or directory returned by an Xpert workspace volume listing.
 * `filePath` is the entry name while `fullPath` is relative to the workspace root.
 */
export type XpertWorkspaceFile = {
  filePath: string;
  fullPath?: string;
  directory?: string;
  fileType?: string;
  fileUrl?: string;
  url?: string;
  mimeType?: string;
  size?: number;
  createdAt?: string;
  updatedAt?: string;
  hasChildren?: boolean;
  children?: XpertWorkspaceFile[] | null;
};

export type XpertWorkspaceFileListOptions = {
  path?: string;
  depth?: number;
  signal?: AbortSignal;
};

export type XpertWorkspaceStatus = "active" | "deprecated" | "archived";

export type XpertWorkspaceAccessPurpose = "runtime" | "authoring";

export type XpertWorkspace = {
  id: string;
  name: string;
  description?: string;
  status: XpertWorkspaceStatus;
  ownerId: string;
  capabilities?: {
    canRead: boolean;
    canRun: boolean;
    canWrite: boolean;
    canManage: boolean;
  };
  isTenantShared?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type XpertWorkspaceDefaultOptions = {
  purpose?: XpertWorkspaceAccessPurpose;
  signal?: AbortSignal;
};

export type ConnectorStatus =
  | "pending"
  | "active"
  | "expired"
  | "error"
  | "disconnected";

export type ConnectorAuthorizationMode = "personal" | "shared";

export type ConnectorScope =
  | { type: "workspace"; workspaceId: string }
  | { type: "project"; projectId: string };

export type ConnectorAppCredentialField = {
  name: string;
  label: RuntimeI18nText;
  type?: "text" | "password";
  required?: boolean;
  placeholder?: RuntimeI18nText;
  description?: RuntimeI18nText;
  secret?: boolean;
};

export type ConnectorCredentialFormDefinition = {
  fields?: ConnectorAppCredentialField[];
  help?: {
    label: RuntimeI18nText;
    url: string;
  };
  defaultValues?: Record<string, string | number | boolean | null>;
};

export type ConnectorAuthMethodDefinition =
  | {
      id: string;
      type: "oauth2";
      label: RuntimeI18nText;
      appCredentials?: ConnectorCredentialFormDefinition;
    }
  | {
      id: string;
      type: "api_key";
      label: RuntimeI18nText;
      credentials: ConnectorCredentialFormDefinition;
    };

export type ConnectorDefinitionBase = {
  runtimeUsage?: "middleware" | "credential";
  provider: string;
  label: RuntimeI18nText;
  description?: RuntimeI18nText;
  icon?: IconDefinition;
  legacyAuthMethodId?: string;
  /** Missing values are treated as shared-only for legacy providers. */
  authorizationModes?: ConnectorAuthorizationMode[];
};

export type ConnectorStrategyDefinition = ConnectorDefinitionBase &
  (
    | {
        auth: {
          type: "oauth2";
          authorizationUrl?: string;
          tokenUrl?: string;
          userInfoUrl?: string;
          scopes?: string[];
          redirectPath?: string;
        };
        appCredentials?: ConnectorCredentialFormDefinition;
      }
    | {
        authMethods: ConnectorAuthMethodDefinition[];
        auth?: {
          type: "oauth2";
          authorizationUrl?: string;
          tokenUrl?: string;
          userInfoUrl?: string;
          scopes?: string[];
          redirectPath?: string;
        };
        appCredentials?: ConnectorCredentialFormDefinition;
      }
  );

export type ConnectorProfile = {
  openId?: string;
  unionId?: string;
  userId?: string;
  name?: string;
  avatarUrl?: string;
  email?: string;
  [key: string]: unknown;
};

export type ConnectorInstance = {
  id: string;
  bindingId?: string;
  accountId?: string;
  workspaceId?: string | null;
  projectId?: string | null;
  provider: string;
  authMethodId?: string | null;
  status: ConnectorStatus;
  profile?: ConnectorProfile | null;
  scopes?: string[];
  expiresAt?: string | null;
  refreshExpiresAt?: string | null;
  connectedAt?: string | null;
  disconnectedAt?: string | null;
  lastError?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type ConnectorBinding = ConnectorInstance & {
  scopeType: ConnectorScope["type"];
  scope: ConnectorScope;
  authorizationMode: ConnectorAuthorizationMode;
};

export type ConnectorRuntimeOption = {
  scope?: ConnectorScope;
  canManage?: boolean;
  managementUrl?: string;

  runtimeUsage?: "middleware" | "credential";
  bindingId: string;
  provider: string;
  authorizationMode: ConnectorAuthorizationMode;
  status: ConnectorStatus;
  granted: boolean;
  profile?: ConnectorProfile | null;
  label: RuntimeI18nText;
  description?: RuntimeI18nText;
  icon?: IconDefinition;
  authMethods?: ConnectorAuthMethodDefinition[];
};

export type ConnectorRuntimeOptions = {
  workspaceScope?: ConnectorScope;
  canManageWorkspace?: boolean;
  managementUrl?: string;

  scope: ConnectorScope;
  items: ConnectorRuntimeOption[];
};

export type ConnectorRuntimeOptionsResponse = ConnectorRuntimeOptions;

export type ConnectorBindingCreateRequest = {
  scope: ConnectorScope;
  provider: string;
  authorizationMode: ConnectorAuthorizationMode;
};

export type ConnectorPersonalAccountInstance = {
  id: string;
  provider: string;
  status: ConnectorStatus;
  authMethodId?: string | null;
  profile?: ConnectorProfile | null;
  scopes?: string[];
  expiresAt?: string | null;
  connectedAt?: string | null;
  disconnectedAt?: string | null;
  lastError?: string | null;
};

/** @deprecated Use ConnectorPersonalAccountInstance. */
export type PersonalConnectorAccount = ConnectorPersonalAccountInstance;

export type ConnectorConnectRequest = {
  authMethodId?: string;
  values?: Record<string, unknown>;
  xpertId?: string;
  /** @deprecated Use values instead. */
  app?: Record<string, unknown>;
};

export type ConnectorConsentRequest = {
  xpertId?: string;
};

export type ConnectorConnectResponse = {
  status: "active" | "pending";
  connector: ConnectorInstance;
  authorizationUrl?: string | null;
  stateExpiresAt?: string | null;
  pollIntervalSeconds?: number | null;
};

export type ConnectorOAuthStatusResponse = {
  connector: ConnectorInstance;
  granted?: boolean;
  authorizationUrl?: string | null;
  stateExpiresAt?: string | null;
  pollIntervalSeconds?: number | null;
  message?: string | null;
};

/** Read-only Assistant connection readiness; contains no OAuth URLs or account details. */
export type ConnectorRuntimeStatus = {
  bindingId: string;
  status: ConnectorStatus;
  granted: boolean;
};

export type RuntimePromptWorkflow = {
  type: "prompt_workflow";
  name?: string;
  label?: RuntimeI18nText;
  description?: RuntimeI18nText;
  tags?: string[];
};

export type RuntimeSlashCommand = {
  name: string;
  label?: RuntimeI18nText;
  description?: RuntimeI18nText;
  icon?: string | IconDefinition | Record<string, unknown>;
  category?: string;
  aliases?: string[];
  argsHint?: string;
  availability?: RuntimeSlashCommandAvailability;
  kind?: RuntimeSlashCommandKind;
  workflow?: RuntimePromptWorkflow;
  action: RuntimeSlashCommandAction;
  source?: Record<string, unknown>;
  meta?: Record<string, unknown>;
};

export type RuntimeCapabilitiesResponse = {
  /** Server-granted runtime actions for the current scope. Absence grants no actions. */
  allowedActions?: string[];
  skills: RuntimeCapabilitySkill[];
  plugins: RuntimeCapabilityPlugin[];
  subAgents?: RuntimeCapabilitySubAgent[];
  commands?: RuntimeSlashCommand[];
};

export type RuntimeCapabilitiesSelectionSet = {
  skills: {
    workspaceId?: string;
    ids: string[];
  };
  plugins: {
    nodeKeys: string[];
  };
  subAgents?: {
    nodeKeys: string[];
  };
  connectors?: {
    bindingIds: string[];
  };
};

export type RuntimeCapabilitiesSelection = RuntimeCapabilitiesSelectionSet & {
  mode: "allowlist";
  recommended?: RuntimeCapabilitiesSelectionSet;
};

/**
 * Human input payload for a chat request.
 */
export interface ChatRequestHuman {
  input?: string;
  /** Opaque Assistant model id returned by assistants.getModels(). */
  model?: string;
  files?: Partial<{ id: string; name: string; url: string; size: number; type: string }>[];
  runtimeResources?: RuntimeResourcesSelection;
  resourceSkills?: RuntimeResourceSkillReference[];
  runtimeCapabilities?: RuntimeCapabilitiesSelection;
  commandSource?: {
    type: "slash_command";
    name: string;
    source: "builtin" | "host" | "runtime";
    executionType:
      | "insert_text"
      | "insert_invocation"
      | "submit_prompt"
      | "client_action"
      | "select_capability";
    kind?: RuntimeSlashCommandKind;
    workflow?: RuntimePromptWorkflow;
  };
  [key: string]: unknown;
}

/**
 * State passed alongside a chat request.
 */
export type ChatState = {
  human?: ChatRequestHuman;
} & Record<string, unknown>;

/**
 * Target reference for resume/retry actions.
 */
export interface ChatTarget {
  aiMessageId?: string;
  executionId?: string;
}

/**
 * Decision payload for resuming an interrupted chat.
 */
export interface ChatResumeDecision {
  type: 'confirm' | 'reject';
  payload?: unknown;
}

/**
 * Patch payload for modifying an interrupted chat.
 */
export interface ChatInterruptPatch {
  agentKey?: string;
  toolCalls?: unknown[];
  update?: unknown;
}

export type ChatFollowUpMode = 'queue' | 'steer';

/** Explicit first-send Project intent; an omitted value retains legacy host behavior. */
export type ProjectSelection =
  | { mode: 'auto-new' }
  | { mode: 'none' }
  | { mode: 'existing'; projectId: string };

/**
 * Send a new message in a chat run.
 */
export interface ChatSendRequest {
  action: 'send';
  conversationId?: string;
  projectId?: string;
  projectSelection?: ProjectSelection;
  environmentId?: string;
  sandboxEnvironmentId?: string;
  message: {
    clientMessageId?: string;
    input: ChatRequestHuman;
  };
  state?: ChatState;
}

/**
 * Resume an interrupted chat run.
 */
export interface ChatResumeRequest {
  action: 'resume';
  conversationId: string;
  target: ChatTarget;
  decision: ChatResumeDecision;
  patch?: ChatInterruptPatch;
  state?: ChatState;
}

/**
 * Retry a failed chat run.
 */
export interface ChatRetryRequest {
  action: 'retry';
  conversationId: string;
  source: ChatTarget;
  environmentId?: string;
  sandboxEnvironmentId?: string;
  checkpointId?: string;
}

/**
 * Follow up while another chat run is active.
 */
export interface ChatFollowUpRequest {
  action: 'follow_up';
  conversationId: string;
  mode: ChatFollowUpMode;
  message: {
    clientMessageId?: string;
    input: ChatRequestHuman;
  };
  target?: ChatTarget;
  state?: ChatState;
}

/**
 * Discriminated union of all chat request actions.
 * Maps to the server-side `TChatRequest` (v2) validated by `RunCreateStreamHandler`.
 */
export type ChatRequest =
  | ChatSendRequest
  | ChatResumeRequest
  | ChatRetryRequest
  | ChatFollowUpRequest;

/**
 * Legacy chat request format (v1).
 * The server normalizes this into a v2 {@link ChatRequest} automatically.
 * Prefer the v2 format for new code.
 */
export interface LegacyChatRequest {
  input: ChatRequestHuman;
  state?: ChatState;
  agentKey?: string;
  projectId?: string;
  projectSelection?: ProjectSelection;
  conversationId?: string;
  environmentId?: string;
  id?: string;
  executionId?: string;
  confirm?: boolean;
  command?: {
    resume?: unknown;
    update?: unknown;
    toolCalls?: unknown[];
    agentKey?: string;
  };
  retry?: boolean;
  sandboxEnvironmentId?: string;
}

/**
 * All accepted run input formats.
 * The server accepts both v2 {@link ChatRequest} and {@link LegacyChatRequest}.
 */
export type RunInput = ChatRequest | LegacyChatRequest;

export type SandboxManagedServiceStatus =
  | "starting"
  | "running"
  | "stopping"
  | "stopped"
  | "failed"
  | "lost";

export type SandboxManagedServiceTransportMode = "none" | "http";

export type SandboxManagedServiceEnvEntry = {
  name: string;
  value: string;
};

export type SandboxManagedServiceStartInput = {
  name: string;
  command: string;
  cwd?: string | null;
  port?: number | null;
  previewPath?: string | null;
  readyPattern?: string | null;
  env?: SandboxManagedServiceEnvEntry[];
  replaceExisting?: boolean;
};

export type SandboxManagedServiceLogs = {
  stderr: string;
  stdout: string;
};

export type SandboxManagedServicePreviewSession = {
  expiresAt: string;
  previewUrl: string;
};

export interface SandboxManagedService {
  id?: string;
  conversationId: string;
  provider: string;
  name: string;
  command: string;
  workingDirectory: string;
  requestedPort?: number | null;
  actualPort?: number | null;
  previewPath?: string | null;
  status: SandboxManagedServiceStatus;
  runtimeRef?: unknown;
  transportMode?: SandboxManagedServiceTransportMode | null;
  ownerExecutionId?: string | null;
  ownerAgentKey?: string | null;
  startedAt?: string | null;
  stoppedAt?: string | null;
  exitCode?: number | null;
  signal?: string | null;
  metadata?: unknown;
  previewUrl?: string | null;
}

// Conversation types
export type Pagination<T> = {
  items: T[];
  total: number;
};

export type ChatConversationStatus = ThreadStatus;

export type ThreadGoalStatus =
  | "active"
  | "paused"
  | "blocked"
  // Reserved for future usage-quota enforcement. The backend does not emit this status yet.
  | "usage_limited"
  | "budget_limited"
  | "complete";

export type ThreadGoalUserStatus = Extract<
  ThreadGoalStatus,
  "active" | "paused"
>;

export type ChatConversationFrom =
  | "platform"
  | "webapp"
  | "debugger"
  | "knowledge"
  | "job"
  | "api"
  | "feishu"
  | "lark"
  | "dingtalk"
  | "wecom";

export type ChatConversationOptions = Record<string, unknown> & {
  projectSelection?: ProjectSelection;
  runtimeResources?: RuntimeResourcesSelection;
  resourceSkills?: RuntimeResourceSkillReference[];
  runtimeCapabilities?: RuntimeCapabilitiesSelection | null;
};

export interface ChatConversation {
  /** Present on personal sidebar listings. Never write through conversations.update. */
  sidebar?: ConversationSidebarState;
  branchSource?: ConversationBranchSource | null;
  id: string;
  threadId: string;
  title?: string;
  status?: ChatConversationStatus;
  from?: ChatConversationFrom;
  fromEndUserId?: string;
  options?: ChatConversationOptions;
  error?: string;
  operation?: Record<string, unknown>;
  xpertId?: string;
  projectId?: string;
  taskId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type ChatConversationFileStatus =
  | "uploaded"
  | "scanning"
  | "parsing"
  | "ready"
  | "partial"
  | "failed";

export type ChatConversationFilePurpose =
  | "chat_attachment"
  | "workspace"
  | "knowledge";

export type ChatConversationFileParseMode = "auto" | "fast" | "deep" | "none";

/**
 * Agent-readable file attached to a conversation.
 */
export interface ChatConversationFile {
  id: string;
  storageFileId?: string;
  conversationId?: string;
  threadId?: string;
  projectId?: string;
  xpertId?: string;
  originalName?: string;
  fileName?: string;
  mimeType?: string;
  size?: number;
  purpose: ChatConversationFilePurpose;
  parseMode: ChatConversationFileParseMode;
  status: ChatConversationFileStatus;
  capabilities?: string[];
  workspacePath?: string;
  summary?: string;
  error?: string;
  parsedAt?: string;
  failedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ThreadGoal {
  id: string;
  conversationId: string;
  threadId: string;
  objective: string;
  status: ThreadGoalStatus;
  tokensUsed: number;
  elapsedSeconds: number;
  continuationCount: number;
  statusUpdatedAt?: string | null;
  completedAt?: string | null;
  blockedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export type ChatTaskSummaryAgent = {
  id: string;
  parentId?: string;
  level: number;
  agentKey?: string;
  title: string;
  status?:
    | "running"
    | "success"
    | "error"
    | "pending"
    | "timeout"
    | "interrupted";
  elapsedTime?: number;
  error?: string;
  messageId?: string;
  updatedAt?: string;
};

export type ChatTaskSummaryPending = {
  id: string;
  kind: "approval" | "user_input" | "follow_up";
  title: string;
  description?: string;
  messageId?: string;
  createdAt?: string;
};

export type ChatTaskSummarySection =
  | "fileChanges"
  | "outputs"
  | "sources"
  | "agents"
  | "pending";

export type ChatTaskSummarySectionItem =
  | ChatFileChange
  | ChatTaskSummaryOutput
  | ChatTaskSummarySource
  | ChatTaskSummaryAgent
  | ChatTaskSummaryPending;

export type ChatTaskSummaryList<T> = {
  items: T[];
  total: number;
};

export type ChatTaskSummarySnapshot = {
  version: 1;
  conversationId: string;
  threadId: string;
  task: {
    goal?: ThreadGoal | null;
    plan?: ChatTaskSummaryPlan;
    todos?: ChatTaskSummaryTodos;
  };
  fileChanges?: ChatTaskSummaryList<ChatFileChange>;
  outputs: ChatTaskSummaryList<ChatTaskSummaryOutput>;
  sources: ChatTaskSummaryList<ChatTaskSummarySource>;
  agents: ChatTaskSummaryList<ChatTaskSummaryAgent>;
  pending: ChatTaskSummaryList<ChatTaskSummaryPending>;
  updatedAt: string;
};

export type ChatTaskSummarySectionPage = {
  section: ChatTaskSummarySection;
  items: ChatTaskSummarySectionItem[];
  total: number;
  offset: number;
  limit: number;
};

export interface ThreadGoalSetRequest {
  objective: string;
}

export interface ThreadGoalPatchRequest {
  objective?: string;
  status?: ThreadGoalUserStatus;
}

/** Execution identity and presentation metadata; unknown legacy calls remain unclassified. */
export interface ChatAgentRunSummary {
  /** Root execution of the assistant reply, including historical snapshots. */
  isRoot?: boolean;
  id: string;
  parentId?: string;
  type?: string;
  category?: string;
  agentKey?: string;
  xpertId?: string;
  xpertName?: string;
  avatar?: {
    url?: string;
    background?: string;
    emoji?: { id?: string; colons?: string; unified?: string };
    useNotoColor?: boolean;
  };
  title?: string;
  invocationKind?: "external_assistant" | "sub_agent";
  model?: string;
  status?: string;
  elapsedTime?: number;
  inputs?: unknown;
  error?: string;
  createdAt?: string;
  updatedAt?: string;
}

/** Graph position saved before a human input ran; lets that input be edited into a new branch. */
export type ChatMessageInputCheckpoint = {
  version: 1;
  checkpoint: { threadId: string; checkpointNs: string; checkpointId: string } | null;
  graphRevision: string;
};

export interface ChatMessage {
  parentId?: string | null;
  historical?: boolean;
  branching?: ChatMessageBranching;
  id: string;
  conversationId?: string;
  role?: string;
  content?: unknown;
  reasoning?: unknown;
  status?: string;
  error?: string;
  executionId?: string;
  createdAt?: string;
  updatedAt?: string;
  taskSummary?: ChatTaskSummaryContribution;
  agentRuns?: ChatAgentRunSummary[];
  /** Assistant model id used for this historical human message. */
  model?: string;
  /** `null` means the server has no saved checkpoint for this input, so it cannot be branched. */
  inputCheckpoint?: ChatMessageInputCheckpoint | null;
}

export type ChatMessageFeedbackRating = "like" | "dislike";

export interface ChatMessageFeedback {
  id: string;
  conversationId?: string;
  messageId?: string;
  rating?: ChatMessageFeedbackRating;
  content?: string;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Represents a file stored on the server.
 * Returned by the file upload API.
 */
export interface StorageFile {
  id: string;
  /** File storage path/key */
  file: string;
  /** File access URL */
  url?: string;
  /** Original filename */
  originalName?: string;
  /** File encoding */
  encoding?: string;
  /** File size in bytes */
  size?: number;
  /** MIME type */
  mimetype?: string;
  /** File storage provider (LOCAL, S3, OSS, etc.) */
  storageProvider?: string;
  createdAt?: string;
  updatedAt?: string;
}
