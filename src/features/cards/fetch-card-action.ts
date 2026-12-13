import { UserException } from 'kiss-for-react';
import { Action } from '../../core/action';
import { State } from '../../core/app-state';
import { DependencyError } from '../../core/dependencies/dependencies';
import { FetchCardPages } from "@/src/features/cards/fetch-card-pages-action";

export class CardNotFound extends UserException {
  constructor() {
    super('Card not found', { ifOpenDialog: false });
  }
}

function isValidCardId(id: string): boolean {
  if (!id || id.startsWith('0')) return false;

  for (const digit of id) {
    if (digit < '0' || digit > '9') return false;
  }
  return true;
}

/** A detail URL can open before the list has loaded any pages. */
export class FetchCard extends Action {
  constructor(readonly id: string) { super(); }

  nonReentrant = true;
  retry = { on: true, initialDelay: 350, multiplier: 2, maxRetries: FetchCardPages.maxRetries };
  checkInternet = { dialog: false };

  nonReentrantKeyParams() { return this.id; }
  get scopeKey() { return this.id; }

  abortDispatch() {
    return this.state.findCard(this.id) !== undefined;
  }

  async reduce() {
    if (!isValidCardId(this.id)) throw new CardNotFound();

    const card = await this.deps.loadCard(this.id);
    if (!card) throw new CardNotFound();

    return (state: State) => state.withLinkedCard(card);
  }

  shouldRetry(error: unknown) {
    return DependencyError.isRetryable(error);
  }

  wrapError(error: unknown) {
    if (!(error instanceof DependencyError)) return super.wrapError(error);
    return new UserException('Failed to load card.', { hardCause: error, ifOpenDialog: false });
  }
}
