---
name: ds-ai
description: Builds a component catalog from this repo's design system (local directory, npm package or dsmith init output) and updates the DS section of AGENTS.md so AI tools read it. Use for requests like "DS rules for AI", "component catalog", or "agent rules file".
args: "[--root <dir>] [--from <auto|ds|init>] [--force]"
uses: ["cli:ai --dry-run"]
---

Write the DS down as a catalog (`.dsmith/catalog.json`) and the AGENTS.md DS section. If this repo has no audit results, suggest `/ds-audit` first.

1. Run `npx dsmith ai --dry-run --json {{args}}` and read the stdout JSON. No files are written yet. Pass on any hints and warnings from stderr as they are.
2. Explain in this order:
   - DS location `sources`: `origin` (ds-local, ds-npm, init) and `dir` or `packageName`
   - Component count `components`, and how many had props read: `propsExtracted` (`ok`/`total`, `rate` as a percentage)
   - Deprecated `deprecated`, token count `tokens`
   - Pass on `warnings` and `notes` as they are, without rewording
3. If the error says no DS was found, suggest drafting one with `/ds-init` first, or `--from init`, and stop.
4. When the person confirms, run `npx dsmith ai --json` with the same arguments as step 1, without `--dry-run`.
5. Explain the AGENTS.md DS section result in `outcomes`. `skipped-modified` means a person edited the section. Ask whether to overwrite it with `--force`; do not add it without an answer.
6. The MCP server is optional. Suggest `npx dsmith install --mcp` only if the person wants it. Once registered, AI tools can read the catalog with `get_component`.

Rules:
- Do not state numbers that are not in the JSON. Do no arithmetic other than converting to percentages.
- Do not edit CLAUDE.md. Only tell the person about the line they need, exactly as `notes` says.
- If `warnings` says an npm DS can only be read once `node_modules` is installed, pass that on as is.
