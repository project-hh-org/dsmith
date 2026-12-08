---
name: ds-decide
description: Compares duplicate components and local redefinitions on decision cards to pick the standard one, and records the person's choice. Use for requests like "clean up duplicate components", "which Button should we use", or "record a decision".
uses: ["cli:decide --list", "mcp:list_decisions", "mcp:explain_decision"]
---

Decide the open items one by one together with the person. If this repo has no audit results, suggest `/ds-audit` first.

1. Get the open items with the MCP tool `list_decisions {status:"pending"}`.
2. For each item, get its decision card with `explain_decision {item}` and show it as a table: uses per option, impact (`impact`), token match rate (`ruleCheck`), history (`history`, omit if empty), recommendation (`recommendation` and `confidence`). If `recommendation.note` is present, show it as is next to the recommendation (e.g. a note that the names match but the props differ and need checking).
3. The person picks an option. Treat the recommendation as input only; do not pick for them.
4. After they pick, record it with `npx dsmith decide --item "<item>" --choose "<id>"`.
   If the card's `differences` show prop differences, ask the person how they map and pass `--map <from>:<to>` too (`prop=value:prop=value` when values change as well). `--map` can be repeated, and recording again replaces the whole mapping (omit it to keep the existing one). If the mapping is unknown, leave it empty; migrate will hold back those uses.
5. Move to the next item. When there are none left, say that you are done.

If the MCP tools are missing (server not registered), use these instead:
- List: `npx dsmith decide --list --status pending --json`
- Card: `npx dsmith decide --explain "<item>" --json`
- If that also fails, suggest running `npx dsmith install --mcp` and restarting the AI tool.

How to read the card fields:
- `impact.byOption[x]` is the number of call sites (`callSites`) and files (`files`) of the other options that must change if x is picked. It is not the usage of x.
- Usage is the option's `usageCount`. A small impact means "less to change".
- `ruleCheck.tokenUsageRate[x]` is the share of rated styles in x's definition file that already use tokens.
- `null` means there were no styles to rate. Do not read it as 0%.

Rules:
- Do not state numbers that are not in the JSON.
- If `confidence` is `low`, say first that the evidence is weak.
- Record a decision only after the person picks.
- If `truncated` is true, pass `nextCursor` as `cursor` to get the rest. Report only `total` as the count. If `omitted` is present, say that some items were cut off.
