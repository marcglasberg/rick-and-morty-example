import { Bdd, Feature } from 'easy-bdd-tool-jest';
import { createStore, Store } from 'kiss-for-react';
import { SelectCard } from '../src/features/cards/select-card-action';
import { State } from '../src/core/app-state';

const feature = new Feature('Card selection');

let store: Store<State>;

afterEach(() => store.shutdown());

Bdd(feature)
  .scenario('Select the first card')
  .given('no card is selected.')
  .when('we select a card with id "123".')
  .then('card "123" is selected.')
  .run(async () => {
    store = createStore<State>({
      initialState: State.initialState,
      logger: () => { },
      logStateChanges: false
    });

    expect(store.state.selectedCardId).toBeNull();

    await store.dispatchAndWait(new SelectCard('123'));

    expect(store.state.selectedCardId).toBe('123');
  });

Bdd(feature)
  .scenario('Replace the previous selection')
  .given('card "123" is selected.')
  .when('we select a card with id "456".')
  .then('card "456" is selected.')
  .run(async () => {
    const initialState = new State({ selectedCardId: '123' });
    store = createStore<State>({
      initialState,
      logger: () => { },
      logStateChanges: false
    });

    expect(store.state.selectedCardId).toBe('123');

    await store.dispatchAndWait(new SelectCard('456'));

    expect(store.state.selectedCardId).toBe('456');
  });
