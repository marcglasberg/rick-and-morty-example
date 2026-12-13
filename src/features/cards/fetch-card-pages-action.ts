import { LoadPages, Pages, UserException } from 'kiss-for-react';
import { State } from '../../core/app-state';
import { CardsPage, Dependencies, DependencyError } from '../../core/dependencies/dependencies';

export class FetchCardPages extends LoadPages<State, CardsPage, number> {
  static readonly maxRetries = 3;
  retry = { on: true, initialDelay: 350, multiplier: 2, maxRetries: FetchCardPages.maxRetries };
  checkInternet = { dialog: true };

  shouldRetry(error: unknown) {
    return DependencyError.isRetryable(error);
  }

  wrapError(error: unknown) {
    if (!(error instanceof DependencyError)) return super.wrapError(error);
    return new UserException('Failed to load cards.', { hardCause: error, ifOpenDialog: false });
  }

  getPagesFromState(state: State) {
    return state.cards;
  }

  applyPagesToState(state: State, cards: Pages<CardsPage, number>) {
    return state.copy({ cards });
  }

  initialPageParam() {
    return 1;
  }

  loadPage(page: number) {
    return (this.deps as Dependencies).loadCards({ page });
  }

  nextPageParam(last: CardsPage, _pages: readonly CardsPage[], page: number) {
    return page < last.totalPages ? page + 1 : null;
  }
}
