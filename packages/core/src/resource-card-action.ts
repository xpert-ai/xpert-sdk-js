/** A resource operation can require a narrower scope than its containing card. */
export type ResourceCardActionScope =
  /** A visible message and its original resource binding. */
  | 'message'
  /** A current member of the receiving group. */
  | 'group'
  /** An authorized participant of the bound project. */
  | 'project';

export type ResourceCardActionConfirmation =
  /** No confirmation grant is needed. */
  | 'none'
  /** A new, explicit user decision is required. */
  | 'human';

/** Declarative A2UI offer. Only the server can authorize execution. */
export interface ResourceCardActionDeclaration {
  id: string;
  title: { en_US: string; zh_Hans?: string; zh_Hant?: string };
  /** Only authenticated server execution is supported. */
  execution: 'server';
  /** The action is bound to this resource projection. */
  target: 'resource-card';
  inputSchema?: Record<string, unknown>;
  confirmation: ResourceCardActionConfirmation;
  enabled?: boolean;
  requiredScopes?: ResourceCardActionScope[];
}

export interface ResourceCardActionRequest {
  /** Wire format of the request. */
  protocolVersion: 1;
  actionId: string;
  cardId: string;
  messageId: string;
  groupId?: string;
  assistantId?: string;
  conversationId?: string;
  expectedRevision?: number;
  requestId: string;
  idempotencyKey: string;
  input: Record<string, unknown>;
  locale?: string;
}

export type ResourceCardActionOutcome =
  /** Execution produced an authoritative receipt. */
  | 'success'
  /** The caller lacks access. */
  | 'forbidden'
  /** The request failed validation. */
  | 'invalid'
  /** The source or its revision changed. */
  | 'stale'
  /** Side effects could not be confirmed. Never replay automatically. */
  | 'unknown';

export interface ResourceCardActionResult {
  /** Wire format of the receipt. */
  protocolVersion: 1;
  actionId: string;
  outcome: ResourceCardActionOutcome;
  messageKey: string;
  messageParams?: Record<string, string | number | boolean>;
  data?: Record<string, unknown>;
  revision?: number;
  retryable: boolean;
  idempotencyKey: string;
}
