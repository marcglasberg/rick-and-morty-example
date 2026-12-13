import { Pages, stateClass } from 'kiss-for-react';
import { Card } from '../features/cards/card';
import { LikedCards } from '../features/cards/liked-cards';
import { CardsPage } from './dependencies/dependencies';

type StateFields = Pick<State, 'cards' | 'linkedCards' | 'selectedCardId' | 'likedCards' | 'colorScheme'>;

@stateClass('State')
export class State {
  readonly cards: Pages<CardsPage, number>;
  /** Cards opened directly by URL, independent of the list's page order. */
  readonly linkedCards: readonly Card[];
  readonly selectedCardId: string | null;
  readonly likedCards: LikedCards;
  readonly colorScheme: 'light' | 'dark' | null;

  constructor({
    cards = Pages.empty<CardsPage, number>(),
    linkedCards = [],
    selectedCardId = null,
    likedCards = LikedCards.empty,
    colorScheme = null,
  }: Partial<StateFields> = {}) {
    this.cards = cards;
    this.linkedCards = linkedCards;
    this.selectedCardId = selectedCardId;
    this.likedCards = likedCards;
    this.colorScheme = colorScheme;
  }

  static readonly initialState = new State();

  get totalCount(): number {
    return this.cards.pages.at(-1)?.totalCount ?? 0;
  }

  findCard(id: string): Card | undefined {
    for (const page of this.cards.pages) {
      const card = page.cards.find(item => item.id === id);
      if (card) return card;
    }
    return this.linkedCards.find(card => card.id === id);
  }

  withLinkedCard(card: Card): State {
    return this.copy({ linkedCards: [...this.linkedCards, card] });
  }

  withSelectedCardId(selectedCardId: string): State {
    return this.copy({ selectedCardId });
  }

  withColorScheme(colorScheme: 'light' | 'dark'): State {
    return this.copy({ colorScheme });
  }

  withLikedCards(likedCards: LikedCards): State {
    return this.copy({ likedCards });
  }

  copy(changes: Partial<StateFields> = {}): State {
    return new State({
      cards: changes.cards ?? this.cards,
      linkedCards: changes.linkedCards ?? this.linkedCards,
      selectedCardId: changes.selectedCardId ?? this.selectedCardId,
      likedCards: changes.likedCards ?? this.likedCards,
      colorScheme: changes.colorScheme ?? this.colorScheme,
    });
  }
}
