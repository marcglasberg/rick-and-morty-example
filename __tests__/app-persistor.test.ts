import { Bdd, Feature, val } from 'easy-bdd-tool-jest';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createStore, Pages } from 'kiss-for-react';
import { Platform } from 'react-native';
import { AppPersistor } from '../src/core/app-persistor';
import { LikedCards } from '../src/features/cards/liked-cards';
import { ToggleLike } from '../src/features/cards/toggle-like-action';
import { State } from '../src/core/app-state';

const feature = new Feature('Saving and restoring preferences');

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'));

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

Bdd(feature)
  .scenario('Restore likes after a restart')
  .given('native execution without a browser window.')
  .when('likes are saved and a new persistor reads them.')
  .then('likes survive restart using the existing state key.')
  .run(async () => {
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

Bdd(feature)
  .scenario('Restore the theme after a restart')
  .given('native execution without a browser window.')
  .when('the theme is saved and a new persistor reads it.')
  .then('the theme survives restart.')
  .run(async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const state = State.initialState.withColorScheme('dark');
    await new AppPersistor().saveInitialState(state);
    const restored = await new AppPersistor().readState();
    expect(restored?.colorScheme).toBe('dark');
  });

Bdd(feature)
  .scenario('Discard invalid preferences without clearing other data')
  .given('the saved preferences contain <problem>.')
  .when('the persistor reads them.')
  .then('it removes only the invalid state and returns no saved preferences.')
  .example(val('problem', 'an array of IDs'), val('serialized', '[1,42]'))
  .example(val('problem', 'an obsolete object'), val('serialized', '{"likedCardIds":[1,42],"colorScheme":"light"}'))
  .example(val('problem', 'malformed JSON'), val('serialized', '{"likedCards":'))
  .example(val('problem', 'an unknown class'), val('serialized', '{"likedCards":{"*type":"Unknown"},"colorScheme":null}'))
  .example(val('problem', 'a plain object without methods'), val('serialized', '{"likedCards":{"ids":[1]},"colorScheme":"dark"}'))
  .example(val('problem', 'invalid IDs'), val('serialized', '{"likedCards":{"*type":"LikedCards","ids":["1"]},"colorScheme":null}'))
  .example(val('problem', 'an invalid theme'), val('serialized', '{"likedCards":{"*type":"LikedCards","ids":[1]},"colorScheme":"blue"}'))
  .run(async (ctx) => {
    const serialized: string = ctx.example.val('serialized');
    jest.replaceProperty(Platform, 'OS', 'ios');
    await AsyncStorage.setItem('other', 'keep');
    await AsyncStorage.setItem('state', serialized);

    expect(await new AppPersistor().readState()).toBeNull();
    expect(await AsyncStorage.getItem('state')).toBeNull();
    expect(await AsyncStorage.getItem('other')).toBe('keep');
  });

Bdd(feature)
  .scenario('Leave storage untouched on a fresh install')
  .given('a fresh installation.')
  .when('the persistor finds no saved state.')
  .then('it skips deletion.')
  .run(async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    expect(await new AppPersistor().readState()).toBeNull();
    expect(AsyncStorage.removeItem).not.toHaveBeenCalled();
  });

Bdd(feature)
  .scenario('Recover from corrupted preferences at startup')
  .given('corrupted preferences at startup.')
  .when('the store becomes ready and the user likes a card.')
  .then('the app starts with defaults without an alert and the new like survives restart.')
  .run(async () => {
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

Bdd(feature)
  .scenario('Skip writes when preferences are unchanged')
  .given('a saved state.')
  .when('the state changes, but not the likes or the theme.')
  .then('nothing is saved.')
  .run(async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const persistor = new AppPersistor();
    const saved = State.initialState.copy({ likedCards: new LikedCards([1]) });
    await persistor.persistDifference(null, saved);
    jest.mocked(AsyncStorage.setItem).mockClear();
    await persistor.persistDifference(saved, saved.withSelectedCardId('1'));
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
  });

Bdd(feature)
  .scenario('Avoid browser storage during server rendering')
  .given('web rendering without a browser window.')
  .when('the persistor initializes or saves state.')
  .then('it avoids browser storage during server rendering.')
  .run(async () => {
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
