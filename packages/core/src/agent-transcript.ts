export type AgentRunSummary = {
  id: string;
  parentId?: string;
  title?: string;
  /** Short display label for this task, separate from the assistant name. */
  taskTitle?: string;
  /** Nearest visible delegated parent and top-level delegated call. */
  parentRunId?: string;
  rootRunId?: string;
  /** Main conversation message containing the top-level call. */
  anchorMessageId?: string;
  invocationKind: 'sub_agent' | 'external_assistant';
  sourceToolCallId?: string;
  avatar?: unknown;
  createdAt?: string;
  updatedAt?: string;
  status?: string;
  elapsedTime?: number;
  error?: string;
  businessOutcome?: unknown;
  worker?: {
    context: 'fork' | 'task';
    returnMode: 'sync' | 'async';
    notification?: string;
    /** Root execution that consumed this worker result in a separate assistant turn. */
    continuationExecutionId?: string;
  };
  lastActivity?: {
    type: 'message' | 'tool' | 'result';
    preview: string;
    createdAt: string;
  };
  transcriptVersion: number;
};

export type AgentTranscriptItem = {
  id: string;
  firstSeq: number;
  seq: number;
  role: 'assistant' | 'user';
  content: Array<{ type: string; id?: string; [field: string]: unknown }>;
};

export type AgentTranscriptPage = {
  run: AgentRunSummary;
  items: AgentTranscriptItem[];
  nextCursor: number;
  hasMore: boolean;
  incomplete?: boolean;
};

export type AgentRunPage = {
  items: AgentRunSummary[];
  nextCursor: number;
  hasMore: boolean;
};
