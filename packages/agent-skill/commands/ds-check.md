---
name: ds-check
description: Finds hardcoded style values in files and proposes fixes that use design tokens. Use for requests like "replace these with tokens", "check for hardcoded styles", or "does this file follow our DS rules".
args: "[file path ...]"
uses: ["mcp:lint_snippet", "mcp:resolve_token"]
---

New UI code follows the DS rules in AGENTS.md (design tokens and DS components). Use this command to find the tokens and components those rules call for.

Pick the files to check. File paths given as arguments: {{args}}
- If the arguments above are empty, use the files with style code (.tsx .jsx .ts .js .css .scss) from `git diff --name-only HEAD` and `git ls-files --others --exclude-standard`.
- If there are no files to check, say so and stop.

For each file:
1. Pass its content to the MCP tool `lint_snippet {code, filename}`.
2. Show `violations` by line, property and raw value. Also report the hardcoded, token and dynamic counts from `summary`.
3. For each violation with a `suggestion` (suggested token), propose a fix. If there is none, find a close token with `resolve_token {raw, property}`.
4. Show the fixes and apply them to the file only after the person confirms.

If the MCP tools are missing (server not registered), say the tools are unavailable and suggest running "`npx dsmith install --mcp`, then restarting the AI tool". Do not guess tokens.

Rules:
- Show suggestions with `confidence` `low` as candidates only; do not apply them automatically.
- Report `distance` and counts only as the tools return them. Do not compute them yourself.
- Use only token names the tools returned.
- If `truncated` is true, pass `nextCursor` as `cursor` to get the rest. Report only `total` as the count. If `omitted` is present, say that some items were cut off.
