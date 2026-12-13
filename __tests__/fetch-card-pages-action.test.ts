import { createStore, Store, UserException } from 'kiss-for-react';
import { FetchCardPages } from '../src/features/cards/fetch-card-pages-action';
import { ToggleLike } from '../src/features/cards/toggle-like-action';
import { CardsPage, Dependencies, DependencyError } from '../src/core/dependencies/dependencies';
import { SimulatedDependencies } from '../src/core/dependencies/simulated-dependencies';
import { Environment } from '../src/core/environment';
import { State } from '../src/core/app-state';

/** Each test creates its own store, with its own dependencies. Nothing global to reset. */
function createTestStore(dependencies: Dependencies) {
  return createStore<State, Dependencies, Environment>({
    initialState: State.initialState,
    env: Environment.testing,
    deps: () => dependencies,
    logger: () => { },
    logStateChanges: false,
  });
}

describe('FetchCardPages Action', () => {

  let store: Store<State, Dependencies, Environment>;

  let simulation: SimulatedDependencies;
  let loadCards: jest.MockedFunction<Dependencies['loadCards']>;

  beforeEach(() => {
    jest.useFakeTimers();
    simulation = new SimulatedDependencies();
    loadCards = jest.fn(simulation.loadCards.bind(simulation));
    store = createTestStore({ loadCards, loadCard: id => simulation.loadCard(id) });
    store.setOnline(true);
  });

  afterEach(() => {
    jest.useRealTimers();
    return store.shutdown();
  });

  // Advance Kiss retry delays without waiting in real time.
  async function fetchPage(which: 'next' | 'refresh' | 'first' = 'next') {
    const result = store.dispatchAndWait(new FetchCardPages(which));
    await jest.runAllTimersAsync();
    return result;
  }

  test(`
    Given an empty list.
    When the first page loads.
    Then the store exposes the server totals, cards and next-page flag.
  `, async () => {
    expect(store.state.cards.isEmpty).toBe(true);
    expect(store.state.totalCount).toBe(0);
    await fetchPage();
    expect(store.state.cards.pageParams).toEqual([1]);
    expect(store.state.totalCount).toBe(25);
    expect(store.state.cards.hasNextPage).toBe(true);
    expect(store.state.findCard('1')?.title).toBe('Rick Sanchez');
    expect(store.state.findCard('2')?.title).toBe('Morty Smith');
  });

  test(`
    Given the first page is loaded.
    When the last page arrives.
    Then both pages remain in order and cards from either page can be opened.
  `, async () => {
    await fetchPage();
    await fetchPage();
    expect(store.state.cards.pageParams).toEqual([1, 2]);
    expect(store.state.cards.pages.map(page => page.cards.length)).toEqual([20, 5]);
    expect(store.state.cards.hasNextPage).toBe(false);
    expect(store.state.findCard('1')?.title).toBe('Rick Sanchez');
    expect(store.state.findCard('25')?.title).toBe('Armothy');
    expect(store.state.findCard('26')).toBeUndefined();
  });

  test.each([true, false])(`
    Given all pages have loaded and online status is %s.
    When another scroll event requests the next page.
    Then Kiss skips the request without reporting a failure.
  `, async online => {
    await fetchPage();
    await fetchPage();
    const completed = store.state;
    store.setOnline(online);
    const status = await fetchPage();
    expect(status.isDispatchAborted).toBe(true);
    expect(store.isFailed(FetchCardPages)).toBe(false);
    expect(store.exceptionFor(FetchCardPages)).toBeNull();
    expect(store.state).toBe(completed);
    expect(loadCards).toHaveBeenCalledTimes(2);
  });

  test(`
    Given the server returns only one card per page.
    When two pages are requested.
    Then pagination follows the server page count regardless of page size.
  `, async () => {
    const { cards } = await simulation.loadCards({ page: 1 });
    loadCards.mockImplementation(async ({ page }) => ({
      cards: [cards[page - 1]], totalCount: 2, totalPages: 2,
    }));
    await fetchPage();
    await fetchPage();
    expect(store.state.cards.pageParams).toEqual([1, 2]);
    expect(store.state.cards.hasNextPage).toBe(false);
    expect(store.state.findCard('2')?.title).toBe('Morty Smith');
  });

  test(`
    Given two pages have loaded.
    When a refresh fetches updated data.
    Then it replaces both pages without appending duplicates.
  `, async () => {
    await fetchPage();
    await fetchPage();
    const previous = store.state.cards.pages;
    await fetchPage('refresh');
    expect(loadCards.mock.calls.map(([request]) => request.page)).toEqual([1, 2, 1, 2]);
    expect(store.state.cards.pageParams).toEqual([1, 2]);
    expect(store.state.cards.pages[0]).not.toBe(previous[0]);
    expect(store.state.cards.pages[1]).not.toBe(previous[1]);
  });

  test(`
    Given two pages have loaded and the server now has no cards.
    When the list refreshes.
    Then the refresh stops after the empty first page.
  `, async () => {
    await fetchPage();
    await fetchPage();
    loadCards.mockResolvedValue({ cards: [], totalCount: 0, totalPages: 0 });
    await fetchPage('refresh');
    expect(store.state.cards.pageParams).toEqual([1]);
    expect(store.state.cards.hasNextPage).toBe(false);
    expect(store.state.totalCount).toBe(0);
    expect(store.state.findCard('1')).toBeUndefined();
  });

  test(`
    Given the device is offline.
    When the first page is requested.
    Then Kiss reports a failure without calling the service.
    And a manual retry after reconnecting clears the failure.
  `, async () => {
    store.setOnline(false);
    const status = await fetchPage();

    expect(status.isCompletedFailed).toBe(true);
    expect(store.exceptionFor(FetchCardPages)).toBeInstanceOf(UserException);
    expect(store.isFailed(FetchCardPages)).toBe(true);
    expect(store.isWaiting(FetchCardPages)).toBe(false);
    expect(loadCards).not.toHaveBeenCalled();
    expect(store.state).toBe(State.initialState);

    store.setOnline(true);
    await fetchPage();

    expect(loadCards).toHaveBeenCalledTimes(1);
    expect(loadCards).toHaveBeenCalledWith({ page: 1 });
    expect(store.state.cards.pages.flatMap(page => page.cards).length).toBe(20);
    expect(store.isFailed(FetchCardPages)).toBe(false);
    expect(store.exceptionFor(FetchCardPages)).toBeNull();
  });

  test(`
    Given the first request fails temporarily.
    When Kiss retries automatically.
    Then the same page is requested twice and added only once.
  `, async () => {
    loadCards.mockRejectedValueOnce(new DependencyError('Temporarily unavailable', { retryable: true }));

    const status = await fetchPage();

    expect(status.isCompletedOk).toBe(true);
    expect(loadCards.mock.calls.map(([request]) => request.page)).toEqual([1, 1]);
    expect(store.state.cards.pages.flatMap(page => page.cards).length).toBe(20);
    expect(store.state.cards.hasNextPage).toBe(true);
    expect(store.isFailed(FetchCardPages)).toBe(false);
  });

  test(`
    Given the first page is loaded.
    When every attempt to load the second page fails.
    Then Kiss stops after three retries and preserves the first page.
  `, async () => {
    await fetchPage();
    const firstPage = store.state;
    const error = new DependencyError('Service unavailable', { retryable: true });
    const attempts: number[] = [];
    const start = Date.now();
    loadCards.mockClear().mockImplementation(async () => {
      attempts.push(Date.now() - start);
      throw error;
    });

    const status = await fetchPage();

    expect(loadCards.mock.calls.map(([request]) => request.page)).toEqual([2, 2, 2, 2]);
    expect(attempts).toEqual([0, 100, 300, 700]);
    expect(status.originalError).toBe(error);
    expect(status.wrappedError).toBeInstanceOf(UserException);
    expect(status.wrappedError.hardCause).toBe(error);
    expect(store.isFailed(FetchCardPages)).toBe(true);
    expect(store.isWaiting(FetchCardPages)).toBe(false);
    expect(store.state).toBe(firstPage);
    expect(store.state.cards.hasNextPage).toBe(true);
  });

  test(`
    Given the API rejects the query permanently.
    When the list requests a page.
    Then the request runs once and only a friendly message reaches the UI.
  `, async () => {
    const error = new DependencyError('GraphQL validation failed');
    loadCards.mockRejectedValue(error);
    const status = await fetchPage();

    expect(loadCards).toHaveBeenCalledTimes(1);
    expect(status.originalError).toBe(error);
    const exception = store.exceptionFor(FetchCardPages);
    expect(exception?.hardCause).toBe(error);
    expect(exception?.message).toBe('Failed to load cards.');
    expect(exception?.ifOpenDialog).toBe(false);
    expect(store.state.cards.isEmpty).toBe(true);
  });

  test(`
    Given the first page is still loading.
    When another FetchCardPages action is dispatched.
    Then Kiss ignores the duplicate and keeps waiting for the first request.
  `, async () => {
    const pending = Promise.withResolvers<CardsPage>();
    loadCards.mockReturnValueOnce(pending.promise);
    const first = store.dispatchAndWait(new FetchCardPages('next'));
    await jest.runAllTimersAsync();
    expect(loadCards).toHaveBeenCalledTimes(1);
    expect(store.isWaiting(FetchCardPages)).toBe(true);

    const duplicate = await fetchPage();
    expect(duplicate.isDispatchAborted).toBe(true);
    expect(store.isWaiting(FetchCardPages)).toBe(true);

    pending.resolve(simulation.loadCards({ page: 1 }));
    await first;
    expect(loadCards).toHaveBeenCalledTimes(1);
    expect(store.isWaiting(FetchCardPages)).toBe(false);
    expect(store.state.cards.pages.flatMap(page => page.cards).length).toBe(20);
  });

  test(`
    Given the second page is still loading.
    When the user likes a card on the first page.
    Then the like survives the arrival of the second page.
  `, async () => {
    await fetchPage();
    const pending = Promise.withResolvers<CardsPage>();
    loadCards.mockReturnValueOnce(pending.promise);
    const second = store.dispatchAndWait(new FetchCardPages('next'));
    await jest.runAllTimersAsync();
    expect(loadCards).toHaveBeenLastCalledWith({ page: 2 });

    await store.dispatchAndWait(new ToggleLike('1'));
    expect(store.state.likedCards.isCardLiked('1')).toBe(true);

    pending.resolve(simulation.loadCards({ page: 2 }));
    await second;
    expect(store.state.cards.pages.flatMap(page => page.cards).length).toBe(25);
    expect(store.state.likedCards.isCardLiked('1')).toBe(true);
  });
});
