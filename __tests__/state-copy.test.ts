import { LikedCards } from '../src/features/cards/liked-cards';
import { State } from '../src/core/app-state';

test(`
  Given a selected card and a theme preference.
  When copy receives null for both fields and a new like.
  Then it keeps the selection and theme and updates only the likes.
`, () => {
  const state = new State({ selectedCardId: '42', colorScheme: 'dark' });

  const copy = state.copy({ selectedCardId: null, colorScheme: null, likedCards: new LikedCards([42]) });

  expect(copy.selectedCardId).toBe('42');
  expect(copy.colorScheme).toBe('dark');
  expect(copy.likedCards.ids).toEqual([42]);
  expect(state.likedCards.ids).toEqual([]);
});
