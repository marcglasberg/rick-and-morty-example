import { CombinedError } from '@urql/core';
import { DependencyError } from '../src/core/dependencies/dependencies';
import { RealDependencies } from '../src/core/dependencies/real-dependencies';

// Exercise the real urql exchange without contacting the public API.
function respond(body: string, status = 200) {
  jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(body, {
    status,
    headers: { 'Content-Type': 'application/json' },
  }));
}

afterEach(() => { jest.restoreAllMocks(); });

test.each([
  ['an aborted request', 'AbortError', false],
  ['a network failure', 'TypeError', true],
] as const)(`
Given %s before any HTTP response.
When a card is requested.
Then the service retains the cause and classifies retryability correctly.
`, async (_, name, retryable) => {
  const failure = Object.assign(new Error('Request failed'), { name });
  jest.spyOn(globalThis, 'fetch').mockRejectedValue(failure);
  await expect(new RealDependencies().loadCard('6')).rejects.toMatchObject({
    retryable,
    cause: { networkError: failure },
  });
});

test.each([
  [408, true], [429, true], [500, true], [502, true], [503, true], [504, true],
  [400, false], [401, false], [403, false], [404, false],
] as const)(`
Given HTTP status %i.
When the card list request fails.
Then the dependency classifies retryability as %s and retains the original error.
`, async (status, retryable) => {
  respond('Service error', status);
  await expect(new RealDependencies().loadCards({ page: 1 })).rejects.toMatchObject({
    retryable,
    cause: expect.any(CombinedError),
  });
});

test.each([
  ['a GraphQL error', '{"data":{"character":null},"errors":[{"message":"Invalid query"}]}'],
  ['malformed JSON', '{'],
  ['a missing field', '{"data":{}}'],
  ['an incomplete card', '{"data":{"character":{"id":"6"}}}'],
])(`
Given a successful HTTP response with %s.
When the detail request completes.
Then it fails permanently instead of reporting a missing card.
`, async (_, body) => {
  respond(body);
  const request = new RealDependencies().loadCard('6');
  await expect(request).rejects.toBeInstanceOf(DependencyError);
  await expect(request).rejects.toMatchObject({ retryable: false });
});

test(`
Given the API omits page totals.
When the list loads.
Then the dependency rejects the page without requesting a retry.
`, async () => {
  respond('{"data":{"characters":{"info":{},"results":[]}}}');
  await expect(new RealDependencies().loadCards({ page: 1 })).rejects.toMatchObject({
    retryable: false,
  });
});

test(`
Given the API explicitly returns a null character without errors.
When the card is requested.
Then the service reports that it does not exist.
`, async () => {
  respond('{"data":{"character":null}}');
  await expect(new RealDependencies().loadCard('999999')).resolves.toBeNull();
});
