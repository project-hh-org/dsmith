import { colorTokenNames, localDate } from "@dsmith-dev/core";
import type { AuditResult } from "../audit-result.js";
import { t as tr } from "@dsmith-dev/core";

export { localDate };

const COLOR_LIMIT = 20;
const SPACING_LIMIT = 20;
const COMPONENT_LIMIT = 50;

/** 표 셀 안에서 표를 깨는 문자를 이스케이프한다. */
function cell(text: string): string {
  return text.replace(/\|/g, "\\|");
}

function table(header: string[], rows: string[][]): string[] {
  return [
    `| ${header.join(" | ")} |`,
    `| ${header.map(() => "---").join(" | ")} |`,
    ...rows.map((r) => `| ${r.map(cell).join(" | ")} |`),
  ];
}

function more(shown: number, total: number): string[] {
  return total > shown ? ["", tr(`${total - shown} more not shown`, `외 ${total - shown}개 생략`)] : [];
}

const NO_STYLE_DATA = tr("(no style data; indicative only)", "(스타일 데이터 없음 — 참고용)");

/** 파일은 분석했지만 평가한 스타일 값이 없어 점수가 산식의 기본값일 뿐인지. */
function hasNoStyleData(r: AuditResult): boolean {
  return r.health.rated === 0 && r.index.files.scanned > 0;
}

function scoreLine(r: AuditResult): string {
  return `${hasNoStyleData(r) ? `${NO_STYLE_DATA} ` : ""}${tr(`Health score: ${r.health.score}`, `건강 점수: ${r.health.score}`)}`;
}

/** 감지됐지만 켜진 Extractor가 없어 분석하지 않은 스타일링 방식 이름. */
function unanalyzedMethods(r: AuditResult): string[] {
  return r.detect.styling.methods.map((m) => m.name).filter((name) => !r.detect.activeExtractors.includes(name));
}

function unanalyzedLine(names: string[]): string {
  return tr(`Detected but not analyzed: ${names.join(", ")}`, `감지됐지만 분석하지 않은 방식: ${names.join(", ")}`);
}

/** CLI가 stderr에 출력할 경고. 리포트의 참고용 표기·미분석 방식과 같은 조건, 같은 문구다. */
export function auditWarnings(r: AuditResult): string[] {
  const warnings: string[] = [];
  if (hasNoStyleData(r)) warnings.push(tr(`Warning: ${scoreLine(r)}`, `경고: ${scoreLine(r)}`));
  const unanalyzed = unanalyzedMethods(r);
  if (unanalyzed.length > 0) warnings.push(tr(`Warning: ${unanalyzedLine(unanalyzed)}`, `경고: ${unanalyzedLine(unanalyzed)}`));
  return warnings;
}

export function renderAuditReport(r: AuditResult): string {
  const { detect, index, hardcoded, health } = r;
  const empty = index.files.scanned === 0;
  const lines: string[] = [];

  lines.push("# DS Audit", "");
  lines.push(`- root: ${detect.root}`);
  lines.push(tr(`- date: ${localDate(new Date(detect.detectedAt))}`, `- 날짜: ${localDate(new Date(detect.detectedAt))}`));
  lines.push(`- state: ${detect.state}`);
  lines.push(`- provisional: ${detect.provisional}`);
  lines.push(tr(`- files analyzed: ${index.files.scanned} (style uses ${index.styleCount}, component uses ${index.componentCount})`, `- 분석한 파일: ${index.files.scanned}개 (스타일 사용 ${index.styleCount}, 컴포넌트 사용 ${index.componentCount})`));
  lines.push(tr(`- dynamic values: ${r.dynamicCount}`, `- 동적 값: ${r.dynamicCount}`));
  if (r.jsThemeRefs !== undefined && (detect.ds.jsThemes?.length ?? 0) > 0) {
    lines.push(tr(`- JS theme references: ${r.jsThemeRefs} (${detect.ds.jsThemes!.map((t) => t.file).join(", ")})`, `- JS 테마 참조: ${r.jsThemeRefs}개 (${detect.ds.jsThemes!.map((t) => t.file).join(", ")})`));
  }
  const unanalyzed = unanalyzedMethods(r);
  if (unanalyzed.length > 0) lines.push(`- ${unanalyzedLine(unanalyzed)}`);
  lines.push("");

  lines.push(scoreLine(r), "");
  lines.push(tr(`Formula: ${health.formula}`, `산식: ${health.formula}`), "");
  lines.push(`- hardcodedShare: ${health.hardcodedShare}`);
  lines.push(`- dsImportShare: ${health.dsImportShare}`);
  lines.push(`- duplicateCount: ${health.duplicateCount}`);
  lines.push("");

  if (empty) {
    lines.push(tr("No files to analyze", "분석할 파일 없음"), "");
  }

  lines.push(tr("## Hardcoded color candidates", "## 하드코딩 색 후보"), "");
  if (hardcoded.colors.length === 0) lines.push(tr("None", "없음"));
  else {
    const shown = hardcoded.colors.slice(0, COLOR_LIMIT);
    const names = colorTokenNames(hardcoded.colors);
    lines.push(
      ...table(
        [tr("Representative hex", "대표 hex"), tr("Uses", "사용 수"), tr("Suggested name", "제안 이름"), tr("Variants", "변종")],
        shown.map((c, i) => [
          c.representative.hex,
          String(c.total),
          names[i] ?? c.suggestedName,
          c.members.map((m) => `${m.hex} ×${m.count}`).join(", "),
        ]),
      ),
      ...more(shown.length, hardcoded.colors.length),
    );
  }
  lines.push("");

  lines.push(tr("## Spacing candidates", "## 간격 후보"), "");
  if (hardcoded.spacing.length === 0) lines.push(tr("None", "없음"));
  else {
    const shown = hardcoded.spacing.slice(0, SPACING_LIMIT);
    lines.push(
      ...table(
        [tr("px", "px"), tr("Uses", "사용 수"), tr("Scale", "스케일")],
        shown.map((s) => [String(s.px), String(s.count), s.onScale ? tr("multiple of 4px", "4px 배수") : tr("off scale", "벗어남")]),
      ),
      ...more(shown.length, hardcoded.spacing.length),
    );
  }
  lines.push("");

  lines.push(tr("## Component usage", "## 컴포넌트 사용량"), "");
  if (r.components.length === 0) lines.push(tr("None", "없음"));
  else {
    const shown = r.components.slice(0, COMPONENT_LIMIT);
    lines.push(
      ...table(
        [tr("Component", "컴포넌트"), tr("Source", "출처"), tr("Uses", "사용 수")],
        // 출처는 묶음 기준인 정규화된 module이다. 그룹의 importedFrom은 처음 본 표기라 서브패스·별칭이 섞여 있다.
        shown.map((c) => [c.name, c.module !== "" ? c.module : (c.importedFrom ?? tr("(no source)", "(출처 없음)")), String(c.count)]),
      ),
      ...more(shown.length, r.components.length),
    );
  }
  lines.push("");

  lines.push(tr("## Duplicate components", "## 중복 컴포넌트"), "");
  if (r.duplicates.length === 0) lines.push(tr("None", "없음"));
  else for (const d of r.duplicates) lines.push(`- ${d.names.join(", ")} (${d.reason})`);
  lines.push("");

  lines.push(tr("## Locally redefined components", "## 지역 재정의 컴포넌트"), "");
  if (r.localDefinitions.length === 0) lines.push(tr("None", "없음"));
  else {
    lines.push(
      tr("Components with the same name are used without an import in several files; each file probably defines its own.", "같은 이름의 컴포넌트가 여러 파일에서 import 없이 쓰였습니다 — 파일마다 따로 정의됐을 가능성이 큽니다."),
      "",
      ...table([tr("Component", "컴포넌트"), tr("Defining files", "정의 파일 수")], r.localDefinitions.map((d) => [d.name, String(d.files)])),
    );
  }
  lines.push("");

  lines.push(tr("## Files with the most hardcoded values", "## 파일별 하드코딩 상위"), "");
  if (hardcoded.byFile.length === 0) lines.push(tr("None", "없음"));
  else lines.push(...table([tr("File", "파일"), tr("Hardcoded values", "하드코딩 수")], hardcoded.byFile.map((f) => [f.file, String(f.count)])));
  lines.push("");

  lines.push(tr("## Skipped", "## 건너뜀"), "");
  const skipped = index.files.skipped;
  lines.push(tr(`Skipped: ${skipped.length}`, `건너뜀 ${skipped.length}개`));
  if (skipped.length > 0) {
    lines.push("");
    for (const s of skipped) lines.push(`- ${s.file}: ${s.reason}`);
  }
  lines.push("");

  return lines.join("\n");
}
