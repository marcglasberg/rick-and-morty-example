import { Bdd, Feature, val } from 'easy-bdd-tool-jest';
import { createStore, Store } from 'kiss-for-react';
import { State } from '../src/core/app-state';
import { Dependencies, DependencyError } from '../src/core/dependencies/dependencies';
import { SimulatedDependencies } from '../src/core/dependencies/simulated-dependencies';
import { Environment } from '../src/core/environment';
import { Card } from '../src/features/cards/card';
import { FetchCard } from '../src/features/cards/fetch-card-action';
import { FetchCardPages } from '../src/features/cards/fetch-card-pages-action';

const feature = new Feature('Loading a single card');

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

Bdd(feature)
  .scenario('Reject invalid IDs before making a request')
  .given('an invalid card ID "<id>".')
  .when('the detail action runs.')
  .then('it reports a missing card without calling the service.')
  .example(val('id', ''))
  .example(val('id', '0'))
  .example(val('id', '06'))
  .example(val('id', '-6'))
  .example(val('id', '6.5'))
  .example(val('id', '6abc'))
  .example(val('id', ' 6'))
  .example(val('id', '1e2'))
  .run(async (ctx) => {
    const id: string = ctx.example.val('id');
    const load = jest.spyOn(simulation, 'loadCard');
    const status = await store.dispatchAndWait(new FetchCard(id));
    expect(status.wrappedError.message).toBe('Card not found');
    expect(load).not.toHaveBeenCalled();
  });

Bdd(feature)
  .scenario('Retry a temporary lookup failure')
  .given('a temporary failure while opening a direct link.')
  .when('Kiss retries the lookup.')
  .then('the same card loads without another dispatch.')
  .run(async () => {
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

Bdd(feature)
  .scenario('Propagate unexpected errors unchanged')
  .given('an unexpected programming error.')
  .when('the detail action runs.')
  .then('the original error propagates after one attempt.')
  .run(async () => {
    const bug = new TypeError('Unexpected bug');
    const load = jest.spyOn(simulation, 'loadCard').mockRejectedValue(bug);
    await expect(store.dispatchAndWait(new FetchCard('6'))).rejects.toBe(bug);
    expect(load).toHaveBeenCalledTimes(1);
  });

Bdd(feature)
  .scenario('Reuse a card from a loaded page')
  .given('card 6 is already in the first page.')
  .when('its detail screen requests it.')
  .then('the action skips the individual lookup.')
  .run(async () => {
    const loadCard = jest.spyOn(simulation, 'loadCard');
    await store.dispatchAndWait(new FetchCardPages('next'));
    const result = await store.dispatchAndWait(new FetchCard('6'));
    expect(result.isDispatchAborted).toBe(true);
    expect(loadCard).not.toHaveBeenCalled();
    expect(store.state.findCard('6')?.title).toBe('Abadango Cluster Princess');
  });

Bdd(feature)
  .scenario('Skip duplicate lookups while allowing different cards to load')
  .given('a link to card 25 is loading.')
  .when('the same link and a different card are requested before it completes.')
  .then('the duplicate is skipped and both cards stay available in either response order.')
  .run(async () => {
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
