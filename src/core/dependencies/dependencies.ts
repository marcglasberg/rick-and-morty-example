import { Card } from '../../features/cards/card';

/** A known service failure. Only transient failures are safe to retry automatically. */
export class DependencyError extends Error {
  readonly retryable: boolean;

  constructor(message: string, { retryable = false, cause }: { retryable?: boolean; cause?: unknown } = {}) {
    super(message, { cause });
    this.retryable = retryable;
  }

  static isRetryable(error: unknown): boolean {
    return error instanceof DependencyError && error.retryable;
  }
}

/** One page of cards, and the totals of the whole collection. */
export interface CardsPage {
  readonly cards: readonly Card[];
  readonly totalCount: number;
  readonly totalPages: number;
}

/**
 * The services the actions use. They are injected into the store (see `createDependencies`),
 * and the actions read them as `this.deps`. They return app state objects, never the raw
 * GraphQL or REST data, so the rest of the app doesn't know where the data comes from.
 */
export interface Dependencies {
  loadCards({ page }: { page: number }): Promise<CardsPage>;
  loadCard(id: string): Promise<Card | null>;
}
