# @dsmith-dev/agent-skill

dsmith slash-command sources and per-AI-tool renderers (Claude Code, Codex, Cursor, Gemini CLI, AGENTS.md).

## Surfaces the renderers write

`renderers[tool].render(commands, ctx)` writes two surfaces, chosen with `ctx.include` (both when omitted).

| Surface | `include` | Files written |
| --- | --- | --- |
| Slash commands and skills | `skills` | claude-code `.claude/skills/`, codex `.agents/skills/`, cursor `.cursor/commands/`, gemini `.gemini/commands/` |
| MCP server registration | `mcp` | claude-code `.mcp.json`, codex `.codex/config.toml`, cursor `.cursor/mcp.json`, gemini `.gemini/settings.json` |

With both off, no renderer emits files or notes. The `agents-md` renderer writes its command-table block only when one of the two is on, and drops the MCP server line and the `resolve_token` rule when `mcp` is off.

`dsmith install` turns both surfaces off by default and only ensures the AGENTS.md DS section (`dsmith ai`). `--skills` and `--mcp` (or `--mcp-command`) turn each surface on. Why: in a same-day benchmark, mean token usage was highest with the AGENTS.md DS section alone and dropped as the MCP server and slash commands were added. See [benchmarks/results/2026-11-08-legacy-demo-sameday.md](https://github.com/project-hh-org/dsmith/blob/main/benchmarks/results/2026-11-08-legacy-demo-sameday.md).

## Command body rules

`commands/*.md` never tell the agent to use Tailwind default-scale classes or hardcoded values. `/ds`, `/ds-check` and `/ds-migrate`, which suggest or change UI code, open their body with a line saying that new UI code follows the DS rules (design tokens, DS components) in AGENTS.md and that the command is for finding tokens and components that fit those rules (a test checks this). The wording works for any styling approach (CSS variables or a Tailwind preset).

Docs: https://github.com/project-hh-org/dsmith#readme
