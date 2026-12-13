import { Bdd, Feature } from 'easy-bdd-tool-jest';
import { createStore, Store } from 'kiss-for-react';
import { ToggleLike } from '../src/features/cards/toggle-like-action';
import { LikedCards } from '../src/features/cards/liked-cards';
import { State } from '../src/core/app-state';

const feature = new Feature('Card likes');

let store: Store<State>;

afterEach(() => store.shutdown());

Bdd(feature)
  .scenario('Like a card')
  .given('card "123" is not in the liked cards list.')
  .when('we toggle like/unlike card "123".')
  .then('card "123" should be added to the liked cards list.')
  .run(async () => {
    store = createStore<State>({
      initialState: State.initialState,
      logger: () => { }, // Empty function as logger
      logStateChanges: false
    });

    expect(store.state.likedCards.isCardLiked('123')).toBe(false);

    await store.dispatchAndWait(new ToggleLike('123'));

    expect(store.state.likedCards.isCardLiked('123')).toBe(true);
  });

Bdd(feature)
  .scenario('Unlike a card')
  .given('card "123" is in the liked cards list.')
  .when('we toggle like/unlike card "123".')
  .then('card "123" should be removed from the liked cards list.')
  .run(async () => {
    const likedCards = new LikedCards([123]);
    const initialState = new State({ likedCards });
    store = createStore<State>({
      initialState,
      logger: () => { }, // Empty function as logger
      logStateChanges: false
    });

    expect(store.state.likedCards.isCardLiked('123')).toBe(true);

    await store.dispatchAndWait(new ToggleLike('123'));

    expect(store.state.likedCards.isCardLiked('123')).toBe(false);
  });

Bdd(feature)
  .scenario('Alternate the like on repeated toggles')
  .given('card "123" is not in the liked cards list.')
  .when('we toggle like/unlike card "123" multiple times.')
  .then('card "123" should alternate between being liked and not liked.')
  .run(async () => {
    store = createStore<State>({
      initialState: State.initialState,
      logger: () => { }, // Empty function as logger
      logStateChanges: false
    });

    expect(store.state.likedCards.isCardLiked('123')).toBe(false);

    // First toggle
    await store.dispatchAndWait(new ToggleLike('123'));
    expect(store.state.likedCards.isCardLiked('123')).toBe(true);

    // Second toggle
    await store.dispatchAndWait(new ToggleLike('123'));
    expect(store.state.likedCards.isCardLiked('123')).toBe(false);

    // Third toggle
    await store.dispatchAndWait(new ToggleLike('123'));
    expect(store.state.likedCards.isCardLiked('123')).toBe(true);
  });
