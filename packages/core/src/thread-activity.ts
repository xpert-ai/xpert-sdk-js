import { isThreadControlView, type ThreadControlView } from './thread-control-view.js';
import type { TMessageContentResourceCard } from './resource-card.js';
import { HTTPError } from './utils/async_caller.js';

/** Terminal SSE error; status preserves HTTP retry and authorization semantics. */
export interface ThreadActivityError {
  version: 1;
  status: number;
  message: string;
}

export function activityStreamError(data: unknown): Error {
  if (data && typeof data === 'object' &&
      'version' in data && data.version === 1 &&
      'status' in data && typeof data.status === 'number' &&
      Number.isInteger(data.status) && data.status >= 400 && data.status <= 599 &&
      'message' in data && typeof data.message === 'string') {
    return new HTTPError(data.status, data.message);
  }
  // Older servers send plain text. Preserve it, but never infer a status from localized copy.
  return new Error(typeof data === 'string' ? data : 'Thread activity stream failed.');
}

/** Complete discovery snapshot. Reconnect replaces discovery state; tokens use runs.joinStream. */
export interface ThreadActivitySnapshot {
  version: 1;
  threadId: string;
  controlView?: ThreadControlView;
  runs: Array<{ id: string; status: string; updatedAt: string; createdAt: string; messageRevision: string; messageCount?: number }>;
  /** Complete child execution index for this thread. An omitted index means discovery is unavailable. */
  agentRuns?: import('./agent-transcript.js').AgentRunSummary[];
  backgroundTasks?: BackgroundTaskSummary[];
  cards: TMessageContentResourceCard[];
}

export function isThreadActivitySnapshot(value: unknown): value is ThreadActivitySnapshot {
  if (!value || typeof value !== 'object' || !('version' in value) || value.version !== 1 ||
      !('threadId' in value) || typeof value.threadId !== 'string' ||
      !('runs' in value) || !Array.isArray(value.runs) ||
      !('cards' in value) || !Array.isArray(value.cards)) return false;
  if ('controlView' in value && value.controlView !== undefined && !isThreadControlView(value.controlView)) return false;
  if ('agentRuns' in value && value.agentRuns !== undefined &&
      (!Array.isArray(value.agentRuns) || !value.agentRuns.every((item: unknown) =>
        !!item && typeof item === 'object' && !('inputs' in item) &&
        'id' in item && typeof item.id === 'string' && item.id.length > 0 &&
        'invocationKind' in item && (item.invocationKind === 'sub_agent' || item.invocationKind === 'external_assistant') &&
        'transcriptVersion' in item && typeof item.transcriptVersion === 'number' &&
        Number.isSafeInteger(item.transcriptVersion) && item.transcriptVersion >= 0))) return false;
  if ('backgroundTasks' in value && value.backgroundTasks !== undefined &&
      (!Array.isArray(value.backgroundTasks) || !value.backgroundTasks.every(isBackgroundTask))) return false;
  // Card payloads use the shared resource-card parser at the rendering boundary.
  return value.runs.every((run: unknown) => !!run && typeof run === 'object' &&
    'id' in run && typeof run.id === 'string' &&
    'status' in run && typeof run.status === 'string' &&
    'createdAt' in run && typeof run.createdAt === 'string' &&
    'updatedAt' in run && typeof run.updatedAt === 'string' &&
    'messageRevision' in run && typeof run.messageRevision === 'string' &&
    (!('messageCount' in run) || run.messageCount === undefined ||
      (typeof run.messageCount === 'number' && Number.isSafeInteger(run.messageCount) && run.messageCount >= 0)));
}

/** A separately authorized Assistant Task attempt. IDs refer to its original job, never a child run. */
export interface BackgroundTaskSummary {
  id: string
  conversationId: string
  threadId: string
  title: string
  /** Configured avatar of the Agent executing this task. */
  avatar?: import('./schema.js').ChatAgentRunSummary['avatar']
  attempt: number
  status: string
  createdAt: string
  updatedAt: string
  transcriptVersion: number
  sourceExecutionId?: string
  anchorMessageId?: string
  businessOutcome?: { status: string }
}

function isBackgroundTask(value: unknown): value is BackgroundTaskSummary {
  if (!value || typeof value !== 'object' || 'inputs' in value || 'prompt' in value) return false;
  const item = value as Partial<BackgroundTaskSummary>;
  if (item.avatar !== undefined) {
    const avatar = item.avatar;
    if (!avatar || typeof avatar !== 'object' || Array.isArray(avatar)) return false;
    if (avatar.useNotoColor !== undefined && typeof avatar.useNotoColor !== 'boolean') return false;
    const emoji = avatar.emoji;
    if (emoji !== undefined && (!emoji || typeof emoji !== 'object' || Array.isArray(emoji))) return false;
    if ([avatar.url, avatar.background, emoji?.id, emoji?.colons, emoji?.unified]
      .some(field => field !== undefined && typeof field !== 'string')) return false;
  }
  if (item.businessOutcome !== undefined && (!item.businessOutcome || typeof item.businessOutcome.status !== 'string')) return false;
  if ([item.anchorMessageId, item.sourceExecutionId].some(field => field !== undefined && (typeof field !== 'string' || !field.trim()))) return false;
  return [item.id, item.conversationId, item.threadId, item.title, item.status, item.createdAt, item.updatedAt]
    .every(field => typeof field === 'string' && field.trim().length > 0) &&
    Number.isSafeInteger(item.attempt) && (item.attempt ?? 0) > 0 &&
    Number.isSafeInteger(item.transcriptVersion) && (item.transcriptVersion ?? -1) >= 0;
}
