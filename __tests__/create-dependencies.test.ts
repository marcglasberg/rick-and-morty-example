import { createStore, Store } from 'kiss-for-react';
import { State } from '../src/core/app-state';
import { createDependencies } from '../src/core/dependencies/create-dependencies';
import { Dependencies } from '../src/core/dependencies/dependencies';
import { RealDependencies } from '../src/core/dependencies/real-dependencies';
import { SimulatedDependencies } from '../src/core/dependencies/simulated-dependencies';
import { Environment } from '../src/core/environment';

let store: Store<State, Dependencies, Environment>;

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
  return store.shutdown();
});

test.each([Environment.production, Environment.staging, Environment.simulation])(`
Given the app runs in %s.
When the list and a single card are requested.
Then both services wait 200 ms before reading data.
`, async env => {
  const service = env === Environment.simulation ? SimulatedDependencies : RealDependencies;
  const list = jest.spyOn(service.prototype, 'loadCards').mockResolvedValue({
    cards: [], totalPages: 0, totalCount: 0,
  });
  const detail = jest.spyOn(service.prototype, 'loadCard').mockResolvedValue(null);
  store = createStore({ initialState: State.initialState, env, deps: createDependencies });
  const page = store.deps.loadCards({ page: 1 });
  const card = store.deps.loadCard('6');
  await jest.advanceTimersByTimeAsync(199);
  expect(list).not.toHaveBeenCalled();
  expect(detail).not.toHaveBeenCalled();
  await jest.advanceTimersByTimeAsync(1);
  expect(list).toHaveBeenCalledWith({ page: 1 });
  expect(detail).toHaveBeenCalledWith('6');
  await Promise.all([page, card]);
});

test(`
Given the testing environment.
When the list and a single card are requested.
Then simulated data is available without advancing the clock.
`, async () => {
  store = createStore({
    initialState: State.initialState,
    env: Environment.testing,
    deps: createDependencies,
  });
  const page = await store.deps.loadCards({ page: 1 });
  const card = await store.deps.loadCard('6');
  expect(page.cards).toHaveLength(20);
  expect(card?.title).toBe('Abadango Cluster Princess');
});
