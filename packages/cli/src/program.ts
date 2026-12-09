import path from "node:path";
import { Command } from "commander";
import { AI_TOOLS, type AiTool } from "@dsmith-dev/agent-skill";
import { AI_FROM, formatAiSummary, runAiCommand } from "./commands/ai.js";
import { runAudit } from "./commands/audit.js";
import {
  explainJson,
  formatDecideExplain,
  formatDecideList,
  parseMapFlags,
  runDecideChoose,
  runDecideExplain,
  runDecideList,
} from "./commands/decide.js";
import { detectHints, formatDetectSummary, runDetect } from "./commands/detect.js";
import { runGuardCiCommand, runGuardInitCommand } from "./commands/guard.js";
import { runInitCommand } from "./commands/init.js";
import { formatInstallSummary, runInstall } from "./commands/install.js";
import { runMcp } from "./commands/mcp.js";
import { runMigrateCommand } from "./commands/migrate.js";
import { auditWarnings } from "./report/audit-report.js";
import { cliVersion } from "./version.js";
import { t } from "@dsmith-dev/core";

interface CommonOptions {
  root: string;
  json?: boolean;
  exclude?: string[];
}

function common(cmd: Command): Command {
  return cmd
    .option("--root <dir>", t("Target repo path", "대상 레포 경로"), process.cwd())
    .option("--json", t("Print only JSON results to stdout", "결과를 JSON으로만 stdout에 출력"))
    .option(
      "--exclude <glob...>",
      t("Glob to exclude on top of the defaults (node_modules, dist, *.min.css, vendor, …). Can be repeated", "기본 제외(node_modules·dist·*.min.css·vendor 등)에 더할 glob. 여러 번 줄 수 있다"),
    );
}

interface DecideOptions {
  root: string;
  json?: boolean;
  list?: boolean;
  status?: string;
  limit?: string;
  explain?: string;
  kind?: string;
  item?: string;
  choose?: string;
  note?: string;
  map?: string[];
  git: boolean;
}

const DECIDE_KINDS = ["duplicate", "local-definition", "token-cluster"] as const;
type DecideKind = (typeof DECIDE_KINDS)[number];

interface AiCliOptions {
  root: string;
  json?: boolean;
  from: string;
  dryRun?: boolean;
  force?: boolean;
}

interface McpOptions {
  root?: string;
  budget?: string;
  git: boolean;
}

interface InstallCliOptions {
  root: string;
  json?: boolean;
  tool?: string[];
  all?: boolean;
  global?: boolean;
  dryRun?: boolean;
  force?: boolean;
  mcpCommand?: string;
  mcp?: boolean;
  skills?: boolean;
}

interface InitCliOptions {
  root: string;
  json?: boolean;
  out?: string;
  all?: boolean;
  top?: string;
  dryRun?: boolean;
  force?: boolean;
}

interface GuardCliOptions {
  root?: string;
  json?: boolean;
  ci?: boolean;
  base?: string;
  comment?: boolean;
}

interface GuardInitCliOptions {
  root?: string;
  ci?: string;
  dryRun?: boolean;
  force?: boolean;
  json?: boolean;
}

interface MigrateCliOptions {
  root: string;
  json?: boolean;
  files?: string[];
  category?: string;
  only?: string;
  close?: boolean;
  maxFiles?: string;
  withTokens?: boolean;
  apply?: boolean;
  branch?: string;
  revert?: string;
  list?: boolean;
  renamePrefix?: boolean;
}

/** `dsmith` 커맨드 트리. 실행(parse)은 bin.ts가 하고, 테스트는 이 트리를 직접 들여다본다. */
export function buildProgram(): Command {
  const program = new Command();
  program
    .name("dsmith")
    .description(t("Design system lifecycle CLI", "디자인시스템 라이프사이클 CLI"))
    .version(cliVersion(), "-V, --version", t("Print the version and exit", "버전을 출력하고 종료"))
    // bin.ts reads --lang before parsing; it is declared here so --help lists it.
    .option(
      "--lang <code>",
      t(
        "Output language: en | ko (default: DSMITH_LANG, then lang in .dsmith/config.json, then the system locale, then en)",
        "출력 언어: en | ko (기본: DSMITH_LANG, 그다음 .dsmith/config.json의 lang, 그다음 시스템 언어, 없으면 en)",
      ),
    )
    .exitOverride()
    .enablePositionalOptions();

  common(program.command("detect").description(t("Detect the repo setup and save it to .dsmith/detect.json", "레포 환경을 감지하고 .dsmith/detect.json에 저장"))).action(
    async (opts: CommonOptions) => {
      const result = await runDetect(opts.root, { exclude: opts.exclude ?? [] });
      for (const hint of detectHints(result)) process.stderr.write(`${hint}\n`);
      process.stdout.write(opts.json ? `${JSON.stringify(result, null, 2)}\n` : `${formatDetectSummary(result)}\n`);
    },
  );

  common(program.command("audit").description(t("Analyze hardcoded styles and component usage and save a report to .dsmith/reports", "하드코딩·컴포넌트 사용을 분석해 .dsmith/reports에 리포트 저장"))).action(
    async (opts: CommonOptions) => {
      const { result, reportPath } = await runAudit(opts.root, { exclude: opts.exclude ?? [] });
      for (const line of [...detectHints(result.detect), ...auditWarnings(result)]) process.stderr.write(`${line}\n`);
      const shownPath = path.relative(process.cwd(), reportPath) || reportPath;
      if (opts.json) {
        // JSON 모양은 그대로 두고, 리포트 경로는 stderr로 알린다(슬래시 명령이 여기서 읽는다).
        process.stderr.write(t(`Report: ${shownPath}\n`, `리포트: ${shownPath}\n`));
        process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
        return;
      }
      const { health } = result;
      process.stdout.write(t(`Health score: ${health.score}\nReport: ${shownPath}\n`, `건강 점수: ${health.score}\n리포트: ${shownPath}\n`));
    },
  );

  program
    .command("decide")
    .description(t("Show decision cards for duplicate and locally redefined components, and record choices in .dsmith/decisions.json", "중복·지역 재정의 컴포넌트의 결정 카드를 보고 선택을 .dsmith/decisions.json에 기록"))
    .option("--root <dir>", t("Target repo path", "대상 레포 경로"), process.cwd())
    .option("--json", t("Print only JSON results to stdout", "결과를 JSON으로만 stdout에 출력"))
    .option("--list", t("List the decision items", "결정할 항목 목록"))
    .option("--status <status>", t("--list filter: pending | decided", "--list 필터: pending | decided"))
    .option("--limit <n>", t("Max items for --list (default: all)", "--list에 보일 최대 항목 수(기본: 전부)"))
    .option("--explain <item>", t("Decision card of an item (options, differences, impact, recommendation)", "항목의 결정 카드(옵션·차이·영향·추천)"))
    .option("--no-git", t("Do not read git history for --explain", "--explain에서 git 이력을 읽지 않는다"))
    .option("--kind <kind>", t("Kind (duplicate | local-definition | token-cluster). Needed when a name has more than one", "종류 지정(duplicate | local-definition | token-cluster). 같은 이름이 둘 이상일 때 필요"))
    .option("--item <name>", t("Item to decide with --choose", "--choose로 결정할 항목"))
    .option("--choose <id>", t("Record this option id as the decision for --item", "--item의 선택지 id를 결정으로 기록"))
    .option("--note <text>", t("Note to store with --choose", "--choose에 남길 메모"))
    .option(
      "--map <from:to>",
      t('Prop mapping for component replacement with --choose (repeatable). A prop name, or prop=value for string values. E.g. --map kind:variant --map "variant=primary:variant=default"', '--choose의 컴포넌트 치환 props 대응(반복 가능). prop 이름 또는 prop=value 문자열 값. 예: --map kind:variant --map "variant=primary:variant=default"'),
      (value: string, previous: string[] = []) => [...previous, value],
    )
    .action(async (opts: DecideOptions) => {
      const modes = [opts.list === true, opts.explain !== undefined, opts.choose !== undefined].filter(Boolean).length;
      if (modes !== 1) throw new Error(t("Pass exactly one of --list, --explain <item>, or --item <name> --choose <id>", "--list, --explain <item>, --item <name> --choose <id> 중 정확히 하나를 지정하세요"));
      if (opts.status !== undefined && opts.status !== "pending" && opts.status !== "decided") {
        throw new Error(t(`--status must be pending or decided: ${opts.status}`, `--status는 pending 또는 decided여야 합니다: ${opts.status}`));
      }
      if (opts.status !== undefined && opts.list !== true) throw new Error(t("--status goes with --list", "--status는 --list와 함께 씁니다"));
      if (opts.limit !== undefined && opts.list !== true) throw new Error(t("--limit goes with --list", "--limit는 --list와 함께 씁니다"));
      const limit = opts.limit === undefined ? undefined : Number(opts.limit);
      if (limit !== undefined && (!Number.isInteger(limit) || limit < 1)) {
        throw new Error(t(`--limit must be an integer of 1 or more: ${opts.limit}`, `--limit는 1 이상의 정수여야 합니다: ${opts.limit}`));
      }
      const kind = opts.kind as DecideKind | undefined;
      if (kind !== undefined && !DECIDE_KINDS.includes(kind)) {
        throw new Error(t(`--kind must be one of ${DECIDE_KINDS.join(" | ")}: ${opts.kind}`, `--kind는 ${DECIDE_KINDS.join(" | ")} 중 하나여야 합니다: ${opts.kind}`));
      }
      if (kind !== undefined && opts.list === true) throw new Error(t("--kind goes with --explain or --choose", "--kind는 --explain·--choose와 함께 씁니다"));
      if (opts.map !== undefined && opts.choose === undefined) throw new Error(t("--map goes with --item and --choose", "--map은 --item과 --choose와 함께 씁니다"));
      const mapping = opts.map === undefined ? undefined : parseMapFlags(opts.map);
      // 사람용 문자열은 --json이 아닐 때만 만든다.
      const out = (json: unknown, human: () => string): void => {
        process.stdout.write(opts.json ? `${JSON.stringify(json, null, 2)}\n` : `${human()}\n`);
      };

      if (opts.list === true) {
        const items = await runDecideList(opts.root, opts.status as "pending" | "decided" | undefined);
        out(limit === undefined ? items : items.slice(0, limit), () => formatDecideList(items, limit));
      } else if (opts.explain !== undefined) {
        const result = await runDecideExplain(opts.root, opts.explain, { git: opts.git, ...(kind ? { kind } : {}) });
        out(explainJson(result), () => formatDecideExplain(result));
        if ("error" in result) process.exitCode = 1;
      } else if (opts.choose !== undefined) {
        if (opts.item === undefined) throw new Error(t("--choose needs --item <name>", "--choose에는 --item <name>이 필요합니다"));
        const record = await runDecideChoose(opts.root, opts.item, opts.choose, opts.note, {
          ...(kind ? { kind } : {}),
          ...(mapping === undefined ? {} : { mapping }),
        });
        out(record, () => t(`Decision recorded: ${record.item} → ${opts.choose} (.dsmith/decisions.json)`, `결정 기록: ${record.item} → ${opts.choose} (.dsmith/decisions.json)`));
      }
    });

  program
    .command("mcp")
    .description(t("Run the MCP server over stdio (started by AI tools). stdout is JSON-RPC only; logs go to stderr. Runs audit once if there is no index", "MCP 서버를 stdio로 실행(AI 도구가 띄운다). stdout은 JSON-RPC 전용, 로그는 stderr. 인덱스가 없으면 audit을 1회 실행"))
    .option("--root <dir>", t("Target repo path (default: the nearest directory above cwd with .dsmith/ or .git)", "대상 레포 경로(기본: cwd에서 위로 .dsmith/ 또는 .git이 있는 가장 가까운 디렉터리)"))
    .option("--budget <tokens>", t("Estimated token cap per tool response (default 1500)", "도구 응답 하나의 추정 토큰 상한(기본 1500)"))
    .option("--no-git", t("Do not read git history in explain_decision", "explain_decision에서 git 이력을 읽지 않는다"))
    .action(async (opts: McpOptions) => {
      const budget = opts.budget === undefined ? undefined : Number(opts.budget);
      if (budget !== undefined && (!Number.isInteger(budget) || budget < 1)) {
        throw new Error(t(`--budget must be an integer of 1 or more: ${opts.budget}`, `--budget은 1 이상의 정수여야 합니다: ${opts.budget}`));
      }
      await runMcp({ root: opts.root, budget, git: opts.git });
    });

  program
    .command("install")
    .description(
      t("Make sure AGENTS.md has the DS section (same as dsmith ai). That is all by default; add slash commands with --skills and MCP server registration with --mcp (written in the format of the AI tools detected). Never deletes existing files, and does not overwrite files you edited unless --force", "AGENTS.md의 DS 섹션을 보장한다(dsmith ai와 같음). 기본은 이것만 — 슬래시 명령은 --skills, MCP 서버 등록은 --mcp로 더한다(사용 중인 AI 도구를 감지해 그 도구 형식으로 씀). 이미 있는 파일은 지우지 않고, 사용자가 고친 파일은 --force 없이 덮어쓰지 않음"),
    )
    .option("--root <dir>", t("Target repo path", "대상 레포 경로"), process.cwd())
    .option("--json", t("Print only JSON results to stdout", "결과를 JSON으로만 stdout에 출력"))
    .option(
      "--tool <name...>",
      t(`AI tools to use instead of detecting them (${AI_TOOLS.join(" | ")}). Can be repeated or given several values`, `감지 대신 지정할 AI 도구(${AI_TOOLS.join(" | ")}). 여러 번·여러 값으로 줄 수 있다`),
    )
    .option("--mcp", t("Also write MCP server registration (.mcp.json etc.). Off by default", "MCP 서버 등록(.mcp.json 등)도 쓴다. 기본은 쓰지 않음"))
    .option("--skills", t("Also write slash command and skill files (.claude/skills etc.). Off by default", "슬래시 명령·스킬 파일(.claude/skills 등)도 쓴다. 기본은 쓰지 않음"))
    .option("--all", t("Target every AI tool (does not turn on --mcp or --skills)", "AI 도구 전부 대상으로 (--mcp·--skills를 함께 켜지는 않음)"))
    .option("--global", t("Install into your home directory instead of the repo (claude-code and codex only). Tools are picked from traces in home only", "레포 대신 사용자 홈에 설치(claude-code·codex만 지원). 홈의 흔적만으로 도구를 고른다"))
    .option("--dry-run", t("Write nothing; print the files and diff only", "아무것도 쓰지 않고 쓸 파일과 diff만 출력"))
    .option("--force", t("Overwrite regions you edited too", "사용자가 고친 영역도 덮어쓴다"))
    .option(
      "--mcp-command <cmd>",
      t('MCP launch command for local development before release (e.g. "node /abs/packages/cli/dist/bin.js"). The trailing mcp is added automatically. Turns on --mcp', '배포 전 로컬 개발용 MCP 실행 명령(예: "node /abs/packages/cli/dist/bin.js"). 끝의 mcp는 자동으로 붙는다. --mcp를 함께 켠다'),
    )
    .action(async (opts: InstallCliOptions) => {
      const result = await runInstall({
        root: opts.root,
        ...(opts.tool === undefined ? {} : { tools: opts.tool as AiTool[] }),
        ...(opts.all === true ? { all: true } : {}),
        ...(opts.global === true ? { global: true } : {}),
        ...(opts.dryRun === true ? { dryRun: true } : {}),
        ...(opts.force === true ? { force: true } : {}),
        ...(opts.mcpCommand === undefined ? {} : { mcpCommand: opts.mcpCommand }),
        ...(opts.mcp === true ? { mcp: true } : {}),
        ...(opts.skills === true ? { skills: true } : {}),
      });
      process.stdout.write(opts.json ? `${JSON.stringify(result, null, 2)}\n` : `${formatInstallSummary(result)}\n`);
      // 스킬·명령을 하나도 못 썼으면 설치가 안 된 것이다.
      if (result.allSkillsSkipped === true) process.exitCode = 1;
    });

  program
    .command("ai")
    .description(
      t("Build a component catalog (.dsmith/catalog.json) from this repo's DS and update the DS section of AGENTS.md. A section you edited is not overwritten without --force", "이 레포의 DS에서 컴포넌트 카탈로그(.dsmith/catalog.json)를 만들고 AGENTS.md의 DS 섹션을 갱신. 사용자가 고친 섹션은 --force 없이 덮어쓰지 않음"),
    )
    .option("--root <dir>", t("Target repo path", "대상 레포 경로"), process.cwd())
    .option("--json", t("Print only JSON results to stdout", "결과를 JSON으로만 stdout에 출력"))
    .option("--from <source>", t(`DS source (${AI_FROM.join(" | ")}). auto: detect.ds, or the init output if there is none`, `DS 소스(${AI_FROM.join(" | ")}). auto: detect.ds, 없으면 init 산출`), "auto")
    .option("--dry-run", t("Write nothing; print the content and diff only", "아무것도 쓰지 않고 쓸 내용과 diff만 출력"))
    .option("--force", t("Overwrite the DS section even if you edited it", "사용자가 고친 DS 섹션도 덮어쓴다"))
    .action(async (opts: AiCliOptions) => {
      if (!(AI_FROM as readonly string[]).includes(opts.from)) {
        throw new Error(t(`--from must be one of ${AI_FROM.join(" | ")}: ${opts.from}`, `--from은 ${AI_FROM.join(" | ")} 중 하나여야 합니다: ${opts.from}`));
      }
      const result = await runAiCommand({
        root: opts.root,
        from: opts.from as (typeof AI_FROM)[number],
        ...(opts.dryRun === true ? { dryRun: true } : {}),
        ...(opts.force === true ? { force: true } : {}),
      });
      process.stdout.write(opts.json ? `${JSON.stringify(result, null, 2)}\n` : `${formatAiSummary(result)}\n`);
    });

  program
    .command("init")
    .description(
      t("Create W3C token files (tokens.json, css, ts) and component scaffolds from the audit results and report coverage. Token files you edited are not overwritten without --force; existing scaffolds are never overwritten, even with --force", "audit 결과로 W3C 토큰 파일(tokens.json·css·ts)과 컴포넌트 스캐폴드를 만들고 커버리지를 보고한다. 사용자가 고친 토큰 파일은 --force 없이 덮어쓰지 않고, 기존 스캐폴드는 --force여도 덮어쓰지 않음"),
    )
    .option("--root <dir>", t("Target repo path", "대상 레포 경로"), process.cwd())
    .option("--json", t("Print only JSON results to stdout", "결과를 JSON으로만 stdout에 출력"))
    .option("--out <dir>", t("Output directory (relative path inside the repo, default design-system)", "산출 디렉터리(레포 안 상대 경로, 기본 design-system)"))
    .option("--all", t("Scaffold from the recommendations without decisions (top --top)", "결정 없이 추천안으로 스캐폴드(상위 --top개)"))
    .option("--top <n>", t("Number of components to scaffold with --all (default 10)", "--all에서 스캐폴드할 컴포넌트 수(기본 10)"))
    .option("--dry-run", t("Write nothing; print the files and diff only", "아무것도 쓰지 않고 쓸 파일과 diff만 출력"))
    .option("--force", t("Overwrite token files you edited too (not scaffolds)", "사용자가 고친 토큰 파일도 덮어쓴다(스캐폴드는 제외)"))
    .action(async (opts: InitCliOptions) => {
      const { result, text } = await runInitCommand(opts);
      process.stdout.write(opts.json ? `${JSON.stringify(result, null, 2)}\n` : `${text}\n`);
    });

  program
    .command("migrate")
    .description(
      t("Replace hardcoded style values with token references. By default prints the plan only (writes nothing); --apply applies it file by file with checks and records it in .dsmith/migrations; --revert undoes it", "하드코딩된 스타일 값을 토큰 참조로 바꾼다. 기본은 계획만 출력(아무것도 쓰지 않음), --apply가 파일 단위로 검증하며 적용하고 .dsmith/migrations에 기록, --revert로 되돌림"),
    )
    .option("--root <dir>", t("Target repo path", "대상 레포 경로"), process.cwd())
    .option("--json", t("Print only JSON results to stdout", "결과를 JSON으로만 stdout에 출력"))
    .option("--files <glob...>", t("Globs of files to change (relative to root). Can be repeated", "치환할 파일 glob(root 상대). 여러 개 줄 수 있다"))
    .option("--category <name>", t("Only this category: color | spacing | radius | font-size", "카테고리만: color | spacing | radius | font-size"))
    .option("--only <kind>", "tokens | components")
    .option("--close", t("Include close matches (within ±2px or the color ΔE threshold). By default only identical and exact matches are planned and close candidates are only counted (rendered values may change)", "근사(close: ±2px·색 ΔE 임계 안) 매칭도 포함. 기본은 같은 값·exact만 계획하고 close 후보는 건수만 알린다(렌더링되는 값이 바뀔 수 있음)"))
    .option("--max-files <n>", t("Only the first n files in file order", "파일 순으로 앞에서 n개 파일만"))
    .option("--apply", t("Apply the plan (writes files)", "계획을 적용(파일을 쓴다)"))
    .option("--branch <name>", t("Commit the result on a new git branch (with --apply). Fails before writing if token or preset files are uncommitted or modified", "적용을 새 git 브랜치에 커밋(--apply와 함께). 토큰·프리셋 파일이 커밋되지 않았거나 수정됐으면 쓰기 전에 오류"))
    .option("--with-tokens", t("Include untracked or modified token and preset files in the --branch commit (.dsmith/ is always left out)", "--branch 커밋에 untracked·수정된 토큰·프리셋 파일도 함께 넣는다(.dsmith/는 늘 제외)"))
    .option("--rename-prefix", t("Rename legacy token names (--color-*) to the --ds- prefix: plan only by default; --apply changes var() references in code and the token files together (--branch and --with-tokens work). Undo with --revert <id>", "이전 형식 토큰 이름(--color-*)을 --ds- 접두로 바꾼다: 기본은 계획만, --apply가 코드의 var() 참조와 토큰 파일을 함께 바꿈(--branch·--with-tokens 가능). 되돌리기는 --revert <id>"))
    .option("--revert <id>", t("Undo a recorded migration (files edited after apply are skipped)", "기록된 마이그레이션을 되돌린다(적용 뒤 고친 파일은 건너뜀)"))
    .option("--list", t("List migration records", "마이그레이션 기록 목록"))
    .action(async (opts: MigrateCliOptions) => {
      const { json, text, exitCode } = await runMigrateCommand(opts);
      process.stdout.write(opts.json ? `${JSON.stringify(json, null, 2)}\n` : `${text}\n`);
      if (exitCode !== undefined && exitCode !== 0) process.exitCode = exitCode;
    });

  const guard = program
    .command("guard")
    .description(
      t("Guard against design system drift. `guard init` creates .dsmith/guard.json, the ESLint config and (with --ci github) a workflow; `guard --ci --base <ref>` counts the hardcoded values, non-DS components and deprecated components a PR adds compared with base", "디자인시스템 드리프트 방어. `guard init`은 .dsmith/guard.json·ESLint 설정·(--ci github) 워크플로를 만들고, `guard --ci --base <ref>`는 PR이 base 대비 새로 들인 하드코딩·DS 밖·deprecated 컴포넌트를 센다"),
    )
    .enablePositionalOptions()
    .option("--root <dir>", t("Target repo path", "대상 레포 경로"))
    .option("--json", t("Print only JSON results to stdout", "결과를 JSON으로만 stdout에 출력"))
    .option("--ci", t("Check the PR diff (needs --base). Exits with code 1 when new hardcoded values exceed the threshold", "PR diff 검사 실행(--base 필요). 신규 하드코딩이 임계값을 넘으면 종료 코드 1"))
    .option("--base <ref>", t("Ref to compare with (e.g. origin/main). Only changes since the merge-base count", "비교 기준 ref(예: origin/main). merge-base 이후 변경만 본다"))
    .option("--comment", t("Upsert a result comment on the GitHub PR (needs GITHUB_TOKEN; the exit code is unchanged if it fails)", "GitHub PR에 결과 코멘트를 upsert(GITHUB_TOKEN 필요, 실패해도 종료 코드는 그대로)"))
    .action(async (opts: GuardCliOptions, cmd: Command) => {
      if (opts.ci !== true) {
        // 플래그 없이 `dsmith guard`만 쓰면 오류 대신 도움말(종료 0)
        cmd.outputHelp();
        return;
      }
      const result = await runGuardCiCommand({ root: opts.root ?? process.cwd(), base: opts.base, comment: opts.comment });
      process.stdout.write(opts.json ? `${JSON.stringify(result, null, 2)}\n` : result.body);
      process.exitCode = result.exitCode;
    });

  guard
    .command("init")
    .description(
      t("Create the .dsmith/guard.json snapshot and insert an @dsmith-dev/eslint-plugin block into eslint.config. A block you edited is not overwritten without --force. The snapshot is written last and must be committed", ".dsmith/guard.json 스냅샷을 만들고 eslint.config에 @dsmith-dev/eslint-plugin 블록을 끼워 넣는다. 사용자가 고친 블록은 --force 없이 덮어쓰지 않음. 스냅샷은 마지막에 쓰며 커밋해야 한다"),
    )
    .option("--root <dir>", t("Target repo path", "대상 레포 경로"))
    .option("--ci <provider>", t("Also create a CI workflow (github)", "CI 워크플로도 생성(github)"))
    .option("--dry-run", t("Write nothing; print the content and diff only", "아무것도 쓰지 않고 쓸 내용과 diff만 출력"))
    .option("--force", t("Overwrite regions you edited too", "사용자가 고친 영역도 덮어쓴다"))
    .option("--json", t("Print only JSON results to stdout", "결과를 JSON으로만 stdout에 출력"))
    .action(async (opts: GuardInitCliOptions, cmd: Command) => {
      const parent = cmd.parent?.opts<GuardCliOptions>() ?? {};
      const { result, text } = await runGuardInitCommand({
        root: opts.root ?? parent.root ?? process.cwd(),
        ci: opts.ci,
        dryRun: opts.dryRun,
        force: opts.force,
      });
      process.stdout.write(opts.json === true || parent.json === true ? `${JSON.stringify(result, null, 2)}\n` : `${text}\n`);
    });

  return program;
}
