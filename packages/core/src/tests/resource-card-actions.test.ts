import { describe, expect, it, vi } from 'vitest';
import { Client } from '../client.js';
import type { ResourceCardActionRequest, ResourceCardActionResult } from '../resource-card-action.js';

const request: ResourceCardActionRequest = {
  protocolVersion: 1,
  actionId: 'inventory:resource-card.confirm',
  groupId: 'group',
  messageId: 'public-message',
  cardId: 'alias',
  requestId: 'attempt',
  idempotencyKey: 'intent',
  expectedRevision: 3,
  input: { recipientId: 'member', ticket: 'grant', confirmed: true },
};

function setup(fetch: typeof globalThis.fetch) {
  return new Client({
    apiUrl: 'https://example.test/api/ai',
    callerOptions: { fetch, maxRetries: 3 },
    onRequest: (_, init) => ({ ...init, headers: { Authorization: 'Bearer session' } }),
  });
}

describe('resource card gateway', () => {
  it('posts to the dedicated endpoint with the same auth hooks and returns structured receipts', async () => {
    const result: ResourceCardActionResult = {
      protocolVersion: 1, actionId: request.actionId, idempotencyKey: request.idempotencyKey,
      outcome: 'unknown', messageKey: 'resourceCard.actions.unknown', retryable: false,
    };
    const fetch = vi.fn<typeof globalThis.fetch>().mockImplementation(async () => Response.json(result));
    const client = setup(fetch);
    const signal = new AbortController().signal;
    await expect(client.forGroupWorkbench('group').resourceCards.execute(request, { signal })).resolves.toEqual(result);
    expect(fetch).toHaveBeenCalledOnce();
    const [url, init] = fetch.mock.calls[0];
    expect(String(url)).toBe('https://example.test/api/ai/resource-cards/actions');
    expect(init?.method).toBe('POST');
    expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer session');
    expect(init?.signal).toBeDefined();
    expect(JSON.parse(String(init?.body))).toEqual(request);
  });

  it('never replays an ambiguous confirmation even with retries enabled globally', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockImplementation(async () => new Response('', { status: 500 }));
    await expect(setup(fetch).resourceCards.execute(request)).rejects.toThrow();
    expect(fetch).toHaveBeenCalledOnce();
  });
});
