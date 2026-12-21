import { it, expect, vi } from 'vitest';
import { Client } from '../index.js';

it('routes setup through the AI module and sends each write only once even on a gateway failure', async () => {
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockImplementation(
      async (_url, init) =>
        new Response('{}', {
          status: init?.method === 'POST' && String(_url).match(/create$|apply$/) ? 503 : 200,
        })
    );
  const client = new Client({
    apiUrl: 'https://xpert.example/api/ai',
    callerOptions: { fetch, maxRetries: 3 },
  });
  const selection = {
    projectType: { applicationKey: 'demo:app', projectTypeKey: 'coding' },
    entryXpertId: 'entry',
    choice: { sopKey: 'demo@1', templateRef: 'demo@1.0', contributionKey: 'demo' },
    appointmentIds: {},
    previewDigest: 'digest',
  };
  const input = {
    ...selection,
    requestId: 'request',
    name: 'test',
    initialSettings: { parameters: {} },
  };
  await client.projects.previewSetup(input);
  await expect(client.projects.createWithSetup(input)).rejects.toMatchObject({ status: 503 });
  await client.projects.previewExistingSetup('old', selection);
  await expect(
    client.projects.applySetup('old', { ...selection, confirmInstallationLink: true })
  ).rejects.toMatchObject({ status: 503 });
  await client.projects.getSetupBinding('old', 'expected');
  expect(fetch.mock.calls.map(([url]) => String(url).split('/api/ai/projects/')[1])).toEqual([
    'pipeline-setup/preview',
    'pipeline-setup/create',
    'old/pipeline-setup/preview',
    'old/pipeline-setup/apply',
    'old/pipelines/configurations/expected?protocol=3',
  ]);
});
