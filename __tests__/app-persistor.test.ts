import AsyncStorage from '@react-native-async-storage/async-storage';
import { createStore, Pages } from 'kiss-for-react';
import { Platform } from 'react-native';
import { AppPersistor } from '../src/core/app-persistor';
import { LikedCards } from '../src/features/cards/liked-cards';
import { ToggleLike } from '../src/features/cards/toggle-like-action';
import { State } from '../src/core/app-state';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));

describe('Persistence across native restarts', () => {
  const windowDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'window');
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    Reflect.deleteProperty(globalThis, 'window');
  });
  afterEach(() => {
    jest.restoreAllMocks();
    if (windowDescriptor) Object.defineProperty(globalThis, 'window', windowDescriptor);
  });

  test(`
Given native execution without a browser window.
When likes are saved and a new persistor reads them.
Then likes survive restart using the existing state key.
`, async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const state = State.initialState.copy({
      likedCards: new LikedCards([1, 42]),
      selectedCardId: '42',
      cards: new Pages([{ cards: [], totalCount: 826, totalPages: 42 }], [1], true),
    });
    await new AppPersistor().persistDifference(null, state);
    expect(JSON.parse((await AsyncStorage.getItem('state'))!)).toEqual({
      likedCards: { ids: [1, 42], '*type': 'LikedCards' },
      colorScheme: null,
    });
    const restored = await new AppPersistor().readState();
    expect(restored).toBeInstanceOf(State);
    expect(restored?.likedCards).toBeInstanceOf(LikedCards);
    expect(restored?.likedCards.isCardLiked('42')).toBe(true);
    expect(restored?.selectedCardId).toBeNull();
    expect(restored?.totalCount).toBe(0);
    await new AppPersistor().deleteState();
    expect(await AsyncStorage.getItem('state')).toBeNull();
  });

  test(`
Given native execution without a browser window.
When the theme is saved and a new persistor reads it.
Then the theme survives restart.
`, async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const state = State.initialState.withColorScheme('dark');
    await new AppPersistor().saveInitialState(state);
    const restored = await new AppPersistor().readState();
    expect(restored?.colorScheme).toBe('dark');
  });

  test.each([
    ['an array of IDs', '[1,42]'],
    ['an obsolete object', '{"likedCardIds":[1,42],"colorScheme":"light"}'],
    ['malformed JSON', '{"likedCards":'],
    ['an unknown class', '{"likedCards":{"*type":"Unknown"},"colorScheme":null}'],
    ['a plain object without methods', '{"likedCards":{"ids":[1]},"colorScheme":"dark"}'],
    ['invalid IDs', '{"likedCards":{"*type":"LikedCards","ids":["1"]},"colorScheme":null}'],
    ['an invalid theme', '{"likedCards":{"*type":"LikedCards","ids":[1]},"colorScheme":"blue"}'],
  ])(`
Given the saved preferences contain %s.
When the persistor reads them.
Then it removes only the invalid state and returns no saved preferences.
`, async (_, serialized) => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    await AsyncStorage.setItem('other', 'keep');
    await AsyncStorage.setItem('state', serialized);

    expect(await new AppPersistor().readState()).toBeNull();
    expect(await AsyncStorage.getItem('state')).toBeNull();
    expect(await AsyncStorage.getItem('other')).toBe('keep');
  });

  test(`
Given a fresh installation.
When the persistor finds no saved state.
Then it skips deletion.
`, async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    expect(await new AppPersistor().readState()).toBeNull();
    expect(AsyncStorage.removeItem).not.toHaveBeenCalled();
  });

  test(`
Given corrupted preferences at startup.
When the store becomes ready and the user likes a card.
Then the app starts with defaults without an alert and the new like survives restart.
`, async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    await AsyncStorage.setItem('state', '{');
    const showUserException = jest.fn();
    const store = createStore<State>({
      initialState: State.initialState,
      persistor: new AppPersistor(),
      showUserException,
      logger: null,
    });
    try {
      await store.ready();
      expect(store.state).toBe(State.initialState);
      expect(showUserException).not.toHaveBeenCalled();
      await store.dispatchAndWait(new ToggleLike('42'));
    } finally {
      await store.shutdown();
    }

    const restored = await new AppPersistor().readState();
    expect(restored?.likedCards.ids).toEqual([42]);
    expect(restored?.colorScheme).toBeNull();
  });

  test(`
Given a saved state.
When the state changes, but not the likes or the theme.
Then nothing is saved.
`, async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const persistor = new AppPersistor();
    const saved = State.initialState.copy({ likedCards: new LikedCards([1]) });
    await persistor.persistDifference(null, saved);
    jest.mocked(AsyncStorage.setItem).mockClear();
    await persistor.persistDifference(saved, saved.withSelectedCardId('1'));
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
  });

  test(`
Given web rendering without a browser window.
When the persistor initializes or saves state.
Then it avoids browser storage during server rendering.
`, async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    const persistor = new AppPersistor();
    expect(await persistor.readState()).toBeNull();
    await persistor.saveInitialState(State.initialState);
    await persistor.persistDifference(null, State.initialState);
    await persistor.deleteState();
    expect(AsyncStorage.getItem).not.toHaveBeenCalled();
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    expect(AsyncStorage.removeItem).not.toHaveBeenCalled();
  });
});
