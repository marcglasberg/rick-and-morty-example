import { Bdd, Feature, val } from 'easy-bdd-tool-jest';
import React from 'react';
import { Button } from 'react-native';
import { Stack } from 'expo-router';
import CardDetailScreen from '../app/card/[id]/index';
import HomeScreen from '../app/index';
import { fireEvent, renderRouter, screen, testRouter } from 'expo-router/testing-library';
import { createStore, Store, StoreProvider } from 'kiss-for-react';
import { DependencyError } from '../src/core/dependencies/dependencies';
import { State } from '../src/core/app-state';
import { SimulatedDependencies } from '../src/core/dependencies/simulated-dependencies';
import { triggerHaptic } from '../src/core/ui/HapticFeedback';
import { Card } from '../src/features/cards/card';
import { useOpenCard } from '../src/features/cards/ui/useOpenCard';

const feature = new Feature('Card navigation');

jest.mock('../src/core/ui/HapticFeedback', () => ({ triggerHaptic: jest.fn() }));
// The icon font is a native asset. The buttons expose their own accessibility labels.
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('../src/features/cards/ui/ParallaxScrollView', () => jest.requireActual('react-native').FlatList);

let store: Store<State>;
let simulation: SimulatedDependencies;

beforeEach(() => {
  simulation = new SimulatedDependencies();
  store = createStore<State>({
    initialState: State.initialState,
    deps: () => simulation,
    logger: () => {},
    logStateChanges: false,
  });
});

afterEach(() => store.shutdown());

Bdd(feature)
  .scenario('Open a card only once on a double press')
  .given('the home route is focused.')
  .when('two card presses arrive before Router commits navigation.')
  .then('one Back returns home and a subsequent card press opens normally.')
  .run(async () => {
    function Home() {
      const openCard = useOpenCard();
      return <Button title="Double open" onPress={() => { openCard('1'); openCard('1'); }} />;
    }
    function Layout() {
      return <StoreProvider store={store}><Stack /></StoreProvider>;
    }
    const rendered = await renderRouter({ _layout: Layout, index: Home, 'card/[id]': CardDetailScreen });
    await fireEvent.press(screen.getByText('Double open'));
    expect(rendered.getPathname()).toBe('/card/1');
    expect(await screen.findByText('ID: 1')).toBeTruthy();
    expect(store.state.selectedCardId).toBe('1');
    await testRouter.back('/');
    expect(screen.getByText('Double open')).toBeTruthy();
    await fireEvent.press(screen.getByText('Double open'));
    expect(rendered.getPathname()).toBe('/card/1');
    await testRouter.back('/');
  });

Bdd(feature)
  .scenario('Open another card after following a missing card link')
  .given('a cold direct detail URL for card <id> without loaded card data.')
  .when('Home is chosen from the actual detail screen and a card is pressed.')
  .then('the existing history does not block opening that card.')
  .example(val('id', '999999'))
  .example(val('id', 'invalid'))
  .run(async (ctx) => {
    const id: string = ctx.example.val('id');
    function Home() {
      const openCard = useOpenCard();
      return <Button title="Open another card" onPress={() => { openCard('2'); openCard('2'); }} />;
    }
    function Layout() {
      return <StoreProvider store={store}><Stack /></StoreProvider>;
    }
    const rendered = await renderRouter(
      { _layout: Layout, index: Home, 'card/[id]': CardDetailScreen },
      { initialUrl: `/card/${id}` }
    );
    expect(await screen.findByText('Card not found')).toBeTruthy();
    expect(store.state.selectedCardId).toBeNull();
    expect(screen.queryByText('Retry')).toBeNull();
    await fireEvent.press(screen.getByText('Home'));
    expect(rendered.getPathname()).toBe('/');
    await fireEvent.press(screen.getByText('Open another card'));
    expect(rendered.getPathname()).toBe('/card/2');
    expect(await screen.findByText('ID: 2')).toBeTruthy();
    expect(store.state.selectedCardId).toBe('2');
    await testRouter.back('/');
  });

async function openDirectLink() {
  function Home() { return <Button title="Cards" onPress={() => {}} />; }
  function Layout() {
    return <StoreProvider store={store}><Stack /></StoreProvider>;
  }
  return renderRouter(
    { _layout: Layout, index: Home, 'card/[id]': CardDetailScreen },
    { initialUrl: '/card/6' },
  );
}

Bdd(feature)
  .scenario('Like a card from a direct link and return home')
  .given('a direct URL for card 6 without a loaded list or navigation history.')
  .when('the card opens and the user likes it and goes back.')
  .then('the app opens Home with the like saved and no pages loaded.')
  .run(async () => {
    const pending = Promise.withResolvers<Card | null>();
    const card = await simulation.loadCard('6');
    const loadCard = jest.spyOn(simulation, 'loadCard').mockReturnValueOnce(pending.promise);
    const loadCards = jest.spyOn(simulation, 'loadCards');
    const rendered = await openDirectLink();
    expect(screen.getByLabelText('Loading card')).toBeTruthy();
    expect(store.state.selectedCardId).toBeNull();
    expect(screen.queryByText('Home')).toBeNull();
    expect(screen.queryByText('Retry')).toBeNull();
    pending.resolve(card);
    expect(await screen.findByText('Abadango Cluster Princess')).toBeTruthy();
    expect(await screen.findByText('ID: 6')).toBeTruthy();
    expect(store.state.selectedCardId).toBe('6');
    expect(loadCard).toHaveBeenCalledWith('6');
    expect(loadCards).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByLabelText('Like card'));
    await fireEvent.press(screen.getByLabelText('Go back'));
    expect(rendered.getPathname()).toBe('/');
    expect(store.state.likedCards.isCardLiked('6')).toBe(true);
    expect(store.state.cards.isEmpty).toBe(true);
  });

Bdd(feature)
  .scenario('Retry a failed direct link')
  .given('a direct URL and a failed request with no automatic retries.')
  .when('the user retries.')
  .then('the requested card replaces the error.')
  .run(async () => {
    jest.spyOn(simulation, 'loadCard').mockRejectedValueOnce(new DependencyError('Invalid server response'));
    await openDirectLink();
    expect(await screen.findByText('Failed to load card.')).toBeTruthy();
    expect(store.state.selectedCardId).toBeNull();
    expect(screen.queryByText('Home')).toBeNull();
    await fireEvent.press(screen.getByText('Retry'));
    expect(await screen.findByText('ID: 6')).toBeTruthy();
    expect(await screen.findByText('Abadango Cluster Princess')).toBeTruthy();
    expect(screen.queryByText('Retry')).toBeNull();
  });

Bdd(feature)
  .scenario('Highlight the most recently viewed card')
  .given('a card opened by URL.')
  .when('the user returns home and views a different card.')
  .then('only the last viewed card has a blue border.')
  .run(async () => {
    function Layout() {
      return <StoreProvider store={store}><Stack /></StoreProvider>;
    }
    await renderRouter(
      { _layout: Layout, index: HomeScreen, 'card/[id]': CardDetailScreen },
      { initialUrl: '/card/6' },
    );
    await screen.findByText('ID: 6');
    await fireEvent.press(screen.getByLabelText('Go back'));
    expect(await screen.findByTestId('card-6')).toHaveStyle({ borderColor: '#2684FF', borderWidth: 2 });
    await fireEvent.press(screen.getByText('Rick Sanchez'));
    await screen.findByText('ID: 1');
    await testRouter.back('/');
    expect(screen.getByTestId('card-6')).toHaveStyle({ borderColor: 'transparent' });
    expect(screen.getByTestId('card-1')).toHaveStyle({ borderColor: '#2684FF' });
  });

Bdd(feature)
  .scenario('Allow another press after navigation fails')
  .given('a synchronous error before navigation is queued.')
  .when('the error is reported and the user retries the card press.')
  .then('the opening gate does not remain locked.')
  .run(async () => {
    function Home() {
      const openCard = useOpenCard();
      return <Button title="Open card" onPress={() => openCard('2')} />;
    }
    function Layout() {
      return <StoreProvider store={store}><Stack /></StoreProvider>;
    }
    function Detail() { return <Button title="Details loaded" onPress={() => {}} />; }
    const rendered = await renderRouter({ _layout: Layout, index: Home, 'card/[id]': Detail });
    jest.mocked(triggerHaptic).mockImplementationOnce(() => { throw new Error('Haptics unavailable'); });
    await expect(fireEvent.press(screen.getByText('Open card'))).rejects.toThrow('Haptics unavailable');
    expect(rendered.getPathname()).toBe('/');
    expect(store.state.selectedCardId).toBeNull();
    await fireEvent.press(screen.getByText('Open card'));
    expect(rendered.getPathname()).toBe('/card/2');
  });
