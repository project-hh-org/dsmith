# @dsmith-dev/mcp-server

dsmith MCP server: design-system tools for AI agents. It reads the repository it runs in and answers which design token or component to use, so an agent writes `var(--color-primary)` instead of `#3b82f6`.

All six tools are **read-only**. They read files in the current repository (and, for `explain_decision`, its local git history), never write or delete source files, make no network calls, and return the same result for the same arguments. On the first call the server builds a cache in `.dsmith/` if one is missing; source files are not touched.

## Run it

This package is the server library. The runnable server ships in the [`dsmith`](https://www.npmjs.com/package/dsmith) CLI:

```sh
npx -y dsmith mcp
```

MCP client configuration (`.mcp.json`, Claude Desktop, Cursor and others):

```json
{
  "mcpServers": {
    "dsmith": {
      "command": "npx",
      "args": ["-y", "dsmith", "mcp"]
    }
  }
}
```

Or let dsmith write the configuration for the AI tools it finds in your repository:

```sh
npx dsmith install --mcp
```

Transport: stdio. Requires Node.js 20 or later. No API keys or environment variables.

## Tools

| Tool | What it does | readOnly | destructive | idempotent | openWorld |
| --- | --- | --- | --- | --- | --- |
| `resolve_token` | Nearest design token for a hardcoded value, with distance and confidence | true | false | true | false |
| `lint_snippet` | Finds hardcoded colors and spacing in a code snippet and suggests tokens | true | false | true | false |
| `search_component` | Searches the repo's components by what you want to do (for example "date picker") | true | false | true | false |
| `get_component` | Props with allowed values, variants, usage count and definition file of a component | true | false | true | false |
| `explain_decision` | Options, differences, impact and a recommendation for a duplicate component or token cluster | true | false | true | false |
| `list_decisions` | Duplicate components and token clusters that still need a decision, and decided ones | true | false | true | false |

Resources: `tokens://list` (token names) and `components://list` (components, most used first).

Every response is capped at about 1,500 estimated tokens. Lists continue with `nextCursor`. Pass `--budget <tokens>` after `mcp` to change the cap.

## Security

- No write tools. Decisions are recorded only by a person, with `dsmith decide`.
- No network access and no credentials. Inputs are length-limited.
- No telemetry or data collection. See the [privacy policy](https://s3.ap-northeast-2.amazonaws.com/dsmith.project-hh.com/privacy.html).
- Report vulnerabilities as described in [SECURITY.md](https://github.com/project-hh-org/dsmith/blob/main/SECURITY.md).

## Library use

```ts
import { startStdioServer, TOOL_NAMES } from "@dsmith-dev/mcp-server";
```

`startStdioServer(deps)` takes the repository root, the version, the extractors used by `lint_snippet` and an `ensureIndex` callback. See `packages/cli/src/commands/mcp.ts` for the reference wiring.

## License

MIT. Docs: https://github.com/project-hh-org/dsmith#readme
