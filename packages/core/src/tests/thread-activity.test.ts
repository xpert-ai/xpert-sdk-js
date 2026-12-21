import { describe, expect, it, vi } from 'vitest';
import { Client, type ConversationResourceCard, type ResourceCardOpenTarget, type ThreadActivitySnapshot } from '../index.js';
import { isThreadActivitySnapshot } from '../thread-activity.js';

const openTargets: ResourceCardOpenTarget[] = [
  { target: 'workbench.view', viewKey: 'results' },
  { target: 'assistant.project', viewKey: 'results', projectId: 'project' },
  { target: 'workbench.file', viewKey: 'results', fileKey: 'export', targetId: 'version' },
  {
    target: 'workbench.file', viewKey: 'results', fileKey: 'export', targetId: 'version',
    previewFile: { viewKey: 'results', fileKey: 'export-pdf', targetId: 'version' },
  },
];

describe('thread activity subscriptions', () => {
  it.each([401, 403, 404, 429, 500, 503])('throws SSE status %i instead of silently ending the subscription', async (status) => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response(
      `event: error\ndata: ${JSON.stringify({ version: 1, status, message: 'read failed' })}\n\n`,
      { headers: { 'content-type': 'text/event-stream' } },
    ));
    const client = new Client({ apiUrl: 'https://xpert.example/api/ai', callerOptions: { fetch, maxRetries: 0 } });
    await expect(client.threads.watchActivity('branch').next()).rejects.toMatchObject({ status, text: 'read failed' });
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it.each(['The requested record was not found', { version: 1, status: '404', message: 'bad status' }, null])(
    'surfaces legacy or malformed error events without guessing a status: %j', async (payload) => {
      const client = new Client({ apiUrl: 'https://xpert.example/api/ai', callerOptions: { fetch: async () => new Response(
        `event: error\ndata: ${typeof payload === 'string' ? payload : JSON.stringify(payload)}\n\n`,
        { headers: { 'content-type': 'text/event-stream' } },
      ) } });
      const error = await client.threads.watchActivity('branch').next().catch((value: unknown) => value);
      expect(error).toBeInstanceOf(Error);
      expect(error).not.toHaveProperty('status');
      if (typeof payload === 'string') expect(error).toHaveProperty('message', payload);
    },
  );
  it('preserves an authorization revocation after a successful snapshot and cancels the reader', async () => {
    const cancel = vi.fn();
    const snapshot = { version: 1, threadId: 'branch', cards: [], runs: [] };
    const client = new Client({ apiUrl: 'https://xpert.example/api/ai', callerOptions: { fetch: async () => new Response(
      new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(
            `event: thread.snapshot\ndata: ${JSON.stringify(snapshot)}\n\nevent: error\ndata: ${JSON.stringify({ version: 1, status: 403, message: 'revoked' })}\n\n`,
          ));
        }, cancel,
      }), { headers: { 'content-type': 'text/event-stream' } },
    ) } });
    const stream = client.threads.watchActivity('branch');
    expect((await stream.next()).value).toEqual(snapshot);
    await expect(stream.next()).rejects.toMatchObject({ status: 403 });
    await vi.waitFor(() => expect(cancel).toHaveBeenCalledOnce());
  });
  it.each([undefined, 0, 1, 100])('accepts legacy and complete message counts: %s', (messageCount) => {
    expect(isThreadActivitySnapshot({ version: 1, threadId: 'thread', cards: [], runs: [{
      id: 'run', status: 'success', createdAt: '', updatedAt: '', messageRevision: '',
      ...(messageCount === undefined ? {} : { messageCount }),
    }] })).toBe(true);
  });
  it.each([-1, 0.5, '1', null, Number.MAX_SAFE_INTEGER + 1])('rejects invalid message counts: %s', (messageCount) => {
    expect(isThreadActivitySnapshot({ version: 1, threadId: 'thread', cards: [], runs: [{
      id: 'run', status: 'success', createdAt: '', updatedAt: '', messageRevision: '', messageCount,
    }] })).toBe(false);
  });
  it.each(openTargets)('preserves $target cards in abortable activity snapshots with a separate cursor', async (open) => {
    const card: ConversationResourceCard = {
      group: { key: 'report', title: 'Financial statements' },
      css: '.title { font-weight: 600; }',
      resource: { namespace: 'plugin', type: 'report', id: 'report' },
      title: 'Results', open,
      content: [
        { kind: 'fields', fields: [{ label: 'Status', value: 'Accepted' }] },
        { kind: 'image-gallery', images: [{ id: 'image', title: 'Plan', file: { viewKey: 'results', fileKey: 'image', targetId: 'version' } }] },
        { kind: 'file-list', files: [{ id: 'file', title: 'Report', description: 'PDF', file: { viewKey: 'results', fileKey: 'report', targetId: 'version' } }] },
      ],
    };
    const data: ThreadActivitySnapshot = {
      version: 1, threadId: 'thread', runs: [],
      cards: [
        { type: 'resource_card', id: 'card', data: card },
        { type: 'resource_card', id: 'second', data: {
          ...card, resource: { ...card.resource, id: 'second' }, group: { key: 'report' },
        } },
        { type: 'resource_card', id: 'standalone', data: {
          title: 'Standalone', resource: { ...card.resource, id: 'standalone' }, open,
        } },
      ],
    };
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response(
      `id: snapshot-1\nevent: thread.snapshot\ndata: ${JSON.stringify(data)}\n\n`,
      { headers: { 'content-type': 'text/event-stream' } },
    ));
    const client = new Client({ apiUrl: 'https://xpert.example/api/ai', callerOptions: { fetch } });
    const controller = new AbortController();
    const items = [];
    for await (const item of client.threads.watchActivity('thread', { signal: controller.signal, lastEventId: 'snapshot-0' })) items.push(item);
    expect(items).toEqual([data]);
    const [url, init] = fetch.mock.calls[0];
    expect((url as URL).pathname).toBe('/api/ai/threads/thread/stream');
    expect(init?.method).toBe('GET');
    expect(new Headers(init?.headers).get('Last-Event-ID')).toBe('snapshot-0');
    controller.abort();
    expect(init?.signal?.aborted).toBe(true);
  });
});

describe('agent activity discovery', () => {
  it('distinguishes unsupported, empty, and populated snapshots and rejects unsafe identities', () => {
    const base: ThreadActivitySnapshot = { version: 1, threadId: 't', runs: [], cards: [] };
    const run = { id: 'id', invocationKind: 'sub_agent', transcriptVersion: 0 } as const;
    expect(isThreadActivitySnapshot(base)).toBe(true);
    expect(isThreadActivitySnapshot({ ...base, agentRuns: [] })).toBe(true);
    expect(isThreadActivitySnapshot({ ...base, agentRuns: [run, { ...run, id: 'expert', invocationKind: 'external_assistant' }] })).toBe(true);
    for (const invalid of [{ id: '' }, { invocationKind: 'root' }, { inputs: 'private' }, { transcriptVersion: -1 }, { transcriptVersion: 0.5 }]) {
      expect(isThreadActivitySnapshot({ ...base, agentRuns: [{ ...run, ...invalid }] })).toBe(false);
    }
  });
});

describe('independent background tasks', () => {
  const task = {
    id: 'attempt-2', title: 'Illustration', attempt: 2, conversationId: 'job', threadId: 'job-thread',
    createdAt: '2026-01-01', updatedAt: '2026-01-02', status: 'success', transcriptVersion: 42,
  };
  const snapshot = { version: 1, threadId: 'origin', runs: [], cards: [] };
  it('keeps attempt discovery separate and rejects unsafe or malformed entries', () => {
    expect(isThreadActivitySnapshot({ ...snapshot, backgroundTasks: [task] })).toBe(true);
    const avatar = { url: '/illustrator.webp', emoji: { id: 'smile' } };
    expect(isThreadActivitySnapshot({ ...snapshot, backgroundTasks: [{ ...task, avatar }] })).toBe(true);
    for (const invalid of [[], { url: 42 }, { emoji: { id: false } }]) {
      expect(isThreadActivitySnapshot({ ...snapshot, backgroundTasks: [{ ...task, avatar: invalid }] })).toBe(false);
    }
    for (const patch of [{ inputs: {} }, { prompt: 'private' }, { threadId: '' }, { anchorMessageId: [] }, { businessOutcome: {} }, { attempt: 0 }, { transcriptVersion: -1 }]) {
      expect(isThreadActivitySnapshot({ ...snapshot, backgroundTasks: [{ ...task, ...patch }] })).toBe(false);
    }
  });

  it('loads a job through the authorized source thread with both target identifiers', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(Response.json({
      run: task, items: [], nextCursor: 0, hasMore: false,
    }));
    const client = new Client({ apiUrl: 'https://xpert.example/api/ai', callerOptions: { fetch, maxRetries: 0 } });
    const page = await client.runs.getTranscript('source', task.id, {
      background: true, targetConversationId: task.conversationId, targetThreadId: task.threadId,
    });
    expect(page.run.attempt).toBe(2);
    const url = new URL(String(fetch.mock.calls[0][0]));
    expect(url.pathname).toBe('/api/ai/threads/source/runs/attempt-2/transcript');
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      background: 'true', targetConversationId: 'job', targetThreadId: 'job-thread',
    });
  });
});

describe('per-connection activity index', () => {
  const first = {
    version: 1, threadId: 'source', cards: [], runs: [],
    agentRuns: ['sync','async','nested'].map((id) => ({
      id, invocationKind: 'sub_agent', avatar: 0, transcriptVersion: 1,
    })),
    backgroundTasks: [{
      id: 'job', title: 'Illustration', attempt: 1, createdAt: 'now', updatedAt: 'now', status: 'running',
      conversationId: 'job', threadId: 'worker', transcriptVersion: 1, avatar: 0,
    }],
  };
  const initial = { ...first, avatars: [{ url: '/illustration.webp' }] };
  const delta = { ...first, baseId: 'i0', agentRuns: [0, { ...first.agentRuns[1], status: 'success' }, 2], backgroundTasks: [0] };
  function watch(...frames: unknown[]) {
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response(
      frames.map((data, i) => 'id: i'+i+'\nevent: thread.index\ndata: '+JSON.stringify(data)+'\n\n').join(''),
      {headers: {'content-type': 'text/event-stream'}}
    ));
    const client = new Client({apiUrl:'https://xpert.example/api/ai',callerOptions:{fetch}});
    return {stream: client.threads.watchActivity('source'),fetch};
  }
  it('rebuilds complete snapshots through out-of-order completions, removals and a table reset', async () => {
    const {stream, fetch} = watch(initial,delta,{...delta,baseId:'i1',agentRuns:[0,1],backgroundTasks:[]},
      {...initial, avatars:[{url:'/new.webp'}]});
    const items = [];
    for await (const value of stream) items.push(value);
    expect((fetch.mock.calls[0][0] as URL).searchParams.get('activity_index')).toBe('1');
    expect(items[1].agentRuns?.[1]).toMatchObject({id:'async',status:'success',avatar:initial.avatars[0]});
    expect(items[1].backgroundTasks).toEqual(items[0].backgroundTasks);
    expect(items[2].agentRuns).toHaveLength(2);
    expect(items[2].backgroundTasks).toEqual([]);
    expect(items[3].backgroundTasks?.[0].avatar?.url).toBe('/new.webp');
    expect(items[0]).not.toHaveProperty('avatars');
  });
  it('requires a complete first frame after reconnect and rejects wrong bases and invalid references', async () => {
    await expect(watch(delta).stream.next()).rejects.toThrow(/activity index/);
    for (const change of [{baseId:'lost'}, {threadId:'other'}, {agentRuns:[1]}, {agentRuns:[{...first.agentRuns[0],avatar:1}]}, {runs:[0]}]) {
      const {stream} = watch(initial,{...delta,...change});
      await stream.next();
      await expect(stream.next()).rejects.toThrow(/activity index/);
    }
  });
});
