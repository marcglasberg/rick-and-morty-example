import { Bdd, Feature, val } from 'easy-bdd-tool-jest';
import { CombinedError } from '@urql/core';
import { DependencyError } from '../src/core/dependencies/dependencies';
import { RealDependencies } from '../src/core/dependencies/real-dependencies';

const feature = new Feature('Card API responses');

// Exercise the real urql exchange without contacting the public API.
function respond(body: string, status = 200) {
  jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(body, {
    status,
    headers: { 'Content-Type': 'application/json' },
  }));
}

afterEach(() => { jest.restoreAllMocks(); });

Bdd(feature)
  .scenario('Distinguish aborted requests from network failures')
  .given('<failure> before any HTTP response.')
  .when('a card is requested.')
  .then('the service retains <name> as the cause and sets retryable to <retryable>.')
  .example(val('failure', 'an aborted request'), val('name', 'AbortError'), val('retryable', false))
  .example(val('failure', 'a network failure'), val('name', 'TypeError'), val('retryable', true))
  .run(async (ctx) => {
    const name: string = ctx.example.val('name');
    const retryable: boolean = ctx.example.val('retryable');
    const failure = Object.assign(new Error('Request failed'), { name });
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(failure);
    await expect(new RealDependencies().loadCard('6')).rejects.toMatchObject({
      retryable,
      cause: { networkError: failure },
    });
  });

Bdd(feature)
  .scenario('Classify HTTP failures by status')
  .given('HTTP status <status>.')
  .when('the card list request fails.')
  .then('the dependency classifies retryability as <retryable> and retains the original error.')
  .example(val('status', 408), val('retryable', true))
  .example(val('status', 429), val('retryable', true))
  .example(val('status', 500), val('retryable', true))
  .example(val('status', 502), val('retryable', true))
  .example(val('status', 503), val('retryable', true))
  .example(val('status', 504), val('retryable', true))
  .example(val('status', 400), val('retryable', false))
  .example(val('status', 401), val('retryable', false))
  .example(val('status', 403), val('retryable', false))
  .example(val('status', 404), val('retryable', false))
  .run(async (ctx) => {
    const status: number = ctx.example.val('status');
    const retryable: boolean = ctx.example.val('retryable');
    respond('Service error', status);
    await expect(new RealDependencies().loadCards({ page: 1 })).rejects.toMatchObject({
      retryable,
      cause: expect.any(CombinedError),
    });
  });

Bdd(feature)
  .scenario('Reject invalid detail responses')
  .given('a successful HTTP response with <problem>.')
  .when('the detail request completes.')
  .then('it fails permanently instead of reporting a missing card.')
  .example(val('problem', 'a GraphQL error'), val('body', '{"data":{"character":null},"errors":[{"message":"Invalid query"}]}'))
  .example(val('problem', 'malformed JSON'), val('body', '{'))
  .example(val('problem', 'a missing field'), val('body', '{"data":{}}'))
  .example(val('problem', 'an incomplete card'), val('body', '{"data":{"character":{"id":"6"}}}'))
  .run(async (ctx) => {
    const body: string = ctx.example.val('body');
    respond(body);
    const request = new RealDependencies().loadCard('6');
    await expect(request).rejects.toBeInstanceOf(DependencyError);
    await expect(request).rejects.toMatchObject({ retryable: false });
  });

Bdd(feature)
  .scenario('Reject pages with missing totals')
  .given('the API omits page totals.')
  .when('the list loads.')
  .then('the dependency rejects the page without requesting a retry.')
  .run(async () => {
    respond('{"data":{"characters":{"info":{},"results":[]}}}');
    await expect(new RealDependencies().loadCards({ page: 1 })).rejects.toMatchObject({
      retryable: false,
    });
  });

Bdd(feature)
  .scenario('Recognize a missing character')
  .given('the API explicitly returns a null character without errors.')
  .when('the card is requested.')
  .then('the service reports that it does not exist.')
  .run(async () => {
    respond('{"data":{"character":null}}');
    await expect(new RealDependencies().loadCard('999999')).resolves.toBeNull();
  });
