import { Bdd, Feature } from 'easy-bdd-tool-jest';
import { createStore, Store } from 'kiss-for-react';
import { ToggleTheme } from '../src/features/theme/toggle-theme-action';
import { State } from '../src/core/app-state';

const feature = new Feature('Theme preference');

let store: Store<State>;

afterEach(() => store.shutdown());

Bdd(feature)
  .scenario('Switch from light to dark')
  .given('the current theme is light.')
  .when('we toggle the theme (ToggleTheme action with no params).')
  .then('the theme should change to dark.')
  .run(async () => {
    store = createStore<State>({
      initialState: State.initialState.withColorScheme('light'),
      logger: () => { },
      logStateChanges: false
    });

    expect(store.state.colorScheme).toBe('light');

    await store.dispatchAndWait(new ToggleTheme());

    expect(store.state.colorScheme).toBe('dark');
  });

Bdd(feature)
  .scenario('Switch from dark to light')
  .given('the current theme is dark.')
  .when('we toggle the theme (ToggleTheme action with no params).')
  .then('the theme should change to light.')
  .run(async () => {
    store = createStore<State>({
      initialState: new State({ colorScheme: 'dark' }),
      logger: () => { },
      logStateChanges: false
    });

    expect(store.state.colorScheme).toBe('dark');

    await store.dispatchAndWait(new ToggleTheme());

    expect(store.state.colorScheme).toBe('light');
  });

Bdd(feature)
  .scenario('Switch from the system default to light')
  .given('the current theme is null (system default).')
  .when('we toggle the theme (ToggleTheme action with no params).')
  .then('the theme should change to light.')
  .run(async () => {
    store = createStore<State>({
      initialState: State.initialState,
      logger: () => { },
      logStateChanges: false
    });

    expect(store.state.colorScheme).toBeNull();

    await store.dispatchAndWait(new ToggleTheme());

    expect(store.state.colorScheme).toBe('light');
  });

Bdd(feature)
  .scenario('Keep light mode when the supplied theme is dark')
  .given('the current theme is light.')
  .when('we toggle the theme, but specify that the current theme is dark.')
  .then('the theme remains light.')
  .run(async () => {
    store = createStore<State>({
      initialState: State.initialState.withColorScheme('light'),
      logger: () => { },
      logStateChanges: false
    });

    expect(store.state.colorScheme).toBe('light');

    await store.dispatchAndWait(new ToggleTheme({ currentTheme: 'dark' }));

    expect(store.state.colorScheme).toBe('light');
  });

Bdd(feature)
  .scenario('Switch to light mode when both themes are dark')
  .given('the current theme is dark.')
  .when('we toggle the theme, but specify that the current theme is dark.')
  .then('the theme changes to light.')
  .run(async () => {
    store = createStore<State>({
      initialState: State.initialState.withColorScheme('dark'),
      logger: () => { },
      logStateChanges: false
    });

    expect(store.state.colorScheme).toBe('dark');

    await store.dispatchAndWait(new ToggleTheme({ currentTheme: 'dark' }));

    expect(store.state.colorScheme).toBe('light');
  });
