# Testing

Jest tests live in `__tests__/` at the project root. The suites cover feature behavior,
shared infrastructure and Expo Router navigation.

Import actions and models directly from the feature. Import the app's `State` from
`src/core/app-state.ts`. For navigation tests, use `renderRouter` with a test store.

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

Write tests with [easy-bdd-tool-jest](https://www.npmjs.com/package/easy-bdd-tool-jest).
Create one `Feature` per suite and start each test with `Bdd(feature).scenario(...)`.
Describe the behavior with `.given()`, `.when()` and `.then()`. Put the test code
and assertions in `.run()`.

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
import { Bdd, Feature } from 'easy-bdd-tool-jest';
import { createStore, Store } from 'kiss-for-react';
import { State } from '../src/core/app-state';
import { ToggleLike } from '../src/features/cards/toggle-like-action';

const feature = new Feature('Card likes');

let store: Store<State>;

afterEach(() => store.shutdown());

Bdd(feature)
  .scenario('Like a card')
  .given('a card that is not liked.')
  .when("the ToggleLike action is dispatched with that card's ID.")
  .then('the card should be marked as liked in the state.')
  .run(async () => {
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

### Testing failures and retries

In action tests, make the injected service reject with a `DependencyError`. Use
`{ retryable: true }` for temporary failures. Advance Jest's fake timers and check
the calls to the service. Verify that `status.originalError` and the user
exception's `hardCause` point to the same error. Use a plain `TypeError` to check
that programming errors propagate unchanged.

### Injecting fake dependencies

Actions load data through the dependencies injected into the store (`this.deps`), never through
modules. So, instead of mocking modules with `jest.mock`, each test creates its own store with its
own dependencies. There is nothing global to set up or reset between tests:

```typescript
import { Bdd, Feature } from 'easy-bdd-tool-jest';
import { createStore, Store } from 'kiss-for-react';
import { State } from '../src/core/app-state';
import { Dependencies } from '../src/core/dependencies/dependencies';
import { SimulatedDependencies } from '../src/core/dependencies/simulated-dependencies';
import { Environment } from '../src/core/environment';
import { FetchCardPages } from '../src/features/cards/fetch-card-pages-action';

const feature = new Feature('Loading card pages');

let store: Store<State, Dependencies, Environment>;

afterEach(() => store.shutdown());

Bdd(feature)
  .scenario('Load the first page')
  .given('an empty card list and simulated dependencies.')
  .when('FetchCardPages runs.')
  .then('the store contains the first 20 cards.')
  .run(async () => {
    store = createStore<State, Dependencies, Environment>({
      initialState: State.initialState,
      env: Environment.testing,
      deps: () => new SimulatedDependencies(),
    });

    await store.dispatchAndWait(new FetchCardPages('next'));
    expect(store.state.cards.pages[0].cards.length).toBe(20);
  });
```

A test may also create a fake just for
itself, for example to record the calls or to fail on purpose. See `fetch-card-pages-action.test.ts`.
