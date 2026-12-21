import { isThreadActivitySnapshot, type ThreadActivitySnapshot } from './thread-activity.js';

function invalid(): never {
  throw new Error('Invalid thread activity index. Reconnect for a complete snapshot.');
}

/** State belongs to one HTTP stream. A reconnect cannot apply a delta from an earlier subscription. */
export function activityIndexReader(threadId: string) {
  let previous: { id: string; snapshot: ThreadActivitySnapshot; avatars: object[] } | undefined;
  return (id: string | undefined, frame: unknown): ThreadActivitySnapshot => {
    if (
      !id ||
      !frame ||
      typeof frame !== 'object' ||
      !('threadId' in frame) ||
      frame.threadId !== threadId
    )
      invalid();
    const data = frame as Record<string, unknown>;
    const base = data.baseId === undefined ? undefined : previous;
    if (
      data.baseId !== undefined &&
      (!base || base.id !== data.baseId || data.avatars !== undefined)
    )
      invalid();
    const avatars = base ? base.avatars : data.avatars;
    if (
      !Array.isArray(avatars) ||
      avatars.some((a) => !a || typeof a !== 'object' || Array.isArray(a))
    )
      invalid();

    const rows = (key: 'runs' | 'agentRuns' | 'backgroundTasks') => {
      const entries = data[key];
      if (entries === undefined) return undefined;
      if (!Array.isArray(entries)) invalid();
      return entries.map((entry: unknown, position) => {
        if (typeof entry === 'number') {
          const prior = base?.snapshot[key]?.[position];
          if (entry !== position || !prior) invalid();
          return prior;
        }
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) invalid();
        if (!('avatar' in entry)) return entry;
        const index = entry.avatar;
        if (typeof index !== 'number' || !Number.isSafeInteger(index) || !avatars[index]) invalid();
        return { ...entry, avatar: avatars[index] };
      });
    };
    const { baseId: _baseId, avatars: _avatars, ...fields } = data;
    const snapshot: unknown = {
      ...fields,
      runs: rows('runs'),
      ...('agentRuns' in fields && { agentRuns: rows('agentRuns') }),
      ...('backgroundTasks' in fields && { backgroundTasks: rows('backgroundTasks') }),
    };
    if (!isThreadActivitySnapshot(snapshot)) invalid();
    previous = { id, snapshot, avatars };
    return snapshot;
  };
}
