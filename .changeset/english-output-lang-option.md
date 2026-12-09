---
"dsmith": minor
"@dsmith-dev/core": minor
"@dsmith-dev/extractor-api": minor
"@dsmith-dev/mcp-server": minor
"@dsmith-dev/agent-skill": minor
---

CLI and MCP messages are now in English by default, and you can switch to Korean.

- Choose the output language with `--lang en|ko` (anywhere on the command line), the `DSMITH_LANG` environment variable, or `"lang"` in `.dsmith/config.json`. Without any of these, dsmith follows the system locale (`ko*` means Korean) and otherwise uses English.
- Terminal output, reports, the guard PR comment and MCP tool text follow the chosen language. The ESLint plugin and the MCP server read `DSMITH_LANG`.
- Files dsmith writes into the repo (token files, scaffolds, the AGENTS.md sections, slash commands and skills, the guard workflow, migrate commit messages) are now always in English, so a team gets the same files whatever language each person uses.
- Files written by earlier versions with Korean headers are still recognized as dsmith's own, so `init`, `install` and `migrate --rename-prefix` keep updating them as before. Untouched generated files get the English text on the next run.
- `/ds-audit` reads the report path from the `Report:` line (`리포트:` in Korean).
