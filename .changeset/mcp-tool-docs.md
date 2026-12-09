---
"@dsmith-dev/mcp-server": patch
---

MCP tool definitions are clearer for agents and MCP directories.

- `get_component` has a shorter description that says when to use it, and its `name` and `module` inputs are described.
- Every tool input now has a description.
- Tool descriptions and the server instructions are always in English, whatever output language is set, so directories list the same text everywhere. Tool results still follow `--lang`.
