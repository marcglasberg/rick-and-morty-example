# Testing

Jest tests live in `__tests__/` at the project root. The suites cover feature behavior,
shared infrastructure and Expo Router navigation.

| What to test | Source | Example suite |
| --- | --- | --- |
| Cards, pagination and likes | [Cards](src/features/cards/) | [FetchCardPages](__tests__/fetch-card-pages-action.test.ts), [ToggleLike](__tests__/toggle-like-action.test.ts) |
| Theme preference | [Theme](src/features/theme/) | [ToggleTheme](__tests__/toggle-theme-action.test.ts) |
| Saving and restoring likes and the theme | [AppPersistor](src/core/app-persistor.ts) | [Persistence](__tests__/app-persistor.test.ts) |
| Opening cards and going back | [Cards UI](src/features/cards/ui/) and [routes](app/) | [Navigation](__tests__/card-navigation.test.tsx) |
| Portrait loading, errors and manual retry | [CardImage](src/features/cards/ui/CardImage.tsx) | [Images](__tests__/card-image.test.tsx) |
| Direct links, cached cards and concurrent lookups | [FetchCard](src/features/cards/fetch-card-action.ts) | [Single card](__tests__/fetch-card-action.test.ts) |
| Network, HTTP and GraphQL errors | [RealDependencies](src/core/dependencies/real-dependencies.ts) | [API responses](__tests__/real-dependencies.test.ts) |
| Demo delay by environment | [Dependency factory](src/core/dependencies/create-dependencies.ts) | [Environments](__tests__/create-dependencies.test.ts) |

Import actions and models directly from the feature. Import the app's `State` from
`src/core/app-state.ts`. For navigation tests, use `renderRouter` with a test store.
The navigation suite imports the detail screen through the route so it also exercises
the route's re-export.

## Running Tests

Run the suite from the project root.

```bash
npm test -- --runInBand
```

To run just the cards feature's like tests, use the suite's path.

```bash
npx jest __tests__/toggle-like-action.test.ts --runInBand
```

Also check TypeScript and the Expo and Kiss ESLint rules.

```bash
npm run typecheck
npx eslint . --max-warnings=0
```

## Using the VS Code Jest Extension

This project is configured to work with the Jest VS Code extension (by Orta). With this extension installed, you can:

1. See test results directly in the editor
2. Run tests by clicking the "Run Test" or "Debug Test" buttons that appear above each test
3. View test coverage
4. Debug tests with breakpoints

Notes:

- I disabled "Jest: Auto Run" setting.
- Use the Jest output panel to see detailed test results
- For test specific files, you can right-click and select "Jest: Run Tests in Current File"

## Test Structure

Tests for Kiss actions generally follow this pattern:

1. Set up the store with an initial state (and fake dependencies, if the actions use them)
2. Dispatch one or more actions
3. Wait for the actions to complete
4. Verify the new state

### BDD Format for Test Descriptions

Test descriptions should follow the Behavior-Driven Development (BDD) format using the pattern:

```text
Given [initial context/state].
When [action is performed].
And [additional context if needed].
But [exception to the rule if needed].
Then [expected outcome].
```

Each clause should be on a separate line for clarity. Always end with a period.

For example, to test that the ToggleLike action toggles a card's liked status:

```typescript
import { createStore, Store } from 'kiss-for-react';
import { State } from '../src/core/app-state';
import { ToggleLike } from '../src/features/cards/toggle-like-action';

let store: Store<State>;

afterEach(() => store.shutdown());

test(`
Given a card that is not liked.
When the ToggleLike action is dispatched with that card's ID.
Then the card should be marked as liked in the state.
`, async () => {

  // 1. Set up the store with initial state.
  store = createStore<State>({
    initialState: State.initialState,
    logger: () => {},
    logStateChanges: false
  });

  const cardId = '123';

  // Check initial state - card shouldn't be liked
  expect(store.state.likedCards.isCardLiked(cardId)).toBe(false);

  // 2 and 3. Dispatch the action and wait for it to complete.
  await store.dispatchAndWait(new ToggleLike(cardId));

  // 4. Verify the new state
  expect(store.state.likedCards.isCardLiked(cardId)).toBe(true);
});
```

## Adding New Tests

To add a new test for an action:

1. Match the action filename in `__tests__/`, e.g. `select-card-action.ts` gets `select-card-action.test.ts`.
2. Import the action, the state, and anything else the test needs
3. If the action uses the store's dependencies (`this.deps`), give the store fake ones (see below)
4. Declare `let store` in the suite and create a fresh store in each test or in `beforeEach`.
   Use `afterEach(() => store.shutdown())` so Jest waits for cleanup even if an assertion fails.
5. Write each test description in the multiline Given/When/Then format above.

### Testing pagination

The [FetchCardPages suite](__tests__/fetch-card-pages-action.test.ts) runs the real `LoadPages`
action with a simulated service. Dispatch `new FetchCardPages('next')` to append a page.
Check `store.state.cards.pageParams` for the loaded order and `hasNextPage` for
the end of the list. Test `'refresh'` separately because it replaces the loaded pages.

Use `store.setOnline(false)` after the final page to verify that another scroll skips
the request without a failure. The testing environment skips the demo delay.
The suite uses Jest's fake timers for retries. Pending service promises let a test
dispatch a like during a load.

### Testing failures and retries

With an immediately failing service, the pagination test expects calls at 0, 100,
300 and 700 ms. The [footer test](__tests__/card-pagination.test.tsx) checks all
three retry labels using the real `useRetryAttempts` hook and fake timers. It triggers
another end-of-list event after failure and verifies that scrolling resumes only
after a successful manual retry.

In action tests, make the injected service reject with a `DependencyError`. Use
`{ retryable: true }` for temporary failures. Advance Jest's fake timers and check
the calls to the service. A persistent temporary failure gets four attempts in total.
A permanent failure gets one. Verify that `status.originalError` and the user
exception's `hardCause` point to the same error. Use a plain `TypeError` to check
that programming errors propagate unchanged.

The [API response tests](__tests__/real-dependencies.test.ts) exercise urql by
mocking `fetch` and restoring it after each test. Keep HTTP status and GraphQL
payload cases here. A response with `character: null` and GraphQL errors counts
as a failed request. The same response without errors means the card is missing.

For direct links, hold the lookup open with a pending promise. Check that only the
spinner appears during loading, **Home** appears for **Card not found**, and
**Retry** appears for a failed request.

Verify that pending and failed requests leave `selectedCardId` unchanged. After a
successful lookup, check the ID below the character name. Return to the list and
open another card to verify that the blue border moves to the last card viewed.

### Injecting fake dependencies

Actions load data through the dependencies injected into the store (`this.deps`), never through
modules. So, instead of mocking modules with `jest.mock`, each test creates its own store with its
own dependencies. There is nothing global to set up or reset between tests:

```typescript
import { createStore, Store } from 'kiss-for-react';
import { State } from '../src/core/app-state';
import { Dependencies } from '../src/core/dependencies/dependencies';
import { SimulatedDependencies } from '../src/core/dependencies/simulated-dependencies';
import { Environment } from '../src/core/environment';
import { FetchCardPages } from '../src/features/cards/fetch-card-pages-action';

let store: Store<State, Dependencies, Environment>;

afterEach(() => store.shutdown());

test(`
Given an empty card list and simulated dependencies.
When FetchCardPages runs.
Then the store contains the first 20 cards.
`, async () => {
  store = createStore<State, Dependencies, Environment>({
    initialState: State.initialState,
    env: Environment.testing,
    deps: () => new SimulatedDependencies(),
  });

  await store.dispatchAndWait(new FetchCardPages('next'));
  expect(store.state.cards.pages[0].cards.length).toBe(20);
});
```

`SimulatedDependencies` returns 25 fake cards, in 2 pages. A test may also create a fake just for
itself, for example to record the calls or to fail on purpose. See `fetch-card-pages-action.test.ts`.
