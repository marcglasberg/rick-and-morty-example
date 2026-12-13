# Rick and Morty Example: a Kiss State Management Demo

This **Rick and Morty Example** is a React Native application using:

* [Kiss state management](https://kissforreact.org), state management for React built for AI agents
* [Rick and Morty API](https://rickandmortyapi.com/) with GraphQL
* [Expo](https://expo.dev)

View it running here: https://rick-and-morty-example.expo.app/

> **This app is simple on purpose.**
> It's a reference example for [Kiss](https://kissforreact.org), not a showcase of UI design
> or of everything a production app needs. The UI is intentionally plain, and the features are
> few, so that nothing gets in the way of what this repo is about: **the architecture**. Look at
> how the state, actions, and dependencies are organized, how little code each feature takes,
> and how easy it is to test. The same structure scales to apps with thousands of files.

## Built for AI agents

Kiss is designed for apps written with AI coding agents like Claude Code, Codex and Gemini. 
This repo is also meant to be read by agents, 
as an example of what a well-structured Kiss app looks like.

Agents don't usually go wrong typing code. They go wrong when they have to choose: where does this
state live, where is this error handled, how is this call retried? When an app does the same thing
in three different ways, an agent will pick one at random, or invent a fourth. Kiss removes most of
those choices, and this app shows the result:

* **One way to change state.** Every state change is an action (see [Actions](#actions)), so an agent
  that reads one action knows how to write the next.
* **Code is grouped by feature.** Each [feature directory](#directory-structure) holds its models,
  actions and UI. For example, the card list and detail screen share the same action for likes.
* **State is easy to find.** All state lives in one store, made of plain immutable classes
  (see [The State](#the-state)). An agent searching for existing state finds it, instead of
  creating a duplicate.
* **Common features are one line.** Loading spinners, error messages, retries, checking the internet
  connection, and persistence come from Kiss, so the agent doesn't write (and you don't review)
  custom code for each.
* **Easy to test.** Business logic is separate from the UI, so the agent can write and run plain
  tests for it (see [Testing](#testing)).
* **A linter checks the agent's work.** The Kiss linter finds mistakes that compile fine but fail at
  runtime. The [`AGENTS.md`](AGENTS.md) file tells agents to run it, so they fix their own mistakes
  without spending tokens guessing (see [Linting](#linting)).

The code an agent sees is its strongest instruction: it copies the patterns around it. A clean
example like this one keeps it on track, session after session.

### Using this repo with your agent

* To learn Kiss, tell your AI agent:

  > "Read https://kissforreact.org/kiss-state-management-docs.md, then read
  > https://github.com/marcglasberg/rick-and-morty-example, and explain to me 
  > in simple terms how Kiss works."

* To start a new **Expo** app, tell your AI agent:

  > "Clone https://github.com/marcglasberg/rick-and-morty-example into a new folder.
  > Remove the Rick and Morty features (cards, likes, GraphQL), but keep the architecture,
  > the linter, the tests setup, and AGENTS.md. Rename the app to <name>, remove the EAS
  > projectId from app.json, and start a fresh git history."

* For an existing app, or one that doesn't use Expo, tell your AI agent:

  > "Use https://github.com/marcglasberg/rick-and-morty-example as a reference for
  > the structure of my app."

Two AI agents explain, in their own words, why Kiss helps them:

* [Claude's opinion](https://kissforreact.org/react/getting-started/claude-opinion-kiss) and
* [Codex's opinion](https://kissforreact.org/react/getting-started/codex-opinion-kiss).

## Most React apps turn into a mess

Many React apps turn into a mess. Not at first. Early on they feel quick and easy. But soon every change touches too
many files, bugs slip in, and adding features feels risky. State, effects, and async logic hide everywhere. Testing
becomes so hard that many teams just give up.

Why? Because most apps grow with no clear structure. Logic mixes with UI. State lives in too many places. Side effects
are scattered. Data fetching is ad hoc. Contexts sprawl. Race conditions appear. Third-party kits leak everywhere. The
result is a tangle of invisible flows, brittle code, and features that are slow to ship.

It doesn't have to be this way.

Your AI agent can build an app that stays simple, at 10 files or 10,000. An app where business logic, UI, and data layers are
separate and pluggable. Where state is centralized, predictable, and testable. Where adding a feature is obvious, and
testing it is straightforward.

This repo is about building that kind of app.

## The problems we are meant to solve here

<details>
<summary>Click here to see all the problems that were taken into consideration when architecting this app</summary>

> Fuzzy architecture. No clear modules or layers. Everything imports everything. Too much global state. Separating local
> state from server state. Prop drilling. Data passed through long chains of components, so small changes ripple.
> Overuse of context. Contexts as mutable stores make flows hidden and hard to track. Hidden side effects. Business
> logic lives in useEffect and event handlers instead of pure functions. Wrong effect deps. Missing or extra
> dependencies cause stale data, loops, or random bugs.
> Complex custom hooks. Hooks that fetch, mutate, cache, and navigate at once are hard to reason about.
> Async race conditions. Stale responses overwrite fresh state. Mixed concerns. UI, data fetching, and
> business rules sit in the same component. Re-render storms, where wide contexts or unstable props trigger whole app
> updates. Memo misuse. useMemo and useCallback used blindly, hiding real problems and adding noise.
> Ad hoc data fetching.
> Every screen fetches the same data in its own way, with no cache policy. Feature flags everywhere. Flags change flows
> at runtime and multiply code paths to test. Copy/paste patterns. Similar code forks over time and drifts out of sync.
> Weak typing or no typing. Any shaped objects and dynamic props hide contract breaks. Overly clever patterns. HOCs,
> render props, or meta abstractions stack up and confuse the flow. Styling sprawl, with many styling systems in one
> app, theme drift, and style props passed through deep trees. Routing and navigation glue. Guard logic, deep links, and
> params handled in many places. Error handling as an afterthought. Failures are swallowed or handled per screen, not
> once at the edge. Modules that manage their own state make tests and reuse hard. Heavy third party kits. Poor
> boundaries for IO. Direct calls to fetch, localStorage, AsyncStorage, or native APIs inside components.

</details>

<details>
<summary>Click here to see the **testing** problems that were taken into consideration</summary>

> Logic tied to React. Most rules live inside components or effects, not in pure functions you can import and test.
> Tight coupling. Components reach into global singletons or contexts, so you need the whole app to render one test.
> Side effects on mount. Network calls, timers, and subscriptions start as soon as a component renders.
> No seams for mocking.
> Fetch, storage, and native APIs are used directly instead of through thin adapters. Non-deterministic flows. Races,
> random IDs, and clock-based logic make tests flaky. Over deep trees. To test one branch, you must render a large tree
> with many providers and routers. Poor test hooks. No stable data, and dynamic labels make queries fragile.

</details>

## The goal of this repo

The goal of this repo is to show AI agents how to build an app that stays simple as it grows, and is easy to understand, modify,
maintain, and test. Business logic, UI, and data layers are completely separate and pluggable. State is centralized for
easy management, caching, and updates.

### Key principles:

1. Make the app easy not just at the start, but when it has thousands of files. Libraries like TanStack Query or Relay
   may feel simple at first but get harder to manage as the app grows.

2. Make the process of adding features and testing obvious. Some libraries like Redux Toolkit, MobX, and Zustand make
   parts of this clear but leave other parts complex.

3. Make it hard to go off track. When there is one clear way to do each thing, both people and AI agents keep the
   code consistent, even after many changes made by many hands.

When reviewing your agent's design, ask:

* Will this stay simple when the app is large?
* Is it simple for all the kinds of tasks real-world apps require?
* Will an AI agent that reads this code know how to write the next feature?

These ideas can be applied with any state management or framework (TanStack Query, Redux Toolkit, MobX, Zustand, Relay,
etc.). But [Kiss state management](https://kissforreact.org) was built from the ground up with these principles in mind,
so it naturally supports them.

## What does the app do?

The app is a card collection for Rick and Morty characters, where users can:

* View a list of cards
* Scroll the list to load more cards (infinite scroll)
* Retry fetching cards when there is no internet connection
* View details of individual cards by tapping them
* Like or unlike cards by tapping the heart icon
* Reload the app and see that the likes are locally saved
* Toggle between light and dark themes
* Haptic feedback (vibration) for card taps and likes

## Disclaimer

This app uses the free [Rick and Morty API](https://rickandmortyapi.com/) to load images and character data. Sometimes
the API is unavailable or unstable, which can cause the app to fail to load cards. In this case, try again later.

## Installation (optional)

<details>
<summary>Click here to see installation instructions</summary>

&nbsp;

The app can be viewed running [here](https://rick-and-morty-example.expo.app/), but if you want to run it locally,
ask your agent to set it up for your preferred platform using these steps:

1. Use a patched supported Node release (validated with Node 24.22.1), then install the locked
   dependency graph:

   ```bash
   npm ci
   npm run validate
   ```

   Investigate dependency mismatches with `npx expo install --check` and `npx expo-doctor`.
   Do not bypass peer checks with `--force` or `--legacy-peer-deps`, and don't run
   `npm audit fix --force`: it suggests old Expo and Jest versions that don't work with this SDK.

   To upgrade the Expo SDK, follow
   [Expo's upgrade guide](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/),
   run `npx expo install --fix`, and then `npm run validate` again.

2. Start the app locally (in your local machine)

   ```bash
   npx expo start
   ```

   You'll see a QR code in the output.

3. Android: Use an SDK 58 development build, or **Expo Go** once an SDK 58-compatible release is available on your phone. It's available on the Play Store. Open the app and click "Scan QR
   Code" to scan the QR code.

4. iOS: Use an SDK 58 development build, or **Expo Go** once an SDK 58-compatible release is available on your phone. It's available on the App Store. Then, open your device camera and
   tap the link that appears.

5. Alternatively, you can run the app in an Android emulator or iOS simulator, or create a development build. More
   information:

    * [Expo Go](https://expo.dev/go)
    * [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
    * [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
    * [development build](https://docs.expo.dev/develop/development-builds/introduction/)

6. Alternatively, you can run the app locally for the web only, with:

   ```bash
   npx expo start --web
   ```     

Note: _During development, when your agent edits the app files, it should reload automatically, both in the Expo Go app or web
browser. Under WSL (Windows Subsystem for Linux), the auto-reload may not work. If that happens, start the web
server (`npx expo start`) in the regular Windows terminal instead of WSL._

### Publishing the app to the web

The app uses React Native for web (RNW), which is a set of component libraries such as `<View>`, and `<Text>`, that wrap
react-dom primitives such as `<div>`, `<p>`, and `<img>`. This means this app can run both on mobile devices and in a
web browser.

You can see the app running [here](https://rick-and-morty-example.expo.app/).
This deployment was done with Expo's free EAS hosting service, following these steps:

1. Create an Expo account at https://expo.dev/signup
2. In the terminal: `npm install --global eas-cli`
3. In the terminal: `eas login` and use your Expo account username and password
4. In the terminal: `npx expo export --platform web`
5. In the terminal: `eas deploy`
6. Agree to connect an EAS project (if you haven't done so yet)
7. Choose a preview subdomain name (in our case, `rick-and-morty-example` was chosen)
8. Test the deployment by opening the provided preview URL
9. If everything looks good, you can publish the app with `eas deploy --prod`
10. The app will be available at: https://rick-and-morty-example.expo.app

If your agent changes the app and you want to publish a new version, run:

1. In the terminal: `npx expo export --platform web`
2. In the terminal: `eas deploy` or `eas deploy --prod`
3. Go to https://rick-and-morty-example.expo.app and reload.

Note, the app is published as a single-page application (SPA), as set by the `app.json` file:

```json
{
  "expo": {
    "web": {
      "output": "single"
    }
  }
}
```

For more information, see: https://docs.expo.dev/eas/hosting/get-started

### Initial template

The app was initially created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app),
which sets up the basic template of a Expo app with TypeScript support. Kiss and its linter
(see [Linting](#linting)) were then added to the `package.json` file:

```json
{
  "dependencies": {
    "kiss-for-react": "3.1.0"
  },
  "devDependencies": {
    "eslint-plugin-kiss-for-react": "1.3.3"
  }
}
```

</details>

&nbsp;

# The App Architecture

The app uses the [Kiss state management](https://kissforreact.org) package to manage the app state and actions. Kiss is
a complete but easy-to-use state management library for React and React Native that provides a simple way to manage
application state with immutable objects and actions, similar to Redux, but much easier to use.

## The information flow

Here are the layers and how information flows in the app:

![App Architecture](Scheme.jpg)

1. When the app opens, React renders the UI. The UI asks the **"store"** for the pieces of **"state"** it needs to
   render.

2. The store sends the requested state to the UI synchronously. The UI renders using that data.

3. Whenever the user interacts with the UI, it dispatches **"actions"**, which represent desired changes in the app
   state. Dispatching an action is the only way to change the state.

4. While the action is running, it notifies the UI so the UI can show a progress indicator.

5. The running action has access to the action parameters, the full app state, and any information loaded from external
   services. Loading data from the server is done through the **dependencies**: services injected into the store, which
   the actions use.

6. The dependencies talk to external services over HTTP. They can call REST endpoints or send GraphQL queries, but those
   details are hidden inside the dependencies.

7. Inside the dependencies, the external service replies. The dependencies parse and map the response into app state
   models that the app can use directly.

8. The dependencies return the result to the action.

9. The action completes by producing a new, modified app state. This becomes the new app state.

10. All parts of the UI that depend on the modified state rebuild automatically, showing the updated data.

&nbsp;

### In more detail

Since the above explanation may feel a bit abstract, let's review it again in more detail and concrete code examples:

![App Architecture](Scheme.jpg)

1. When the app opens, React renders the UI. The UI is made of React components that use selectors
   (`useSelect` hook) to ask the **store** for the parts of the **state** they need to render.
   Example: the `isCardLiked` selector tells the app if a card with a given id is liked or not:
   ```typescript
   const isLiked = useSelect((state: State) => state.likedCards.isCardLiked(id));
   ```   
   This selector is in [CardDetailScreen](src/features/cards/ui/CardDetailScreen.tsx).

2. When prompted by a selector, the store sends the requested state to the UI synchronously. Components render using
   that state. For example, the component may use the `isLiked` boolean to render the heart icon as a gray outline or
   solid red.

3. Suppose the user interacts with the UI in a way that requires new data from the server. Components then dispatch
   actions (`useDispatch` hook) that are named to reflect the desired change in state. Dispatching an action is the only
   way to change state.
   The UI dispatches [FetchCardPages](src/features/cards/fetch-card-pages-action.ts) in three cases.
    * [HomeScreen](src/features/cards/ui/HomeScreen.tsx) loads the first page once the store is ready.
    * The same screen requests another page when the user scrolls near the end of the list.
    * The Retry button in [ParallaxScrollView](src/features/cards/ui/ParallaxScrollView.tsx) requests the page again.
   ```tsx
   <Button
     title="Retry"
     onPress={() => dispatch(new FetchCardPages('next'))}
   />
   ```

4. The UI can ask to be notified when an action is running, by using the `useIsWaiting` hook. It can then show a
   progress indicator. The `isLoading` selector in `ParallaxScrollView` tracks the request.
   ```typescript
   const isLoading = useIsWaiting(FetchCardPages);
   ``` 

5. A running action can use three types of information:
    * Parameters passed from the UI (in the `dispatch` call itself).
    * The entire app state, which is directly accessible in the action as `this.state`.
    * Data loaded from the server, local device, or third-party services.
      This is done through the **dependencies**, which are injected into the store. They contain all the logic for
      REST or GraphQL calls, hiding those details from the app, and expose a clean interface to the business layer.
      [FetchCardPages](src/features/cards/fetch-card-pages-action.ts) calls the service through `this.deps`.
   ```typescript
   return (this.deps as Dependencies).loadCards({ page });
   ```

6. The dependencies talk to external services over HTTP. They can use REST or GraphQL, but the app only sees the
   [Dependencies interface](src/core/dependencies/dependencies.ts).
   ```typescript
   export interface Dependencies {
     loadCards({ page }: { page: number }): Promise<CardsPage>;
     loadCard(id: string): Promise<Card | null>;
   }
   ```

7. Inside the dependencies, the external service replies. They parse and map the response into app state models that
   the app can use directly. For example, [RealDependencies](src/core/dependencies/real-dependencies.ts)
   fetches data from the Rick and Morty API using GraphQL.

8. The dependencies return the result to the action.

9. The action completes by returning a new, modified app state. This becomes the new app state.

10. All parts of the UI that use the modified state rebuild automatically, showing the updated data.

&nbsp;

### Separation of concerns

Finally, let's see the diagram again, but this time use it to find out why this architecture makes it easy for both
humans and AI to understand and modify the app:

![App Architecture](Scheme.jpg)

* **To the right of the diagram you can see the UI Layer.**
  It doesn't need to know about any business rules, about the server, the device, or 3rd-party services.
  It is completely isolated from those. All it can do is:
    - Arrow 1: Request parts of the state
    - Arrow 2: Receive the requested parts of the state
    - Arrow 3: Dispatch actions
    - Arrow 4: Get informed about actions that are running or that failed
    - Arrow 10: Get notified of state changes, so that it rebuilds

* **In the middle of the diagram you can see the BUSINESS Layer.**
  It doesn't need to know about how the UI is build, about the server, the device, or 3rd-party
  services. It is completely isolated from those. All it can do is:
    - Arrow 1: Receive requests from the UI, to send it parts of the state
    - Arrow 2: Respond with the requested parts of the state
    - Arrow 3: Run dispatched actions
    - Arrow 4: Inform the UI about actions that are running or that failed
    - Arrows 5 and 8: Ask and receive data from the dependencies (load from server, device, or 3rd-party services)
    - Arrow 9: Create a new, modified copy of the state, which becomes the new app state
    - Arrow 10: Notify the UI that the state changed (automatically)

* **To the left of the diagram you can see the DATA Layer.**
  It doesn't need to know about how the UI is build, and it doesn't need to know about business rules.
  It is completely isolated from those. All it can do is:
    - Arrows 5 and 8: Receive a data request and reply to it
    - Arrows 6 and 7: Contact the server and load from it

## Directory structure

Start in [src/features/](src/features/) when changing a feature. Each feature keeps its immutable
models and Kiss actions at the top level, with one action per file. Its `ui/` directory contains
the screens, components and presentation hooks that use them.

| Directory | Responsibility |
| --- | --- |
| [src/features/cards/](src/features/cards/) | Cards, pagination, selection and likes |
| [src/features/cards/ui/](src/features/cards/ui/) | Home and detail screens, scrolling, retry and card navigation |
| [src/features/theme/](src/features/theme/) | The action that changes the theme preference |
| [src/features/theme/ui/](src/features/theme/ui/) | Theme toggle, colors and hooks that resolve the active theme |
| [src/core/](src/core/) | App state, base action, store setup, environment and persistence |
| [src/core/dependencies/](src/core/dependencies/) | Service contracts, real and simulated services, and the factory that selects them |
| [src/core/ui/](src/core/ui/) | Shared controls, haptic feedback, app frame and fallback screen |
| [app/](app/) | Expo Router routes, redirects and layouts. Route files re-export their screens. |
| [__tests__/](__tests__/) and [__mocks__/](__mocks__/) | Jest suites and shared mocks. See [Testing](TESTING.md). |

For example, to change how likes work, open [LikedCards](src/features/cards/liked-cards.ts)
and [ToggleLike](src/features/cards/toggle-like-action.ts). Both screens dispatch that action.
To change the theme button shown on the home screen, open [ThemeToggle](src/features/theme/ui/ThemeToggle.tsx)
in the theme feature. The home screen only needs to render it.

## The State

[src/core/app-state.ts](src/core/app-state.ts) combines the feature data in one immutable `State` object.

```typescript
cards: Pages<CardsPage, number>; // Loaded pages and their page numbers
linkedCards: readonly Card[]; // Cards loaded individually by URL
selectedCardId: string | null; // Last card viewed in this session
likedCards: LikedCards; // List of liked card IDs  
colorScheme: 'light' | 'dark' | null;
```

The `State` object knows how to modify itself. We call its methods to generate modified copies of the state. We don't
need to access its internal details directly to make modifications. By calling its methods, we obtain a new state object
reflecting the desired changes. This approach simplifies modifying, reasoning about, and testing the state.

The `cards` field starts as `Pages.empty()`. Each `CardsPage` contains a read-only array of
cards and the API's totals. `State.totalCount` reads the count from the latest page, and
`State.findCard(id)` searches the loaded pages for the detail screen.

## Actions

In Kiss, the so-called **actions** are dispatched to modify the state. These actions have access to the entire app state
as an immutable snapshot. Each action includes a `reduce` method, which returns a new, modified copy of the state. This
modified copy then becomes the new app state.

This approach centralizes the state management logic, making it easier to reason about state changes. For example, here
is the action to toggle the like status of a card:

```typescript
export class ToggleLike extends Action {

  // Card ID to toggle
  constructor(public cardId: string) { super(); }

  reduce() {
    // Toggle the card in likedCards
    let newLikedCards
      = this.state.likedCards.toggleCard(this.cardId);

    // Return a new state with updated liked cards
    return this.state.withLikedCards(newLikedCards);
  }
}
```

Let's look at a more complex action:

### Fetching cards

[FetchCardPages](src/features/cards/fetch-card-pages-action.ts) extends
[LoadPages](https://kissforreact.org/react/advanced-actions/paged-loading). Kiss supplies the
reducer. The action tells Kiss where to find the pages, how to load one and when to stop.

```typescript
export class FetchCardPages extends LoadPages<State, CardsPage, number> {
  static readonly maxRetries = 3;
  retry = { on: true, initialDelay: 100, multiplier: 2, maxRetries: FetchCardPages.maxRetries };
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
```

`new FetchCardPages('next')` loads page 1 on an empty list and appends one page on each
subsequent request. The server's `totalPages` determines when the list ends, so pages
can vary in size. Kiss applies the result to the latest state, preserving likes made
during the request.

Kiss skips a duplicate `'next'` while a load is running. After the final page, it skips
`'next'` before checking connectivity, so scrolling offline cannot trigger a spurious
connection error. `LoadPages` already controls concurrency and is incompatible with
`nonReentrant`.

To reload all pages already shown, dispatch `new FetchCardPages('refresh')`. This is also
the default mode when the constructor receives no argument. Kiss replaces the pages
together and stops early if the server now reports fewer pages. The UI uses `'next'`
for initial loading, scrolling and manual retries.

### Opening a card by URL

Open `/card/6` directly or reload the detail screen. [CardDetailScreen](src/features/cards/ui/CardDetailScreen.tsx)
reads the ID from Expo Router and dispatches [FetchCard](src/features/cards/fetch-card-action.ts)
through `useStoreEffect` when the store is ready or the ID changes.

The action skips the request if `state.findCard(id)` already finds the card. Otherwise it asks
`this.deps.loadCard(id)` for that character alone. The result goes into `linkedCards` for the
current session, so opening a link leaves the list's page numbers and order intact.

Kiss tracks failures by ID through `scopeKey`. While the request is pending, the screen
shows only a spinner. An invalid ID or a successful lookup with `character: null` gives
**Card not found** and a **Home** button. A failed request offers **Retry**. After a
successful load, Back returns to the list if the link opened without history.

### Remembering the last card viewed

The URL identifies the requested card. A second `useStoreEffect` tracks the ID of the
card available in the store. It dispatches [SelectCard](src/features/cards/select-card-action.ts)
in `onMount` for a cached card or in `onDepsChange` when a lookup succeeds.
A failed lookup keeps the previous selection. Loading a list page alone selects nothing.

Both screens read `state.selectedCardId` with `useSelect`. The detail screen shows the ID
below the name. [HomeScreen](src/features/cards/ui/HomeScreen.tsx) draws a thin blue border
around the matching card once its page loads. The selection lasts for the current session.

### Loading character images

[CardImage](src/features/cards/ui/CardImage.tsx) displays a spinner while the portrait
loads and offers **Retry image** if it fails. Retrying remounts just the image with
the same URL. The list stays in place and no GraphQL action runs.

Each portrait keeps its own loading status in React. Changing the image URL resets
that status. Expo Image uses memory and disk caching on native platforms. On the web,
the browser caches images according to the server's HTTP headers.

## Handling failures and retries

Both `FetchCardPages` and `FetchCard` use the same policy. Each layer has a small job.

1. **Check connectivity.** Kiss reads the store's online status before running the
   reducer. [createAppStore](src/core/create-app-store.ts) connects `onlineSource` to
   NetInfo. If the device is offline, Kiss skips the request and raises a
   `UserException`. The list enables the offline dialog with `checkInternet = { dialog: true }`.
   The detail screen uses `dialog: false` and shows the message inline.
2. **Classify the failure.** [RealDependencies](src/core/dependencies/real-dependencies.ts)
   translates urql failures into [DependencyError](src/core/dependencies/dependencies.ts)
   and keeps the original error in `cause`. It marks network failures without a response
   and HTTP 408, 429, 500, 502, 503 and 504 as retryable. Cancellations, invalid payloads
   and GraphQL errors in a successful HTTP response do not trigger automatic retries.
3. **Decide whether to retry.** The action's `shouldRetry()` checks the classification.
   Kiss handles the timing and allows up to three retries after the first attempt.
   Pagination starts immediately and waits 100, 200 and 400 ms after successive
   transient failures. These waits are separate from the demo delay in the service.
   Single-card lookups use the default Kiss retry intervals.
4. **Explain the failure.** If the request still fails, `wrapError()` converts a
   `DependencyError` into a short `UserException` and preserves the technical error in
   `hardCause`. The screen shows the message inline, so `ifOpenDialog: false` avoids a
   second message. Existing user exceptions pass through unchanged. Unexpected errors
   reach the store's `errorObserver`, which lets them surface in development and logs
   them with a generic user message in release builds.

[ParallaxScrollView](src/features/cards/ui/ParallaxScrollView.tsx) uses
`useIsFailed(FetchCardPages)` to show the footer and `useExceptionFor(FetchCardPages)` to read
the message. Pressing **Retry** dispatches `new FetchCardPages('next')` again. Previously
loaded pages stay visible. On a direct link, **Retry** dispatches `new FetchCard(id)`.

## Dependencies

The dependencies are the services the actions use. Here, that's the code that loads the cards from the server. Instead of
being imported from modules, they are injected into the store, as recommended by the
[Kiss docs](https://kissforreact.org). They live in [src/core/dependencies/](src/core/dependencies/).

* `dependencies.ts`: The `Dependencies` interface and `DependencyError` describe the service contract.
* `real-dependencies.ts`: `RealDependencies` loads the cards from the Rick and Morty API, with GraphQL.
* `simulated-dependencies.ts`: `SimulatedDependencies` returns fake cards, without the server.
* `create-dependencies.ts`: Creates the dependencies that fit the store's environment.

GraphQL isn't used anywhere else in the app. The app must ask the dependencies to load or save data.

**IMPORTANT:** The dependencies return immutable objects that are already in their ideal format for being used by the
app. They never "leak" the JSON format of the GraphQL. This uncouples the app from the GraphQL implementation, and allows
the server API to evolve independently and with minimal impact on the app.

### Injecting them into the store

The [root layout](app/_layout.tsx) calls `createAppStore(Environment.production)` once.
[createAppStore](src/core/create-app-store.ts) passes the environment and the dependency factory to Kiss.

```typescript
export function createAppStore(env: Environment) {
  return createStore<State, Dependencies, Environment>({
    initialState: State.initialState,
    env,
    deps: createDependencies,
    // Other options omitted.
  });
}
```

The factory reads `store.env` to choose the services. Kiss types `store.deps` as `unknown` inside the factory
because the services are still being created.

The [factory](src/core/dependencies/create-dependencies.ts) adds a short delay to list and
detail requests so the loading indicators are visible in the demo.

| Environment | Card data | Artificial delay |
| --- | --- | --- |
| `production` (default) and `staging` | Public Rick and Morty GraphQL API | 200 ms |
| `simulation` | 25 local cards | 200 ms |
| `testing` | 25 local cards | None |

The [base action](src/core/action.ts) uses the same type arguments as the store.
Actions extending this base inherit typed access to `this.state`, `this.deps` and `this.env`.

```typescript
export abstract class Action extends KissAction<State, Dependencies, Environment> {}
```

Components don't use the dependencies. They dispatch actions, and the actions use the dependencies.

### Simulating the dependencies

Since the dependencies completely encapsulate server communications, they can be **simulated** during development, and
also when running tests. This allows an AI agent to develop and test the app without real server connectivity.

To use simulated cards during development, change the store initialization in [app/_layout.tsx](app/_layout.tsx).

```typescript
const store = createAppStore(Environment.simulation);
```

The store then creates `SimulatedDependencies` instead of `RealDependencies`, and the app will have only 25 fake cards in
2 pages.

This is very helpful for development, as it allows the agent to create app features that need information that's not yet
available in the server API. This uncouples the app development from the server development.

In action tests, each test creates its own store with its own dependencies. There is nothing global to set up or reset, and no
module mocking. Here is a simplified example from `fetch-card-pages-action.test.ts`.

```typescript
let store: Store<State, Dependencies, Environment>;

afterEach(() => store.shutdown());

test('FetchCardPages loads the first page', async () => {
  store = createStore<State, Dependencies, Environment>({
    initialState: State.initialState,
    env: Environment.testing,
    deps: () => new SimulatedDependencies(),
  });

  await store.dispatchAndWait(new FetchCardPages('next'));
  expect(store.state.cards.pages[0].cards.length).toBe(20);
});
```

A test can also give the store a fake made just for that test. In the same file, one test uses a fake that records which
pages the `FetchCardPages` action asked for.

## Card list

`HomeScreen` selects `state.cards` and flattens the loaded pages for the list with
`pages.pages.flatMap(page => page.cards)`. When another page is available,
`onEndReached` dispatches `new FetchCardPages('next')`. The list disables this
callback while loading and after a failure. Changing the footer's height cannot
start another request while the error is visible. Press **Retry** to resume.

We use Kiss's hooks:

* `const isLoading = useIsWaiting(FetchCardPages);` to show a "Loading page..." message with a spinner while a page of
  cards is being fetched.

* `useRetryAttempts(FetchCardPages)` returns zero for the initial request. When Kiss
  starts waiting for a retry, the footer shows the attempt number, e.g.
  **Retrying page 7... (1/3)**. The limit comes from `FetchCardPages.maxRetries`.
* `useIsFailed(FetchCardPages)` shows a "Retry" button if the fetch fails.

As you can see, we get all this functionality of the card list almost for free, with very little code, just by using the
state management system itself to monitor that the action is running or has failed.

## Saving likes and the theme

[`AppPersistor`](src/core/app-persistor.ts) gives Kiss's `ClassPersistor` just two fields to save
under the `state` key in AsyncStorage. It skips writes when neither field has changed.

```typescript
function savedState({ likedCards, colorScheme }: State): SavedState {
  return { likedCards, colorScheme };
}
```

The application state classes have stable names. For example, `@stateClass('LikedCards')` preserves the name
even when a production build shortens class names. Only `LikedCards` is registered with `ClassPersistor`
because the theme is a string or `null`. The saved data looks like this.

```json
{ "likedCards": { "ids": [1, 42], "*type": "LikedCards" }, "colorScheme": "dark" }
```

On startup, Kiss restores the `LikedCards` instance, including its methods. The app creates a fresh
`State` with those likes and the saved theme, then fetches the cards again. If the saved preferences
are unreadable or incompatible, `AppPersistor` removes only the `state` key and returns `null`.
Kiss saves the initial state and the app starts with no likes and the system theme.

Kiss waits up to 2 seconds between saves. Since the app may be killed while in the background, before that time ends,
the app saves the state as soon as it goes to the background (in `app/_layout.tsx`):

```typescript
useStoreEffect({
  onBlur: (store) => store.persistAndPausePersistor(),
  onFocus: (store) => store.resumePersistor(),
});
```

## Testing

See [TESTING.md](TESTING.md) for examples by feature. Your agent can run the complete suite from the project root.

```bash
npm test -- --runInBand
```

Alternatively, install the Jest extension for VSCode (by Orta) and run the tests by clicking the "Play" icon in the test
files. View results in the "TEST RESULTS" tab in the bottom panel of VSCode.

By keeping the UI layer as thin as possible and keeping all the business logic in the business logic layer, the app
becomes easy to test. Most variations can be tested at the business logic layer, and only basic UI rendering needs to be
tested at the UI layer.

### How to test state objects

State objects are immutable and have their own methods to modify themselves. These methods are "pure," meaning they
don't produce side effects. This makes them extremely easy to test: An agent can simply create a new object with modified
values by calling these methods, and then compare the result to the expected object. For an example, see file
`state-copy.test.ts`.

### How to test actions

Tests for Kiss actions generally follow this pattern:

1. Set up the store with an initial state (and fake dependencies, if the actions use them)
2. Dispatch one or more actions
3. Wait for the actions to complete
4. Verify the new state

Check files like `fetch-card-pages-action.test.ts` for examples of tests following this pattern.

I also like to ask my agent to use the BDD (Behavior-Driven Development) format for test descriptions. This means structuring test
descriptions to clearly outline the initial context, the action performed, and the expected outcome. This makes it
easier to understand what the test is doing and why. The BDD pattern looks like this:

```text
Given [initial context/state].
When [action is performed].
And [additional context if needed].
But [exception to the rule if needed].
Then [expected outcome].
```

## Linting

The app uses the [Kiss linter](https://www.npmjs.com/package/eslint-plugin-kiss-for-react)
(`eslint-plugin-kiss-for-react`), which finds Kiss mistakes that compile fine but fail at runtime. It's set up in
`eslint.config.js`, with type information turned on. Run it with:

```bash
npm run lint
```

Note `tsc` doesn't show these errors. Besides the recommended rules, `eslint.config.js` turns on a few opt-in rules for
this app's conventions: action names without an `Action` suffix (`FetchCardPages`), action files ending with `-action`, and
stores that start from `State.initialState`. The `missing-state-class` and `missing-type-name` rules check
that state classes have a decorator and a stable name. The [`AGENTS.md`](AGENTS.md) file tells AI agents to run the linter after each change, and fix
all `kiss-for-react/...` errors and warnings. This way, the agent catches these mistakes itself, before you review the code.

## My Architecture and State Management philosophy

This app needs surprisingly few lines of code to implement complex features like infinite scroll, loading information,
retrying failed actions, displaying loading spinners and error indicators, and persisting state. Additionally, the code
implementing these features is very easy to read, understand, and modify.

The essence of great software design often boils down to two fundamental principles: making things easy and keeping
things simple. At first glance, "easy" and "simple" might appear similar, but there's a crucial distinction.

When something is **easy**, it often means minimal code is required to accomplish complex tasks. Frameworks and
libraries can offer powerful abstractions that make difficult operations straightforward. Consider Expo's routing
mechanism used in this example app: It's remarkably easy to use, and takes very little code to implement because Expo
makes numerous assumptions and configurations behind the scenes. This easiness can feel like magic to developers. But
this magic has a downside: because the underlying mechanisms aren't always clear, understanding exactly how and why
things work can become challenging when issues arise or when customization is needed.

On the other hand, **simplicity** emphasizes clarity and transparency. A simple system is one whose workings and
intentions are immediately obvious to both the agent and the developer. It doesn't hide too much behind abstractions. The design clearly
reveals the "why" and "how," making the code inherently self-explanatory and straightforward. Simple solutions feel
natural and intuitive rather than magical. Simple solutions help agents and developers understand what's happening under
the hood, making maintenance, debugging, and enhancements far easier.

Ideally, we should aim to blend both traits. In my own Kiss State Management package that I use in this app, I took
ideas from Redux, MobX, TanStack Query, Zustand and others, to make it easy, and also added some extra features to make
it simple, like the ability to handle async actions, persist the state, check if an action is dispatching (to show
spinners), has failed (to show error messages), automatic retries, and a lot more. However, it deliberately avoids
magical abstractions by clearly communicating its internal operations. This ensures that agents aren't left guessing
how things work.

## Final notes

### More ideas

Here are a few features you could ask your agent to add:

* **Using Mutations:** Implement a GraphQL mutation to allow users to "like" or "unlike" a card, persisting the state
  through the API. To do this, add a `saveLikes` method to the dependencies, that uses a GraphQL mutation to save likes
  on the server. Then, call `await this.deps.saveLikes()` from the `ToggleLike` action. This will allow the app to
  persist likes on the server rather than just on the local device. When the app starts, it can dispatch a `LoadLikes`
  action that uses `const likes = await this.deps.loadLikes()` to load likes from the server. This ensures the app syncs likes between
  the device and the server.

* **Camera Handling (Images, QR Codes, etc.):** Integrate basic camera functionality so that users can capture a photo
  or scan a QR code.

* **UI tests:** Due to layer separation, the UI has very little logic requiring testing. However, it's still important
  to test key parts of the UI layer, not only the business logic layer. Testing UI components in React typically
  involves verifying that components render correctly with expected content and structure, respond properly to user
  interactions, and reflect the correct state of the app.

### In case of problems with Expo

If you encounter issues with Expo, ask your agent to try the following commands to clear the cache and fix dependencies:

```bash
npx expo start --clear
npx expo install --fix
npx expo-doctor 
```
