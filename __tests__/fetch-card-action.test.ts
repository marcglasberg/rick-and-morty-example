import { createStore, Store } from 'kiss-for-react';
import { State } from '../src/core/app-state';
import { Dependencies, DependencyError } from '../src/core/dependencies/dependencies';
import { SimulatedDependencies } from '../src/core/dependencies/simulated-dependencies';
import { Environment } from '../src/core/environment';
import { Card } from '../src/features/cards/card';
import { FetchCard } from '../src/features/cards/fetch-card-action';
import { FetchCardPages } from '../src/features/cards/fetch-card-pages-action';

let store: Store<State, Dependencies, Environment>;
let simulation: SimulatedDependencies;

beforeEach(() => {
  simulation = new SimulatedDependencies();
  store = createStore<State, Dependencies, Environment>({
    initialState: State.initialState,
    env: Environment.testing,
    deps: () => simulation,
    logger: null,
  });
});

afterEach(() => store.shutdown());

test.each(['', '0', '06', '-6', '6.5', '6abc', ' 6', '1e2'])(`
Given an invalid card ID "%s".
When the detail action runs.
Then it reports a missing card without calling the service.
`, async id => {
  const load = jest.spyOn(simulation, 'loadCard');
  const status = await store.dispatchAndWait(new FetchCard(id));
  expect(status.wrappedError.message).toBe('Card not found');
  expect(load).not.toHaveBeenCalled();
});

test(`
Given a temporary failure while opening a direct link.
When Kiss retries the lookup.
Then the same card loads without another dispatch.
`, async () => {
  jest.useFakeTimers();
  try {
    const load = jest.spyOn(simulation, 'loadCard')
      .mockRejectedValueOnce(new DependencyError('Unavailable', { retryable: true }));
    const pending = store.dispatchAndWait(new FetchCard('6'));
    await jest.runAllTimersAsync();
    expect((await pending).isCompletedOk).toBe(true);
    expect(load.mock.calls).toEqual([['6'], ['6']]);
    expect(store.state.findCard('6')?.id).toBe('6');
  } finally {
    jest.useRealTimers();
  }
});

test(`
Given an unexpected programming error.
When the detail action runs.
Then the original error propagates after one attempt.
`, async () => {
  const bug = new TypeError('Unexpected bug');
  const load = jest.spyOn(simulation, 'loadCard').mockRejectedValue(bug);
  await expect(store.dispatchAndWait(new FetchCard('6'))).rejects.toBe(bug);
  expect(load).toHaveBeenCalledTimes(1);
});

test(`
Given card 6 is already in the first page.
When its detail screen requests it.
Then the action skips the individual lookup.
`, async () => {
  const loadCard = jest.spyOn(simulation, 'loadCard');
  await store.dispatchAndWait(new FetchCardPages('next'));
  const result = await store.dispatchAndWait(new FetchCard('6'));
  expect(result.isDispatchAborted).toBe(true);
  expect(loadCard).not.toHaveBeenCalled();
  expect(store.state.findCard('6')?.title).toBe('Abadango Cluster Princess');
});

test(`
Given a link to card 25 is loading.
When the same link and a different card are requested before it completes.
Then the duplicate is skipped and both cards stay available in either response order.
`, async () => {
  const pending = Promise.withResolvers<Card | null>();
  const card = await simulation.loadCard('25');
  const loadCard = jest.spyOn(simulation, 'loadCard').mockReturnValueOnce(pending.promise);
  const first = store.dispatchAndWait(new FetchCard('25'));
  const duplicate = await store.dispatchAndWait(new FetchCard('25'));
  expect(duplicate.isDispatchAborted).toBe(true);
  await store.dispatchAndWait(new FetchCard('6'));
  expect(store.state.findCard('6')?.id).toBe('6');
  pending.resolve(card);
  await first;
  await store.dispatchAndWait(new FetchCard('25'));
  expect(loadCard).toHaveBeenCalledTimes(2);
  expect(store.state.findCard('25')?.title).toBe('Armothy');
  expect(store.state.findCard('6')?.id).toBe('6');
  expect(store.state.cards.isEmpty).toBe(true);
});
