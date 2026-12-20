import { describe, expect, it, vi } from 'vitest';
import { Client } from '../index.js';

describe('agent transcripts', () => {
  it('uses the SDK transport, URL encoding and separate listing and activity cursors', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockImplementation(
      async () =>
        new Response(
          JSON.stringify({
            items: [],
            hasMore: false,
            nextCursor: 100,
          }),
          { headers: { 'content-type': 'application/json' } }
        )
    );
    const client = new Client({ apiUrl: 'https://example.org/api/ai', callerOptions: { fetch } });
    expect(Client.supportsAgentTranscript).toBe(true);
    const controller = new AbortController();
    await client.runs.listAgentRuns('thread', { invocationKind: 'sub_agent', limit: 10 });
    const list = new URL(String(fetch.mock.calls[0][0]));
    expect(list.pathname).toBe('/api/ai/threads/thread/agent-runs');
    expect(list.searchParams.get('invocationKind')).toBe('sub_agent');
    await client.runs.getTranscript('a/b', 'child', { after: 100, signal: controller.signal });
    const page = new URL(String(fetch.mock.calls[1][0]));
    expect(page.pathname).toBe('/api/ai/threads/a%2Fb/runs/child/transcript');
    expect(page.searchParams.get('after')).toBe('100');
    controller.abort();
    expect(fetch.mock.calls[1][1]?.signal?.aborted).toBe(true);
  });
});
