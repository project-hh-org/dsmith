# @dsmith-dev/detect

Repository detection for dsmith: styling approach, design system, framework, Storybook and lint.

## React Native

- Framework: with a `react-native` or `expo` dependency, `framework.name` is `react-native`.
- Styling approach `react-native-stylesheet`: the `react-native` dependency or `StyleSheet.create(` in source. When the framework is React Native, `inline-style` is removed from the approaches and from `activeExtractors` (the RN Extractor also reads `style={{ … }}`, so the same value isn't counted twice), and the evidence records `supersedes: inline-style`. `overrides.activeExtractors` can undo this. It is not removed on web frameworks (Next + react-native-web).
- Single-file local DS: if `.tsx`, `.ts`, `.jsx` or `.js` files exist in `components/ui`, `src/components/ui` or `src/ui`, `ds` is `{ kind: "local", dir, entry }` (`dir` is the module key without the extension).

## JS theme modules

When a module shaped like `export const colors = { … } as const` is in use, it is reported as `ds.jsThemes: { file, module, exports, importers }[]` and the file is added to `ds.tokenFiles` (web and React Native alike). A candidate counts as a theme only if core `readJsThemeTokens` reads 2 or more tokens from it and at least one other source file imports that module. The `tokens.ts` written by init (next to `tokens.json`) is not a candidate.

Docs: https://github.com/project-hh-org/dsmith#readme
