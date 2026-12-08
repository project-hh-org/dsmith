import path from "node:path";
import { TOKENS_NOT_LOADED_NOTE, rnTokenExpression, type DraftCategory, type TokenDraft } from "@dsmith-dev/core";
import type { InitResult } from "./run.js";
import { t as tr } from "@dsmith-dev/core";

/** init이 쓰는 토큰 파일 이름(웹은 json·css·ts 순, react-native는 tokens.ts). js-theme이면 쓰는 파일이 없다 */
export function tokenFileNames(r: Pick<InitResult, "tokenSource">): string[] {
  return r.tokenSource.kind === "init-files" ? r.tokenSource.files.map((f) => path.posix.basename(f)) : [];
}

const CATEGORY_LABEL: Record<DraftCategory, string> = {
  color: tr("color", "색"),
  spacing: tr("spacing", "간격"),
  radius: tr("radius", "모서리"),
  "font-size": tr("font size", "글꼴 크기"),
};

const cell = (s: string): string => s.replace(/\|/g, "\\|");
const pct = (rate: number | null): string => (rate === null ? tr("n/a", "해당 없음") : `${(rate * 100).toFixed(1)}%`);

/**
 * `.dsmith/reports/init-<date>.md` 본문. 날짜·절대 경로 없음(파일명만 날짜).
 * 숫자는 모두 `InitResult`(= core `buildTokenDraft`·`draftCoverage`)에서 온다.
 */
export function renderInitReport(r: InitResult, draft: TokenDraft): string {
  const lines: string[] = ["# DS Init", ""];
  lines.push(tr(`- Output directory: \`${r.outDir}\``, `- 산출 디렉터리: \`${r.outDir}\``));
  if (!r.reactNative) {
    lines.push(
      r.naming.value === "ds"
        ? tr("- Token names: `--ds-` prefix (e.g. `--ds-color-blue-400`)", "- 토큰 이름: `--ds-` 접두 (예: `--ds-color-blue-400`)")
        : tr("- Token names: legacy format (no prefix). `dsmith migrate --rename-prefix` switches them to the `--ds-` prefix", "- 토큰 이름: 이전 형식(접두 없음) — `dsmith migrate --rename-prefix`로 `--ds-` 접두로 바꿀 수 있음"),
    );
  }
  const names = tokenFileNames(r);
  const present = names.filter((_, i) => ["created", "updated", "unchanged"].includes(r.outcomes[i]?.status ?? ""));
  if (r.tokenSource.kind === "js-theme") {
    lines.push(tr(`- Tokens: using the existing JS theme ${r.tokenSource.files.map((f) => `\`${f}\``).join(" · ")} (no token files written)`, `- 토큰: 기존 JS 테마 사용 — ${r.tokenSource.files.map((f) => `\`${f}\``).join(" · ")} (토큰 파일을 만들지 않음)`));
  } else {
    lines.push(tr(`- Token files: ${present.length === 0 ? "none (could not write)" : present.map((n) => `\`${n}\``).join(" · ")}`, `- 토큰 파일: ${present.length === 0 ? "없음(쓰지 못함)" : present.map((n) => `\`${n}\``).join(" · ")}`));
  }
  const held = names.filter((n) => !present.includes(n));
  if (present.length > 0 && held.length > 0) {
    lines.push(
      tr(`- Held back or not written: ${held.map((n) => `\`${n}\``).join(" · ")} (${r.tokenHold === "invalid" ? "path cannot be written; fix the path and run again" : r.tokenHold === "renamed" ? "token values would change and migrate has been applied; `--force` overwrites" : "edited by you; `--force` overwrites"})`, `- 보류·쓰지 못함: ${held.map((n) => `\`${n}\``).join(" · ")} (${r.tokenHold === "invalid" ? "쓸 수 없는 경로 — 경로를 고친 뒤 다시 실행" : r.tokenHold === "renamed" ? "값이 바뀌는 토큰 + migrate 적용 기록 — `--force`로 덮어씀" : "사용자 수정 — `--force`로 덮어씀"})`),
    );
  }
  if (present.length === 0 && r.tokenHold !== null) {
    const why = r.outcomes
      .slice(0, names.length)
      .filter((o) => o.status === "skipped-invalid")
      .map((o) => tr(`${o.file}: ${o.reason ?? "unsafe path"}`, `${o.file}: ${o.reason ?? "경로가 안전하지 않음"}`));
    lines.push(
      r.tokenHold === "invalid"
        ? tr(`- Held back because: the path cannot be written (${why.join("; ")}). Fix the path and run again; \`--force\` cannot write it either`, `- 보류 이유: 쓸 수 없는 경로(${why.join("; ")}) — 경로를 고친 뒤 다시 실행. \`--force\`로도 쓸 수 없음`)
        : r.tokenHold === "renamed"
          ? tr(`- Held back because: migrate has applied var() references, and ${r.renamedTokens.length} tokens would change value or disappear. \`--force\` overwrites`, `- 보류 이유: migrate로 적용한 var() 참조가 있는데 토큰 ${r.renamedTokens.length}개의 값이 바뀌거나 사라짐 — \`--force\`로 덮어씀`)
          : tr("- Held back because: the token files were edited by hand. `--force` overwrites", "- 보류 이유: 사람이 고친 토큰 파일 — `--force`로 덮어씀"),
    );
  }
  lines.push("");

  lines.push(tr("## Tokens", "## 토큰"), "");
  lines.push(tr("| Category | Tokens | Merged raw values |", "| 카테고리 | 토큰 수 | 병합된 원값 |"), "| --- | --- | --- |");
  const countOf: Record<DraftCategory, number> = {
    color: r.tokens.color,
    spacing: r.tokens.spacing,
    radius: r.tokens.radius,
    "font-size": r.tokens.fontSize,
  };
  for (const category of ["color", "spacing", "radius", "font-size"] as const) {
    if (r.tokenSource.kind === "js-theme") {
      lines.push(`| ${CATEGORY_LABEL[category]} | ${countOf[category]} | ${countOf[category]} |`);
      continue;
    }
    const tokens = draft.tokens.filter((t) => t.category === category);
    lines.push(`| ${CATEGORY_LABEL[category]} | ${tokens.length} | ${tokens.reduce((n, t) => n + t.members.length, 0)} |`);
  }
  lines.push(tr(`| Total | ${r.tokens.total} | ${r.tokens.mergedValues} |`, `| 합계 | ${r.tokens.total} | ${r.tokens.mergedValues} |`), "");

  const colors = draft.tokens.filter((t) => t.category === "color");
  if (colors.length > 0) {
    lines.push(tr("### Color tokens", "### 색 토큰"), "");
    lines.push(
      r.reactNative
        ? tr("Decision item is the key for `decide --explain <item>`; reference is the expression to use in code.", "결정 항목은 `decide --explain <결정 항목>`에 쓰는 키이고, 참조는 코드에서 쓰는 식입니다.")
        : tr("Decision item is the key for `decide --explain <item>`; CSS variable is the name to use in code.", "결정 항목은 `decide --explain <결정 항목>`에 쓰는 키이고, CSS 변수는 코드에서 쓰는 이름입니다."),
      "",
    );
    lines.push(tr(`| Decision item | ${r.reactNative ? "Reference" : "CSS variable"} | Value | Uses | members | Decision |`, `| 결정 항목 | ${r.reactNative ? "참조" : "CSS 변수"} | 값 | 사용 수 | members | 결정 |`), "| --- | --- | --- | --- | --- | --- |");
    for (const t of colors) {
      const decision = t.chosen !== undefined ? tr(`chosen: ${t.chosen}`, `선택: ${t.chosen}`) : t.members.length > 1 ? "pending" : "-";
      const name = r.reactNative ? rnTokenExpression(t) : t.cssVar;
      lines.push(`| ${t.key} | \`${name}\` | ${t.value} | ${t.usageCount} | ${cell(t.members.join(", "))} | ${decision} |`);
    }
    lines.push("");
  }

  const inferred = draft.tokens.filter((t) => t.inferred === true);
  if (inferred.length > 0) {
    lines.push(
      tr(`Spacing tokens ${inferred.map((t) => t.name).join(", ")} are inferred: values off the 4px scale were grouped into the nearest step. ` +
          "The members of an inferred token only list the raw values grouped into it; they are not a list of values to replace. " +
          "Replaceable values are counted only by the coverage rule below (equal or close to a token).", `간격 토큰 중 ${inferred.map((t) => t.name).join(", ")}은(는) 4px 스케일에 걸리지 않는 값을 가장 가까운 스텝으로 모아 추론한 토큰입니다. ` +
        "추론 토큰의 members는 토큰 값(스텝)과 같지 않은 원값을 묶은 목록일 뿐 치환 대상 목록이 아닙니다 — " +
        "바꿀 수 있는 값은 아래 커버리지의 기준(토큰과 같거나 가까운 값)으로만 셉니다."),
      "",
    );
  }

  if (r.alphaDropped.length > 0) {
    lines.push(tr("### Colors with alpha dropped", "### 알파가 빠진 색"), "");
    lines.push(
      tr("Token values are 6-digit hex and cannot hold transparency (alpha). The colors below were merged into tokens without their alpha; check them before you migrate.", "토큰 값은 6자리 hex라 투명도(알파)를 담지 못합니다. 아래 색은 알파를 뺀 hex로 토큰에 합쳐졌으니 migrate 전에 확인하세요."),
      "",
    );
    lines.push(tr("| Raw value | Token value | Uses |", "| 원값 | 토큰 값 | 사용 수 |"), "| --- | --- | --- |");
    for (const a of r.alphaDropped) lines.push(`| ${cell(a.raw)} | ${a.hex} | ${a.count} |`);
    lines.push("");
  }

  const c = r.coverage;
  lines.push(tr("## Coverage", "## 커버리지"), "");
  const alphaCount = r.alphaDropped.reduce((n, a) => n + a.count, 0);
  lines.push(tr(`Overall: ${c.replaceable}/${c.total} (${pct(c.rate)})${alphaCount > 0 ? `, including ${alphaCount} with alpha` : ""}`, `전체: ${c.replaceable}/${c.total} (${pct(c.rate)})${alphaCount > 0 ? ` — 알파 ${alphaCount}건 포함` : ""}`), "");
  lines.push(
    tr(`Denominator: hardcoded values of color, spacing, radius and font-size properties. Excluded: ${r.coverageScope.unknown} values that could not be normalized (unknown) and ${r.coverageScope.nonTokenProperties} lengths that are not token targets (width, height).`, `분모의 범위: 색·간격·모서리·글꼴 크기 속성의 하드코딩 값. 값을 정규화하지 못한 것(unknown) ${r.coverageScope.unknown}건과 토큰 대상이 아닌 길이(width·height) ${r.coverageScope.nonTokenProperties}건은 뺐습니다.`),
    "",
  );
  lines.push(tr("| Category | Replaceable | Total |", "| 카테고리 | 바꿀 수 있음 | 전체 |"), "| --- | --- | --- |");
  for (const category of ["color", "spacing", "radius", "font-size"] as const) {
    const b = c.byCategory[category];
    lines.push(`| ${CATEGORY_LABEL[category]} | ${b.replaceable} | ${b.total} |`);
  }
  lines.push("");
  lines.push(
    tr(`Replaceable (migrate candidates): ${c.replaceable} of ${c.total} hardcoded values. ${c.byConfidence.exact} exact matches are migrated by default; ${c.byConfidence.close} close matches only with \`--close\`.`, `치환 가능(migrate 후보): 하드코딩 ${c.total}건 중 ${c.replaceable}건 — 같은 값/정확 ${c.byConfidence.exact}건은 migrate 기본 대상, 근사 ${c.byConfidence.close}건은 \`--close\`로만.`),
    "",
    ...(r.tokenSource.kind === "js-theme"
      ? [tr("How to read this: the tokens are values from the app's existing JS theme, so this shows how much the hardcoded values already overlap with it (not a draft made by init).", "숫자의 구성: 토큰은 앱이 이미 가진 JS 테마의 값이므로 하드코딩 값과 얼마나 겹치는지를 그대로 보여 줍니다(init이 만든 초안이 아님).")]
      : [
          tr("How to read this: this draft built the color and font-size tokens directly from the hardcoded values, so coverage for those categories is high by construction. " +
              "The rate mostly reflects spacing (values off the 4px scale) and radius coverage.", "숫자의 구성: 색·글꼴 크기 토큰은 이 초안이 하드코딩 값에서 직접 만든 것이라 해당 카테고리 커버리지는 구성상 높게 나옵니다. " +
            "따라서 이 비율은 사실상 간격(4px 스케일에 걸리지 않는 값)과 모서리 커버리지를 반영합니다."),
        ]),
  );
  if (c.zeroOrNegative > 0) {
    lines.push(tr(`${c.zeroOrNegative} spacing values of zero or less (padding, margin, gap) are not token targets and were left out of the denominator.`, `0 이하 간격(padding·margin·gap) ${c.zeroOrNegative}건은 토큰 대상이 아니라 분모에서 뺐습니다.`));
  }
  lines.push("");

  lines.push(tr("## Off-scale values", "## 스케일 밖 값"), "");
  if (r.mappings.length === 0) {
    lines.push(tr("None", "없음"), "");
  } else {
    lines.push(
      tr("Values that did not become tokens, with their closest token. Values whose closest token is far away are not counted as replaceable in the coverage above.", "토큰이 되지 못한 값과 가장 가까운 토큰입니다. 거리가 먼 토큰에 대응된 값은 위 커버리지의 '바꿀 수 있음'에 세지 않습니다."),
      "",
    );
    lines.push(tr("| Category | Value | Uses | Closest token | Distance | 4px step |", "| 카테고리 | 값 | 사용 수 | 가까운 토큰 | 거리 | 4px 스텝 |"), "| --- | --- | --- | --- | --- | --- |");
    for (const m of r.mappings) {
      lines.push(
        `| ${CATEGORY_LABEL[m.category]} | ${m.px}px | ${m.count} | ${m.token ?? "-"} | ${m.distancePx === null ? "-" : `${m.distancePx}px`} | ${m.scaleName ?? "-"} |`,
      );
    }
    lines.push("");
  }

  lines.push(tr("## Scaffolds", "## 스캐폴드"), "");
  if (r.scaffolds.length === 0 && r.skippedScaffolds.length === 0) {
    lines.push(tr("Nothing to scaffold (use the recommendations with --all, or decide with /ds-decide and run again)", "대상 없음 (--all 로 추천안 사용, 또는 /ds-decide 로 결정 후 다시 실행)"), "");
  } else {
    for (const s of r.scaffolds) {
      const label =
        s.status === "created"
          ? tr("created", "생성")
          : s.status === "updated"
            ? tr("updated", "갱신")
            : s.status === "unchanged" || s.status === "skipped-exists"
              ? tr("unchanged", "유지")
              : s.status;
      lines.push(tr(`- ${label}: \`${s.file}\` (${s.basis === "decided" ? "decided" : "recommended"}: ${s.from})`, `- ${label}: \`${s.file}\` — ${s.basis === "decided" ? "결정" : "추천"} ${s.from}`));
    }
    for (const s of r.skippedScaffolds) lines.push(tr(`- skipped: ${s.item}: ${s.reason}`, `- 건너뜀: ${s.item} — ${s.reason}`));
    for (const w of r.warnings) lines.push(tr(`- warning: ${w}`, `- 경고: ${w}`));
    lines.push("");
  }

  if (r.tokensLoaded !== null && !r.tokensLoaded.css) {
    lines.push(tr("## Token stylesheet", "## 토큰 스타일시트"), "", `- ${TOKENS_NOT_LOADED_NOTE(r.outDir)}`, "");
  }

  if (r.tailwindPreset !== null) {
    const p = r.tailwindPreset;
    lines.push(tr("## Tailwind preset", "## Tailwind 프리셋"), "");
    lines.push(tr(`- File: \`${p.file}\` (Tailwind v${p.version})`, `- 파일: \`${p.file}\` (Tailwind v${p.version})`));
    lines.push(tr(`- Linked: ${p.linked ? "yes" : "no"}`, `- 연결: ${p.linked ? "연결됨" : "연결 안 됨"}`));
    if (!p.linked) {
      lines.push(
        p.version === 4
          ? tr(`- Add \`@import "./${p.file}";\` right after \`@import "tailwindcss";\` in your entry CSS, and migrate will replace values with class names (\`bg-ds-…\`). Make the path relative to that CSS file.`, `- 진입 CSS에서 \`@import "tailwindcss";\` 다음 줄에 \`@import "./${p.file}";\`를 추가하면 migrate가 클래스명(\`bg-ds-…\`)으로 치환합니다(경로는 CSS 파일 위치 기준으로 맞추세요).`)
          : tr("- Add the preset to `presets` in tailwind.config, and migrate will replace values with class names (`bg-ds-…`).", "- tailwind.config의 `presets`에 프리셋을 추가하면 migrate가 클래스명(`bg-ds-…`)으로 치환합니다."),
      );
    }
    lines.push(
      tr("- Class keys use the `ds-` prefix (`bg-ds-blue-400`, `p-ds-2`, `rounded-ds-sm`, `text-ds-xs`) so they do not clash with the default Tailwind theme. Their values reference `tokens.css` variables, so `tokens.css` must be loaded globally.", "- 클래스 키는 `ds-` 접두(`bg-ds-blue-400`, `p-ds-2`, `rounded-ds-sm`, `text-ds-xs`)로 Tailwind 기본 테마와 겹치지 않으며, 값은 `tokens.css` 변수 참조라 `tokens.css`가 전역에 로드돼 있어야 합니다."),
      "",
    );
  }

  lines.push(tr("## Decisions", "## 결정"), "");
  lines.push(tr(`pending: ${r.decisions.pending} (pick with \`/ds-decide\`), stale: ${r.decisions.stale}`, `pending ${r.decisions.pending}건 (\`/ds-decide\`로 고르기), stale ${r.decisions.stale}건`), "");
  return lines.join("\n");
}
