import { Bdd, Feature, val } from 'easy-bdd-tool-jest';
import { createStore, Store, UserException } from 'kiss-for-react';
import { FetchCardPages } from '../src/features/cards/fetch-card-pages-action';
import { ToggleLike } from '../src/features/cards/toggle-like-action';
import { CardsPage, Dependencies, DependencyError } from '../src/core/dependencies/dependencies';
import { SimulatedDependencies } from '../src/core/dependencies/simulated-dependencies';
import { Environment } from '../src/core/environment';
import { State } from '../src/core/app-state';

const feature = new Feature('Loading card pages');

let store: Store<State, Dependencies, Environment>;
let simulation: SimulatedDependencies;
let loadCards: jest.MockedFunction<Dependencies['loadCards']>;

beforeEach(() => {
  jest.useFakeTimers();
  simulation = new SimulatedDependencies();
  loadCards = jest.fn(simulation.loadCards.bind(simulation));
  store = createStore<State, Dependencies, Environment>({
    initialState: State.initialState,
    env: Environment.testing,
    deps: () => ({ loadCards, loadCard: id => simulation.loadCard(id) }),
    logger: () => { },
    logStateChanges: false,
  });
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

Bdd(feature)
  .scenario('Load the first page and its totals')
  .given('an empty list.')
  .when('the first page loads.')
  .then('the store exposes the server totals, cards and next-page flag.')
  .run(async () => {
    expect(store.state.cards.isEmpty).toBe(true);
    expect(store.state.totalCount).toBe(0);
    await fetchPage();
    expect(store.state.cards.pageParams).toEqual([1]);
    expect(store.state.totalCount).toBe(25);
    expect(store.state.cards.hasNextPage).toBe(true);
    expect(store.state.findCard('1')?.title).toBe('Rick Sanchez');
    expect(store.state.findCard('2')?.title).toBe('Morty Smith');
  });

Bdd(feature)
  .scenario('Append the last page in order')
  .given('the first page is loaded.')
  .when('the last page arrives.')
  .then('both pages remain in order and cards from either page can be opened.')
  .run(async () => {
    await fetchPage();
    await fetchPage();
    expect(store.state.cards.pageParams).toEqual([1, 2]);
    expect(store.state.cards.pages.map(page => page.cards.length)).toEqual([20, 5]);
    expect(store.state.cards.hasNextPage).toBe(false);
    expect(store.state.findCard('1')?.title).toBe('Rick Sanchez');
    expect(store.state.findCard('25')?.title).toBe('Armothy');
    expect(store.state.findCard('26')).toBeUndefined();
  });

Bdd(feature)
  .scenario('Skip requests past the last page')
  .given('all pages have loaded and online status is <online>.')
  .when('another scroll event requests the next page.')
  .then('Kiss skips the request without reporting a failure.')
  .example(val('online', true))
  .example(val('online', false))
  .run(async (ctx) => {
    const online: boolean = ctx.example.val('online');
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

Bdd(feature)
  .scenario('Use the server page count for small pages')
  .given('the server returns only one card per page.')
  .when('two pages are requested.')
  .then('pagination follows the server page count regardless of page size.')
  .run(async () => {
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

Bdd(feature)
  .scenario('Replace loaded pages on refresh')
  .given('two pages have loaded.')
  .when('a refresh fetches updated data.')
  .then('it replaces both pages without appending duplicates.')
  .run(async () => {
    await fetchPage();
    await fetchPage();
    const previous = store.state.cards.pages;
    await fetchPage('refresh');
    expect(loadCards.mock.calls.map(([request]) => request.page)).toEqual([1, 2, 1, 2]);
    expect(store.state.cards.pageParams).toEqual([1, 2]);
    expect(store.state.cards.pages[0]).not.toBe(previous[0]);
    expect(store.state.cards.pages[1]).not.toBe(previous[1]);
  });

Bdd(feature)
  .scenario('Stop refreshing when the list becomes empty')
  .given('two pages have loaded and the server now has no cards.')
  .when('the list refreshes.')
  .then('the refresh stops after the empty first page.')
  .run(async () => {
    await fetchPage();
    await fetchPage();
    loadCards.mockResolvedValue({ cards: [], totalCount: 0, totalPages: 0 });
    await fetchPage('refresh');
    expect(store.state.cards.pageParams).toEqual([1]);
    expect(store.state.cards.hasNextPage).toBe(false);
    expect(store.state.totalCount).toBe(0);
    expect(store.state.findCard('1')).toBeUndefined();
  });

Bdd(feature)
  .scenario('Recover from an offline request')
  .given('the device is offline.')
  .when('the first page is requested.')
  .then('Kiss reports a failure without calling the service.')
  .and('a manual retry after reconnecting clears the failure.')
  .run(async () => {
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

Bdd(feature)
  .scenario('Retry the same page without duplicating cards')
  .given('the first request fails temporarily.')
  .when('Kiss retries automatically.')
  .then('the same page is requested twice and added only once.')
  .run(async () => {
    loadCards.mockRejectedValueOnce(new DependencyError('Temporarily unavailable', { retryable: true }));

    const status = await fetchPage();

    expect(status.isCompletedOk).toBe(true);
    expect(loadCards.mock.calls.map(([request]) => request.page)).toEqual([1, 1]);
    expect(store.state.cards.pages.flatMap(page => page.cards).length).toBe(20);
    expect(store.state.cards.hasNextPage).toBe(true);
    expect(store.isFailed(FetchCardPages)).toBe(false);
  });

Bdd(feature)
  .scenario('Keep loaded cards after exhausting retries')
  .given('the first page is loaded.')
  .when('every attempt to load the second page fails.')
  .then('Kiss stops after three retries and preserves the first page.')
  .run(async () => {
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
    expect(attempts).toEqual([0, 350, 1050, 2450]);
    expect(status.originalError).toBe(error);
    expect(status.wrappedError).toBeInstanceOf(UserException);
    expect(status.wrappedError.hardCause).toBe(error);
    expect(store.isFailed(FetchCardPages)).toBe(true);
    expect(store.isWaiting(FetchCardPages)).toBe(false);
    expect(store.state).toBe(firstPage);
    expect(store.state.cards.hasNextPage).toBe(true);
  });

Bdd(feature)
  .scenario('Report a permanent failure without retrying')
  .given('the API rejects the query permanently.')
  .when('the list requests a page.')
  .then('the request runs once and only a friendly message reaches the UI.')
  .run(async () => {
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

Bdd(feature)
  .scenario('Ignore duplicate requests while a page loads')
  .given('the first page is still loading.')
  .when('another FetchCardPages action is dispatched.')
  .then('Kiss ignores the duplicate and keeps waiting for the first request.')
  .run(async () => {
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

Bdd(feature)
  .scenario('Preserve likes made while loading another page')
  .given('the second page is still loading.')
  .when('the user likes a card on the first page.')
  .then('the like survives the arrival of the second page.')
  .run(async () => {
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
