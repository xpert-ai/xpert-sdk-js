import { expect, it, vi } from 'vitest';
import { Client, type XpertProjectCreateInput } from '../index.js';

it('uses the interactive AI routes and never repeats a manual confirmation', async () => {
  const input: XpertProjectCreateInput = {
    name: 'Demo',
    xpertIds: ['entry', 'partner'],
    projectType: { applicationKey: 'demo', projectTypeKey: 'demo-project' },
  };
  const fetch = vi.fn<typeof globalThis.fetch>().mockImplementation(async (_, init) =>
    new Response('{}', { status: init?.method === 'POST' ? 503 : 200 })
  );
  const client = new Client({ apiUrl: 'https://xpert.example/api/ai', callerOptions: { fetch, maxRetries: 3 } });
  const scope = { entryXpertId: 'entry', viewKey: 'demo/view' };
  await client.projects.types({ xpertId: scope.entryXpertId, purpose: 'creation' });
  await client.projects.assistants({ xpertId: scope.entryXpertId, viewKey: scope.viewKey });
  await expect(client.projects.create(input, scope)).rejects.toMatchObject({ status: 503 });
  expect(fetch.mock.calls.map(([url]) => new URL(String(url)).pathname)).toEqual([
    '/api/ai/projects/types',
    '/api/ai/projects/assistants',
    '/api/ai/projects',
  ]);
  expect(new URL(String(fetch.mock.calls[0][0])).search).toBe('?xpertId=entry&purpose=creation');
  expect(new URL(String(fetch.mock.calls[1][0])).searchParams.get('viewKey')).toBe(scope.viewKey);
  expect(new URL(String(fetch.mock.calls[2][0])).searchParams.get('entryXpertId')).toBe('entry');
  expect(JSON.parse(String(fetch.mock.calls[2][1]?.body))).toEqual(input);
});
