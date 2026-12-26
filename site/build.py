import json, os, re
from html.parser import HTMLParser
# Builds public/index.html (English) and public/ko.html (Korean) from src/index.html, which
# holds both languages side by side: lang="en" and lang="ko" elements. Each page gets only
# its own language, plus its generated <head> (meta, hreflang, JSON-LD).
# Usage: python3 site/build.py
ROOT=os.path.dirname(os.path.abspath(__file__))
D=os.path.join(ROOT,'public','')
s=open(os.path.join(ROOT,'src','index.html'),encoding='utf-8').read()
def rep(a,b,count=1):
    global s
    assert s.count(a)==count, (s.count(a), a[:80])
    s=s.replace(a,b)

FAQ = [
 ("What is dsmith?", "dsmith는 무엇인가요?",
  "dsmith is an open-source CLI and MCP server that finds hardcoded colors, spacing, radius and font sizes in web and React Native codebases, drafts design tokens from them (W3C design tokens, CSS variables, TypeScript constants), migrates code to token references, and keeps AI-written code on your design system.",
  "dsmith는 웹·React Native 코드베이스에서 하드코딩된 색, 간격, 모서리, 글자 크기를 찾아 디자인 토큰 초안(W3C 디자인 토큰, CSS 변수, TypeScript 상수)을 만들고, 코드를 토큰 참조로 옮기고, AI가 쓴 코드도 디자인 시스템을 따르게 하는 오픈소스 CLI이자 MCP 서버입니다."),
 ("How do I try it?", "어떻게 써 보나요?",
  "Run npx dsmith audit in your repository. It needs Node.js 20 or later and no install, account or API key. The audit writes a Markdown report to .dsmith/reports/.",
  "레포에서 npx dsmith audit를 실행하세요. Node.js 20 이상만 있으면 되고 설치, 계정, API 키가 필요 없습니다. 결과는 .dsmith/reports/에 마크다운 리포트로 저장됩니다."),
 ("How does dsmith keep AI coding agents on my design system?", "AI 코딩 에이전트가 디자인 시스템을 따르게 하는 방법은요?",
  "npx dsmith install writes a design-system section into AGENTS.md, which Claude Code, Codex, Cursor and Gemini CLI read. In the dsmith benchmark (12 prompts x 3 runs, Claude Code with Sonnet), the share of new style values that used tokens rose from 4.8% to 96.5%. An optional MCP server (npx -y dsmith mcp) adds six read-only lookup tools.",
  "npx dsmith install이 AGENTS.md에 디자인 시스템 섹션을 넣고, Claude Code, Codex, Cursor, Gemini CLI가 이를 읽습니다. dsmith 벤치마크(프롬프트 12개 x 3회, Claude Code·Sonnet)에서 새로 쓴 스타일 값의 토큰 사용률이 4.8%에서 96.5%로 올랐습니다. 선택으로 MCP 서버(npx -y dsmith mcp)를 붙이면 읽기 전용 조회 도구 6개를 쓸 수 있습니다."),
 ("Which styling approaches does dsmith support?", "어떤 스타일링 방식을 지원하나요?",
  "Tailwind CSS, CSS and SCSS files, styled-components, Emotion, the MUI sx prop, JSX inline styles and React Native StyleSheet. CSS Modules are detected but not analyzed yet.",
  "Tailwind CSS, CSS·SCSS 파일, styled-components, Emotion, MUI sx prop, JSX 인라인 스타일, React Native StyleSheet를 지원합니다. CSS Modules는 감지만 하고 아직 분석하지 않습니다."),
 ("Does dsmith send my code anywhere?", "dsmith가 내 코드를 어딘가로 보내나요?",
  "No. dsmith runs locally with no telemetry, analytics, accounts or API keys. The MCP server talks to your AI tool over stdio only, makes no network requests, and all six of its tools are read-only.",
  "아니요. dsmith는 로컬에서만 실행되며 텔레메트리, 분석, 계정, API 키가 없습니다. MCP 서버는 AI 도구와 stdio로만 통신하고 네트워크 요청을 하지 않으며, 도구 6개는 모두 읽기 전용입니다."),
 ("Is dsmith free?", "무료인가요?",
  "Yes. dsmith is open source under the MIT license.",
  "네. dsmith는 MIT 라이선스 오픈소스입니다."),
]

# 1. visible FAQ section (insert once, before #where)
if 'id="faq"' not in s:
    items=''.join(f'''        <details class="qa"><summary><span lang="en">{qe}</span><span lang="ko">{qk}</span></summary><p><span lang="en">{ae}</span><span lang="ko">{ak}</span></p></details>\n''' for qe,qk,ae,ak in FAQ)
    items=items.replace('npx dsmith audit','<code>npx dsmith audit</code>',2).replace('npx dsmith install','<code>npx dsmith install</code>',2).replace('AGENTS.md','<code>AGENTS.md</code>')
    rep('  <section id="where">', f'''  <section id="faq">
    <div class="wrap">
      <p class="kicker">FAQ</p>
      <h2><span lang="en">Questions people ask.</span><span lang="ko">자주 묻는 질문.</span></h2>
      <div class="faq">
{items}      </div>
    </div>
  </section>

  <section id="where">''')
    rep('  /* benchmark */','''  /* faq */
  .faq { display: grid; gap: var(--ds-space-3); max-width: 860px; }
  .qa { background: var(--ds-color-surface); border: 1px solid var(--ds-color-line); border-radius: var(--ds-radius-lg); padding: var(--ds-space-4) var(--ds-space-5); }
  .qa summary { cursor: pointer; font-weight: 600; list-style: none; display: flex; justify-content: space-between; gap: var(--ds-space-4); }
  .qa summary::-webkit-details-marker { display: none; }
  .qa summary::after { content: "+"; color: var(--ds-color-ink-muted); font-family: var(--ds-font-mono); }
  .qa[open] summary::after { content: "−"; }
  .qa p { margin: var(--ds-space-3) 0 0; color: var(--ds-color-ink-muted); font-size: var(--ds-font-size-sm); }

  /* benchmark */''')

# 2. one language per page
VOID={'area','base','br','col','embed','hr','img','input','link','meta','source','track','wbr'}
class OneLanguage(HTMLParser):
    """Drops elements marked with the other language; removes the lang marker from the rest."""
    def __init__(self, lang):
        super().__init__(convert_charrefs=False)
        self.lang, self.out, self.skip = lang, [], 0
    def handle_starttag(self, tag, attrs):
        if self.skip:
            self.skip += tag not in VOID
            return
        mark = dict(attrs).get('lang')
        if mark in ('en','ko') and mark != self.lang:
            self.skip = int(tag not in VOID)
            return
        self.out.append(re.sub(r' lang="(en|ko)"', '', self.get_starttag_text(), count=1))
    def handle_startendtag(self, tag, attrs):
        if not self.skip: self.out.append(self.get_starttag_text())
    def handle_endtag(self, tag):
        if self.skip: self.skip -= 1
        else: self.out.append(f'</{tag}>')
    def emit(self, text):
        if not self.skip: self.out.append(text)
    def handle_data(self, d): self.emit(d)
    def handle_entityref(self, n): self.emit(f'&{n};')
    def handle_charref(self, n): self.emit(f'&#{n};')
    def handle_comment(self, d): self.emit(f'<!--{d}-->')
def only(lang, html):
    p = OneLanguage(lang); p.feed(html); p.close()
    assert not p.skip, 'unclosed element in the other language'
    return ''.join(p.out)

SWITCH = '<!-- lang-switch: filled in by build.py -->'
def switch(lang):
    if lang == 'en': return '<a class="lang-btn" id="lang-btn" href="/ko.html" hreflang="ko" lang="ko">한국어</a>'
    return '<a class="lang-btn" id="lang-btn" href="/" hreflang="en" lang="en">English</a>'

# Which page to show: saved choice > ko.html stays Korean > device language.
# Coming to / from ko.html counts as choosing English even when storage is blocked.
def redirect(lang):
    pick = ('/\\/ko\\.html$/.test(document.referrer.split(/[?#]/)[0]) ? "en" : (navigator.language || "").toLowerCase().indexOf("ko") === 0 ? "ko" : "en"'
            if lang == 'en' else '"ko"')
    other, path = ('ko', '/ko.html') if lang == 'en' else ('en', '/')
    return f'''<script>
  (function () {{
    var saved = null;
    try {{ saved = localStorage.getItem("dsmith-lang"); }} catch (e) {{}}
    var lang = saved === "ko" || saved === "en" ? saved : ({pick});
    if (lang === "{other}") location.replace("{path}" + location.search + location.hash);
  }})();
</script>
'''

# 3. head: goes between <head> and <meta name="theme-color">
head_start=s.index('<head>')+len('<head>'); head_end=s.index('<meta name="theme-color"')
BASE='https://dsmith.project-hh.com/'
def head(lang):
    en = lang=='en'
    url = BASE if en else BASE+'ko.html'
    title = 'dsmith · Keep AI-written code on your design system' if en else 'dsmith · AI가 쓴 코드도 디자인 시스템 위에'
    desc = ('Open-source CLI and MCP server that turns hardcoded colors, spacing and font sizes into design tokens and keeps AI-written code on your design system.'
            if en else '하드코딩된 색, 간격, 글자 크기를 찾아 디자인 토큰으로 바꾸고, AI가 쓴 코드도 디자인 시스템을 따르게 하는 오픈소스 CLI·MCP 서버. 웹과 React Native 지원.')
    ogdesc = ('Find hardcoded style values, draft design tokens, migrate to token references, and stop AI agents from hardcoding styles. Open source CLI + MCP server.'
              if en else '하드코딩된 스타일 값을 찾고, 디자인 토큰 초안을 만들고, 토큰 참조로 옮기고, AI 에이전트가 스타일을 하드코딩하지 못하게 막습니다. 오픈소스 CLI + MCP 서버.')
    img = BASE+('preview-en.png' if en else 'preview-ko.png')
    alt = 'dsmith landing page: Keep AI-written code on your design system' if en else 'dsmith 소개 페이지: AI가 쓴 코드도 디자인 시스템 위에'
    app = {
      "@context":"https://schema.org","@type":"SoftwareApplication","name":"dsmith",
      "url":url,"description":desc,"inLanguage":"en" if en else "ko",
      "applicationCategory":"DeveloperApplication","applicationSubCategory":"Design system tooling",
      "operatingSystem":"macOS, Linux, Windows (Node.js 20 or later)",
      "offers":{"@type":"Offer","price":"0","priceCurrency":"USD"},
      "license":"https://opensource.org/licenses/MIT",
      "downloadUrl":"https://www.npmjs.com/package/dsmith",
      "installUrl":"https://www.npmjs.com/package/dsmith",
      "softwareHelp":"https://github.com/project-hh-org/dsmith#readme",
      "image":img,
      "featureList":["Audit hardcoded colors, spacing, radius and font sizes","Draft W3C design tokens, CSS variables and TypeScript constants","Migrate hardcoded values to token references, reversibly","AGENTS.md rules that keep AI coding agents on the design system","ESLint plugin and pull-request check against new hardcoded values","Read-only MCP server with six design-system tools"],
      "keywords":"design tokens, design system, hardcoded styles, AGENTS.md, MCP server, Tailwind, React Native, ESLint, AI coding agents",
      "publisher":{"@type":"Organization","name":"project-hh-org","url":"https://github.com/project-hh-org"},
      "sameAs":["https://github.com/project-hh-org/dsmith","https://www.npmjs.com/package/dsmith","https://glama.ai/mcp/servers/project-hh-org/dsmith","https://www.agensi.io/skills/dsmith-keep-ai-agents-on-your-design-system","https://m8ven.ai/mcp/project-hh-org/dsmith"]
    }
    code = {"@context":"https://schema.org","@type":"SoftwareSourceCode","name":"dsmith","codeRepository":"https://github.com/project-hh-org/dsmith","programmingLanguage":"TypeScript","runtimePlatform":"Node.js","license":"https://opensource.org/licenses/MIT","url":url}
    faq = {"@context":"https://schema.org","@type":"FAQPage","inLanguage":"en" if en else "ko","mainEntity":[{"@type":"Question","name":qe if en else qk,"acceptedAnswer":{"@type":"Answer","text":ae if en else ak}} for qe,qk,ae,ak in FAQ]}
    ld = lambda o: '<script type="application/ld+json">'+json.dumps(o, ensure_ascii=False)+'</script>'
    return f'''
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="{url}">
<link rel="alternate" hreflang="en" href="{BASE}">
<link rel="alternate" hreflang="ko" href="{BASE}ko.html">
<link rel="alternate" hreflang="x-default" href="{BASE}">
<link rel="alternate" type="text/plain" title="llms.txt" href="{BASE}llms.txt">
<meta property="og:type" content="website">
<meta property="og:site_name" content="dsmith">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{ogdesc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{img}">
<meta property="og:image:width" content="2560">
<meta property="og:image:height" content="1600">
<meta property="og:image:alt" content="{alt}">
<meta property="og:locale" content="{'en_US' if en else 'ko_KR'}">
<meta property="og:locale:alternate" content="{'ko_KR' if en else 'en_US'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{title}">
<meta name="twitter:description" content="{ogdesc}">
<meta name="twitter:image" content="{img}">
{ld(app)}
{ld(code)}
{ld(faq)}
{redirect(lang)}'''
def page(lang):
    body = only(lang, s[head_end:])
    assert body.count(SWITCH) == 1
    top = re.sub(r'<html[^>]*>', f'<html lang="{lang}">', s[:head_start], count=1)
    return top + head(lang) + body.replace(SWITCH, switch(lang))
for lang, name in (('en','index.html'), ('ko','ko.html')):
    doc = page(lang)
    open(D+name,'w',encoding='utf-8').write(doc)
    print(name, len(doc))
