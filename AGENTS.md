## Kiss

Check the installed version and [Kiss docs](https://kissforreact.org/kiss-state-management-docs.md).
Read a similar action and its tests first. Prefer built-in Kiss features over custom flags,
timers and retry loops. For overlapping requests, specify which result should win and test it.

## Project structure

Keep control flow explicit. Separate validation, async calls and state updates.
Prefer named domain methods and early returns over nested ternaries.

Organize application code by feature. Use `src/features/cards/` for the list, pagination,
details, selection and likes. Use `src/features/theme/` for the user's theme preference.

- Put immutable models and actions directly in the feature root. Use one `*-action.ts`
  file per action. Extend `Action` from `src/core/action.ts` unless Kiss provides a
  specialized base class. Name actions after what they do, such as `FetchCardPages`.
- Put screens, components and presentation hooks in the feature's `ui/` directory.
  Keep shared controls in `src/core/ui/`. A component that knows about a specific
  feature's actions belongs to that feature, as in `cards/ui/ParallaxScrollView.tsx`.
- Keep Expo Router routes, redirects and layouts in `app/`. Re-export screens from
  their UI modules so the route paths stay independent of the feature structure.
- Compose the immutable `State` in `src/core/app-state.ts`. Keep domain rules in feature
  models and give state classes stable names with `@stateClass`. In `State.copy()`,
  `null` preserves the current value.
- Configure the store in `src/core/create-app-store.ts`. Keep injected services in
  `src/core/dependencies/`. Components select state and dispatch actions. Actions
  access services through `this.deps`.
- Classify service failures as `DependencyError` in the dependency. Use `shouldRetry()`
  and `wrapError()` in actions. Preserve the cause and let unexpected errors propagate.

## Testing

Keep Jest suites in `__tests__/`. Follow [TESTING.md](TESTING.md) for examples of
isolated stores, simulated dependencies and navigation tests. Run `npm run typecheck`
and `npm test -- --runInBand` after changing application code.

## Linting

Run `npx eslint <file> ...` for changed files or `npx eslint .` for the project.
Fix every `kiss-for-react/...` error and warning from `eslint-plugin-kiss-for-react`.
TypeScript alone misses these checks.
