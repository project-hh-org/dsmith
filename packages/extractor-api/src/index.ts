export type {
  ExtractContext,
  Extractor,
  ExtractorMeta,
  ExtractorSignals,
  StyleProperty,
  StyleSource,
  StyleUsage,
  TailwindPreset,
  TokenLike,
  TokenRefContext,
  WriteOptions,
  WritePatch,
} from "./extractor.js";
export { JS_FILES, TAILWIND_PRESET_PREFIX, cssVarRef, jsTokenExpression, metaOf } from "./extractor.js";
export { runConformance } from "./conformance.js";
export type { ConformanceCase, ConformanceReport, WriteCase } from "./conformance.js";
export { LANGS, LANG_ENV, configLang, currentLang, normalizeLang, resolveLang, setLang, systemLang, t } from "./i18n.js";
export type { Lang, ResolveLangOptions } from "./i18n.js";
