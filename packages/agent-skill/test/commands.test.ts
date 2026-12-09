import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { COMMANDS_DIR, loadCommands } from "../src/commands.js";

const EXPECTED = ["ds", "ds-ai", "ds-audit", "ds-check", "ds-decide", "ds-detect", "ds-guard", "ds-init", "ds-migrate"];

const tmpDirs: string[] = [];
afterEach(() => {
  for (const dir of tmpDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

function tmpCommands(files: Record<string, string>): URL {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dsmith-cmds-"));
  tmpDirs.push(dir);
  for (const [name, text] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), text);
  return pathToFileURL(`${dir}/`);
}

const valid = (name: string, extra = "", body = "본문 한 줄"): string =>
  `---\nname: ${name}\ndescription: 설명 한 줄.\nuses: []\n${extra}---\n\n${body}\n`;

describe("loadCommands — 실제 명령 소스", () => {
  it("9개를 파일명 오름차순으로 읽는다", async () => {
    const commands = await loadCommands();
    expect(commands.map((c) => c.name)).toEqual(EXPECTED);
  });

  it("UI 코드를 제안·변경하는 명령(ds, ds-check, ds-migrate)은 본문 맨 위에 DS 규칙 한 줄을 둔다", async () => {
    const byName = new Map((await loadCommands()).map((c) => [c.name, c]));
    for (const name of ["ds", "ds-check", "ds-migrate"]) {
      const first = (byName.get(name)?.body ?? "").split("\n")[0] ?? "";
      expect(first, name).toBe("New UI code follows the DS rules in AGENTS.md (design tokens and DS components). Use this command to find the tokens and components those rules call for.");
      // 모든 레포에서 참인 문구 — 특정 스타일링 방식을 전제하지 않는다
      expect(first, name).not.toMatch(/var\(--|ds-|Tailwind/);
    }
  });

  it("어떤 명령도 Tailwind 기본 스케일 클래스나 하드코딩 값을 쓰라고 하지 않는다", async () => {
    for (const c of await loadCommands()) {
      // 규칙 줄(쓰지 말라는 문장)과 코드 예시를 뺀 본문에 기본 스케일 클래스 모양이 없어야 한다
      const text = c.body.split("\n").filter((l) => !/\bdo not\b/i.test(l)).join("\n");
      expect(text, c.name).not.toMatch(/\b(?:p|m|px|py|mx|my|gap|text|bg|border)-(?:\d|(?:red|blue|gray|green|slate)-\d)/);
      expect(text, c.name).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    }
  });

  it("MCP·스킬은 선택 설치라, 명령 본문이 MCP 등록을 위해 기본 install을 권하지 않는다", async () => {
    for (const c of await loadCommands()) {
      expect(c.body, c.name).not.toMatch(/`npx dsmith install`/);
    }
  });

  it("COMMANDS_DIR은 패키지 루트의 commands/를 가리킨다", () => {
    expect(COMMANDS_DIR.pathname.endsWith("/packages/agent-skill/commands/")).toBe(true);
  });

  it("각 본문은 40줄 이하이고 {{args}}는 최대 1회", async () => {
    for (const c of await loadCommands()) {
      expect(c.body.split("\n").length, c.name).toBeLessThanOrEqual(40);
      expect(c.body.split("{{args}}").length - 1, c.name).toBeLessThanOrEqual(1);
      expect(c.description.length, c.name).toBeGreaterThan(0);
      expect(c.description.length, c.name).toBeLessThanOrEqual(1024);
    }
  });

  it("백틱 뒤에 공백을 두고 조사를 붙이지 않는다(`/ds-ai` 은 같은 오타)", async () => {
    for (const c of await loadCommands()) expect(c.body, c.name).not.toMatch(/`\s[은는이가을를]\s/);
  });

  it("어떤 명령도 '아직 제공되지 않음'을 말하지 않고 버전 번호를 약속하지 않는다", async () => {
    for (const c of await loadCommands()) {
      expect(c.body, c.name).not.toContain("아직 제공되지 않음");
      expect(c.body, c.name).not.toMatch(/not (?:available|provided) yet/i);
      expect(c.body, c.name).not.toMatch(/\d+\.\d+\.\d+/);
    }
  });

  it("ds-migrate는 계획(--json)을 먼저 보이고 확인 뒤 --apply --branch로 적용한다", async () => {
    const c = (await loadCommands()).find((x) => x.name === "ds-migrate");
    expect(c?.uses).toEqual(["cli:migrate"]);
    expect(c?.args).toBe("[--files <glob> | --category <c>]");
    expect(c?.body).toContain("npx dsmith migrate --json {{args}}");
    expect(c?.body).toContain("run `npx dsmith migrate --apply --branch ds/migrate-<date>` with the same arguments as step 1");
    expect(c?.body).toContain("npx dsmith migrate --revert <id>");
    expect(c?.body).toContain("dsmith does not open the PR; say the person opens it");
    expect(c?.body).toContain("/ds-init");
    expect(c?.body).toContain("/ds-decide");
    expect(c?.body).toContain("`--close`");
    expect(c?.body).toContain("`plan.stale.changed > 0 || plan.stale.added > 0`");
    expect(c?.body).not.toContain("If `plan.stale` is present");
    // M5: JSON 값이 아닌 숫자(파일 수)는 말하지 않는다. 이름은 JSON 필드와 정확히 같아야 한다
    expect(c?.body).toContain("`plan.files.length`");
    expect(c?.body).not.toContain("file count `files`");
    // I1: 토큰 스타일시트 안내
    expect(c?.body).toContain("`plan.tokens.loaded.css`");
    expect(c?.body).toContain("--with-tokens");
    // M5: 보류 사유를 전부 풀어 쓴다
    for (const reason of ["decision-pending", "mapping-missing", "target-props-unknown", "mapping-conflict", "non-jsx-use", "spread-props", "export-unknown", "overlap", "rolled-back"]) {
      expect(c?.body, reason).toContain(`\`${reason}\``);
    }
    expect(c?.body).toContain("Do not state numbers that are not in the JSON");
    expect(c?.body.match(/\{\{args\}\}/g)).toHaveLength(1);
  });

  it("ds-guard는 dry-run 미리보기를 먼저 부르고 확인 뒤 같은 인자로 실행한다", async () => {
    const c = (await loadCommands()).find((x) => x.name === "ds-guard");
    expect(c?.uses).toEqual(["cli:guard init --dry-run"]); // 폴백도 미리보기(쓰지 않음)여야 한다 (I4)
    expect(c?.args).toBe("[--ci github]");
    expect(c?.body).toContain("npx dsmith guard init --dry-run --json {{args}}");
    expect(c?.body).toContain("npx dsmith guard init --json");
    for (const status of ["legacy", "unsupported-shape", "needs-ts-parser"]) expect(c?.body, status).toContain(`\`${status}\``);
    expect(c?.body).toContain(".dsmith/guard.json");
    expect(c?.body).toContain("@dsmith-dev/eslint-plugin");
    expect(c?.body).toContain("guard --ci");
    expect(c?.body).toContain("Do not state numbers that are not in the JSON");
  });

  it("ds-decide는 props 차이가 있으면 --map을 묻고 모르면 비워 둔다", async () => {
    const body = (await loadCommands()).find((x) => x.name === "ds-decide")?.body ?? "";
    expect(body).toContain("If the card's `differences` show prop differences, ask the person how they map and pass `--map <from>:<to>` too");
    expect(body).toContain("`prop=value:prop=value`");
    expect(body).toContain("If the mapping is unknown, leave it empty; migrate will hold back those uses");
  });

  it("ds-decide는 recommendation.note가 있으면 그대로 보여 주라고 안내한다", async () => {
    const body = (await loadCommands()).find((x) => x.name === "ds-decide")?.body ?? "";
    expect(body).toContain("If `recommendation.note` is present, show it as is next to the recommendation");
  });

  it("ds-init·ds-ai는 dry-run 미리보기를 먼저 부르고 같은 인자로 실제 실행을 안내한다", async () => {
    const commands = await loadCommands();
    const init = commands.find((c) => c.name === "ds-init");
    expect(init?.uses).toEqual(["cli:init --dry-run", "mcp:list_decisions"]);
    expect(init?.body).toContain("npx dsmith init --dry-run --json {{args}}");
    expect(init?.body).toContain("npx dsmith init --json");
    expect(init?.body).toContain("skipped-exists");
    expect(init?.body).toContain("`coverage.byConfidence`");
    expect(init?.body).not.toContain("estimate of what migrate can change");
    const ai = commands.find((c) => c.name === "ds-ai");
    expect(ai?.uses).toEqual(["cli:ai --dry-run"]);
    expect(ai?.body).toContain("npx dsmith ai --dry-run --json {{args}}");
    expect(ai?.body).toContain("npx dsmith ai --json");
    expect(ai?.body).toContain("npx dsmith install");
  });

  it("ds-audit은 기준 형식(args·uses·cli:audit)을 따른다", async () => {
    const audit = (await loadCommands()).find((c) => c.name === "ds-audit");
    expect(audit?.args).toBe("[--root <dir>] [--exclude <glob>]");
    expect(audit?.uses).toEqual(["cli:audit"]);
    expect(audit?.body).toContain("npx dsmith audit --json {{args}}");
  });

  it("uses가 스펙대로 선언돼 있다", async () => {
    const byName = Object.fromEntries((await loadCommands()).map((c) => [c.name, c.uses]));
    expect(byName["ds"]).toEqual(["cli:detect"]);
    expect(byName["ds-detect"]).toEqual(["cli:detect"]);
    expect(byName["ds-decide"]).toEqual(["cli:decide --list", "mcp:list_decisions", "mcp:explain_decision"]);
    expect(byName["ds-check"]).toEqual(["mcp:lint_snippet", "mcp:resolve_token"]);
    expect(byName["ds-migrate"]).toEqual(["cli:migrate"]);
    expect(byName["ds-guard"]).toEqual(["cli:guard init --dry-run"]);
  });

  it("/ds는 detect.state 순서(0·1·2)와 사람 확인을 본문에 담는다", async () => {
    const ds = (await loadCommands()).find((c) => c.name === "ds");
    expect(ds?.body).toContain("state");
    expect(ds?.body).toMatch(/audit.*decide.*init.*ai/s);
    expect(ds?.body).not.toContain("아직 제공되지 않음");
    expect(ds?.body).toContain("apply only after the person confirms");
    expect(ds?.body).not.toContain("`/ds-init`, `/ds-ai` and `/ds-migrate` steps");
    expect(ds?.body).toContain("ask the person to type that command (e.g. `/ds-audit`) themselves, and stop");
  });

  it("/ds는 상태 1·2에서도 ai를 거치게 안내하고 40줄 이하다", async () => {
    const ds = (await loadCommands()).find((c) => c.name === "ds");
    const body = ds?.body ?? "";
    expect(body).toContain("- 0 (no DS): `/ds-audit` → `/ds-decide` → `/ds-init` → `/ds-ai` → `/ds-migrate` → `/ds-guard`");
    expect(body).toContain("- 1 (a DS exists but adoption is weak): `/ds-audit` → `/ds-decide` → `/ds-ai` → `/ds-migrate` → `/ds-guard`");
    expect(body).toContain("- 2 (DS in use): `/ds-ai` → `/ds-check` → `/ds-guard`");
    expect(body.split("\n").length).toBeLessThanOrEqual(40);
  });

  it("/ds-init은 {{args}}를 한 번만 쓰고 4단계에서 --all 선택을 붙이게 한다", async () => {
    const init = (await loadCommands()).find((c) => c.name === "ds-init");
    expect(init?.body.match(/\{\{args\}\}/g)).toHaveLength(1);
    expect(init?.body).toContain("plus `--all` if they chose it in step 3");
  });

  it("/ds-audit은 중복이 없고 상태 0이면 /ds-init을 제안한다", async () => {
    const audit = (await loadCommands()).find((c) => c.name === "ds-audit");
    expect(audit?.body).toContain("otherwise `/ds-init` if `detect.state` is 0");
  });
});

describe("loadCommands — 검증", () => {
  it("name과 파일명이 다르면 파일명을 담은 Error", async () => {
    const dir = tmpCommands({ "ds-a.md": valid("ds-b") });
    await expect(loadCommands(dir)).rejects.toThrow(/ds-a\.md.*name/s);
  });

  it("name이 규칙(소문자·숫자·하이픈)을 어기면 Error", async () => {
    const dir = tmpCommands({ "Ds_A.md": valid("Ds_A") });
    await expect(loadCommands(dir)).rejects.toThrow(/Ds_A\.md/);
  });

  it("uses 항목이 형식을 어기면 Error (cli:Audit)", async () => {
    const dir = tmpCommands({
      "ds-a.md": "---\nname: ds-a\ndescription: 설명.\nuses: [\"cli:Audit\"]\n---\n\n본문\n",
    });
    await expect(loadCommands(dir)).rejects.toThrow(/ds-a\.md.*uses/s);
  });

  it("cli uses는 하위 명령 한 단계까지만 허용한다 (cli:guard init 가능, mcp:a b·cli:a b c 불가)", async () => {
    const withUses = (u: string): URL => tmpCommands({ "ds-a.md": `---\nname: ds-a\ndescription: 설명.\nuses: ["${u}"]\n---\n\n본문\n` });
    expect((await loadCommands(withUses("cli:guard init --dry-run")))[0]?.uses).toEqual(["cli:guard init --dry-run"]);
    await expect(loadCommands(withUses("mcp:lint snippet"))).rejects.toThrow(/ds-a\.md.*uses/s);
    await expect(loadCommands(withUses("cli:a b c"))).rejects.toThrow(/ds-a\.md.*uses/s);
  });

  it("uses가 없으면 Error", async () => {
    const dir = tmpCommands({ "ds-a.md": "---\nname: ds-a\ndescription: 설명.\n---\n\n본문\n" });
    await expect(loadCommands(dir)).rejects.toThrow(/ds-a\.md.*uses/s);
  });

  it("description이 비었거나 1024자를 넘으면 Error", async () => {
    const empty = tmpCommands({ "ds-a.md": "---\nname: ds-a\ndescription: \"\"\nuses: []\n---\n\n본문\n" });
    await expect(loadCommands(empty)).rejects.toThrow(/ds-a\.md.*description/s);
    const long = tmpCommands({
      "ds-a.md": `---\nname: ds-a\ndescription: ${"가".repeat(1025)}\nuses: []\n---\n\n본문\n`,
    });
    await expect(loadCommands(long)).rejects.toThrow(/ds-a\.md.*description/s);
  });

  it("본문이 40줄을 넘으면 Error", async () => {
    const body = Array.from({ length: 41 }, (_, i) => `줄 ${i}`).join("\n");
    const dir = tmpCommands({ "ds-a.md": valid("ds-a", "", body) });
    await expect(loadCommands(dir)).rejects.toThrow(/ds-a\.md.*40/s);
  });

  it("{{args}}가 두 번이면 Error", async () => {
    const dir = tmpCommands({ "ds-a.md": valid("ds-a", "", "{{args}} 그리고 {{args}}") });
    await expect(loadCommands(dir)).rejects.toThrow(/ds-a\.md.*args/s);
  });

  it("알 수 없는 frontmatter 키는 Error", async () => {
    const dir = tmpCommands({ "ds-a.md": valid("ds-a", "argument-hint: x\n") });
    await expect(loadCommands(dir)).rejects.toThrow(/ds-a\.md.*argument-hint/s);
  });

  it("args를 선언했는데 본문에 {{args}}가 없으면 Error", async () => {
    const dir = tmpCommands({ "ds-a.md": valid("ds-a", 'args: "[x]"\n') });
    await expect(loadCommands(dir)).rejects.toThrow(/ds-a\.md.*args/s);
  });

  it("본문에 {{args}}가 있는데 args를 선언하지 않았으면 Error", async () => {
    const dir = tmpCommands({ "ds-a.md": valid("ds-a", "", "실행 {{args}}") });
    await expect(loadCommands(dir)).rejects.toThrow(/ds-a\.md.*args/s);
  });

  it("args와 {{args}}가 짝이면 통과", async () => {
    const dir = tmpCommands({ "ds-a.md": valid("ds-a", 'args: "[x]"\n', "실행 {{args}}") });
    expect((await loadCommands(dir))[0]?.args).toBe("[x]");
  });

  it("frontmatter가 없으면 Error", async () => {
    const dir = tmpCommands({ "ds-a.md": "본문만 있음\n" });
    await expect(loadCommands(dir)).rejects.toThrow(/ds-a\.md.*frontmatter/s);
  });

  it(".md가 아닌 파일은 무시한다", async () => {
    const dir = tmpCommands({ "ds-a.md": valid("ds-a"), "notes.txt": "무시" });
    expect((await loadCommands(dir)).map((c) => c.name)).toEqual(["ds-a"]);
  });
});

describe("명령 본문 규칙", () => {
  it("MCP 목록·객체 응답을 쓰는 명령(ds-check, ds-decide)은 truncated/nextCursor 규칙을 담는다", async () => {
    const commands = await loadCommands();
    for (const name of ["ds-check", "ds-decide"]) {
      const body = commands.find((c) => c.name === name)?.body ?? "";
      expect(body, name).toContain("If `truncated` is true, pass `nextCursor` as `cursor` to get the rest");
      expect(body, name).toContain("`omitted`");
    }
  });

  it("ds-check는 변경·신규 파일을 둘 다 고르고 파일이 없으면 멈춘다", async () => {
    const body = (await loadCommands()).find((c) => c.name === "ds-check")?.body ?? "";
    expect(body).toContain("git diff --name-only HEAD");
    expect(body).toContain("git ls-files --others --exclude-standard");
    expect(body).toContain("If there are no files to check, say so and stop");
  });

  it("ds-decide는 항목·옵션 id를 따옴표로 감싸고 대체 목록은 --status pending을 쓴다", async () => {
    const body = (await loadCommands()).find((c) => c.name === "ds-decide")?.body ?? "";
    expect(body).toContain('--item "<item>" --choose "<id>"');
    expect(body).toContain("decide --list --status pending --json");
  });

  it("args를 선언한 명령만 {{args}}를 갖는다", async () => {
    for (const c of await loadCommands()) {
      expect(c.body.includes("{{args}}"), c.name).toBe(c.args !== undefined);
    }
  });
});
