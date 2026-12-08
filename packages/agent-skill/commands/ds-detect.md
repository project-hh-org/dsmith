---
name: ds-detect
description: Explains what dsmith detected in this repo (styling approach, design system, framework and starting state). Use for requests like "detect our design system", "what styling do we use", or "the detect result looks wrong".
args: "[--root <dir>] [--exclude <glob>]"
uses: ["cli:detect"]
---

Run `npx dsmith detect --json {{args}}` and read the stdout JSON. Pass on any hints and warnings from stderr as they are.

Explain these five items in one line each:
1. Styling `styling.methods`: method names and shares
2. Design system `ds`: `kind` (npm / local / none) and the package name or directory
3. Framework `framework`
4. Starting state `state`: 0 no DS, 1 weak adoption, 2 in use. If `provisional` is true, say that the value is an estimate from a file scan.
5. Active extractors `activeExtractors`

If the result is wrong, say it can be corrected with `overrides` in `.dsmith/detect.json`, and show an example:

```json
{ "overrides": { "state": 1, "activeExtractors": ["tailwind", "css"], "exclude": ["legacy/**"] } }
```

Ask the person before you edit the file. After editing, run `npx dsmith detect --json` again to check that the change took effect.

Do not state numbers that are not in the JSON.
