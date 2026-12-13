import { Bdd, Feature } from 'easy-bdd-tool-jest';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createStore, StoreProvider } from 'kiss-for-react';
import { State } from '../src/core/app-state';
import { DependencyError } from '../src/core/dependencies/dependencies';
import { SimulatedDependencies } from '../src/core/dependencies/simulated-dependencies';
import { FetchCardPages } from '../src/features/cards/fetch-card-pages-action';
import ParallaxScrollView from '../src/features/cards/ui/ParallaxScrollView';

const feature = new Feature('Pagination footer');

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0 }),
}));
jest.mock('react-native-reanimated', () => ({
  default: {
    View: jest.requireActual('react-native').View,
    createAnimatedComponent: () => function TestList({ onEndReached, ListFooterComponent }: {
      onEndReached?: () => void;
      ListFooterComponent?: React.ReactElement;
    }) {
      const { Button } = jest.requireActual('react-native');
      return (
        <>
          <Button title="Scroll to end" onPress={onEndReached} disabled={!onEndReached} />
          {ListFooterComponent}
        </>
      );
    },
  },
  __esModule: true,
  useAnimatedScrollHandler: jest.fn(),
  useAnimatedStyle: jest.fn(),
  useSharedValue: () => ({ value: 0 }),
}));

Bdd(feature)
  .scenario('Resume scrolling after a successful manual retry')
  .given('a page request fails on every automatic attempt.')
  .when('the footer shows each retry and the list reaches the end again.')
  .then('the error stays visible until Retry succeeds and scrolling can load another page.')
  .run(async () => {
    jest.useFakeTimers();
    const simulation = new SimulatedDependencies();
    const failure = new DependencyError('Unavailable', { retryable: true });
    const load = jest.spyOn(simulation, 'loadCards')
      .mockRejectedValue(failure);
    const store = createStore<State>({
      initialState: State.initialState,
      deps: () => simulation,
      logger: null,
    });
    try {
      await render(
        <StoreProvider store={store}>
          <ParallaxScrollView
            headerImage={<></>}
            headerBackgroundColor={{ light: 'white', dark: 'black' }}
            data={[]}
            renderItem={() => null}
            keyExtractor={String}
            onEndReached={() => store.dispatch(new FetchCardPages('next'))}
          />
        </StoreProvider>,
      );
      // A native list event stops at FlatList. fireEvent would bubble to the
      // wrapper's original onEndReached prop when FlatList has no handler.
      const reachEnd = () => fireEvent.press(screen.getByText('Scroll to end'));
      await reachEnd();
      expect(screen.getByText('Retrying page 1... (1/3)')).toBeTruthy();
      await act(async () => { await jest.advanceTimersByTimeAsync(350); });
      expect(screen.getByText('Retrying page 1... (2/3)')).toBeTruthy();
      await act(async () => { await jest.advanceTimersByTimeAsync(700); });
      expect(screen.getByText('Retrying page 1... (3/3)')).toBeTruthy();
      await act(async () => { await jest.advanceTimersByTimeAsync(1400); });
      expect(screen.getByText('Failed to load cards.')).toBeTruthy();
      await reachEnd();
      expect(load).toHaveBeenCalledTimes(4);
      load.mockImplementation(SimulatedDependencies.prototype.loadCards.bind(simulation));
      await fireEvent.press(screen.getByText('Retry'));
      expect(screen.queryByText('Failed to load cards.')).toBeNull();
      await reachEnd();
      expect(load.mock.calls.map(([request]) => request.page)).toEqual([1, 1, 1, 1, 1, 2]);
    } finally {
      jest.useRealTimers();
      await store.shutdown();
    }
  });
