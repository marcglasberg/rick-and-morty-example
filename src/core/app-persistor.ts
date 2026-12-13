import AsyncStorage from '@react-native-async-storage/async-storage';
import { ClassPersistor, Persistor } from 'kiss-for-react';
import { Platform } from 'react-native';
import { LikedCards } from '../features/cards/liked-cards';
import { State } from './app-state';

type SavedState = Pick<State, 'likedCards' | 'colorScheme'>;

function isServerRendering() {
  return Platform.OS === 'web' && typeof window === 'undefined';
}

function savedState({ likedCards, colorScheme }: State): SavedState {
  return { likedCards, colorScheme };
}

/** Only likes and the theme survive a restart. Cards are fetched again. */
export class AppPersistor extends Persistor<State> {
  private readonly storage = new ClassPersistor<SavedState>(
    async () => isServerRendering() ? null : AsyncStorage.getItem('state'),
    async (serialized) => {
      if (!isServerRendering()) await AsyncStorage.setItem('state', serialized);
    },
    async () => {
      if (!isServerRendering()) await AsyncStorage.removeItem('state');
    },
    [LikedCards],
  );

  async readState(): Promise<State | null> {
    try {
      const saved = await this.storage.readState();
      if (saved === null) return null;

      // Valid JSON can still have an incompatible shape.
      const { likedCards, colorScheme } = saved;
      if (likedCards instanceof LikedCards &&
          Array.isArray(likedCards.ids) && likedCards.ids.every(Number.isSafeInteger) &&
          (colorScheme === null || colorScheme === 'light' || colorScheme === 'dark')) {
        return new State({ likedCards, colorScheme });
      }
    } catch {
      // Unreadable data follows the same recovery path as an incompatible format.
    }

    await this.deleteState();
    return null; // Kiss saves the initial state and finishes startup.
  }

  saveInitialState(state: State): Promise<void> {
    return this.storage.saveInitialState(savedState(state));
  }

  deleteState(): Promise<void> {
    return this.storage.deleteState();
  }

  async persistDifference(previous: State | null, state: State) {
    if (previous?.likedCards === state.likedCards && previous.colorScheme === state.colorScheme) return;

    await this.storage.persistDifference(previous && savedState(previous), savedState(state));
  }
}
