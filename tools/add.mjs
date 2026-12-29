// 최종본 HTML 1개를 등록한다.
//   node tools/add.mjs <html 경로> --title "제목" --project 블로그페이 --version v1.0 [--date 2026.12.29] [--slug 영문-slug]
// 같은 slug면 같은 문서로 보고 버전을 추가한다. 같은 slug + version이면 파일을 덮어쓰고 공유일을 갱신한다(링크는 유지).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const P = (...a) => path.join(ROOT, ...a);
const fail = (m) => { console.error('✖ ' + m); process.exit(1); };

const args = process.argv.slice(2);
const src = args.find((a, i) => !a.startsWith('--') && !(args[i - 1] || '').startsWith('--'));
const opt = (k) => { const i = args.indexOf('--' + k); return i > -1 ? args[i + 1] : undefined; };
if (!src || !fs.existsSync(src)) fail('사용법: node tools/add.mjs <html 경로> --title "제목" --project 블로그페이 --version v1.0');
const title = opt('title') || fail('--title 이 필요합니다');
const version = opt('version') || fail('--version 이 필요합니다 (예: v1.0)');
const project = opt('project') || '';
const d = new Date(Date.now() + 9 * 3600e3);
const date = opt('date') || `${d.getUTCFullYear()}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${String(d.getUTCDate()).padStart(2, '0')}`;
const slug = opt('slug') || path.basename(src, '.html').replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase();
if (!slug) fail('--slug 을 영문으로 지정해 주세요');

let html = fs.readFileSync(src, 'utf8');
// 단일 파일 검사 — 외부 CSS·스크립트 링크가 있으면 공유본이 깨진다
const ext = [...html.matchAll(/<link[^>]+rel=["']stylesheet["'][^>]*href=["']([^"']+)["']/gi)].map((m) => m[1]).filter((u) => !u.startsWith('data:'));
if (ext.length) {
  const cssLink = ext.find((u) => /doc\.css$/.test(u));
  if (cssLink && ext.length === 1) {
    // 작성자가 보던 그대로 내장한다 — 문서가 링크한 doc.css(원본 저장소의 최신 파일)를 쓴다
    const linked = path.resolve(path.dirname(path.resolve(src)), cssLink);
    const css = fs.existsSync(linked) ? fs.readFileSync(linked, 'utf8') : fail('문서가 링크한 doc.css를 찾을 수 없습니다: ' + linked);
    if (css !== fs.readFileSync(P('src', 'doc.css'), 'utf8')) console.warn('⚠ 이 저장소의 src/doc.css가 원본과 다릅니다. 문서는 원본 CSS로 내장했지만 인덱스는 이 저장소 것을 씁니다 — 원본 src/doc.css를 복사해 맞추세요.');
    html = html.replace(/<link[^>]+rel=["']stylesheet["'][^>]*doc\.css["'][^>]*>/i, () => '<style>\n' + css + '\n</style>');
    console.log('· doc.css 링크를 내장 스타일로 바꿨습니다');
  } else fail('외부 스타일 링크가 있어 단일 파일이 아닙니다: ' + ext.join(', '));
}
const extScripts = [...html.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)].map((m) => m[1]).filter((u) => !u.startsWith('data:'));
if (extScripts.length) console.warn('⚠ 외부 스크립트 참조가 있습니다(공유 환경에서 동작 확인 필요): ' + extScripts.join(', '));
if (!/<meta[^>]+name=["']robots["']/i.test(html)) html = html.replace(/<\/head>/i, '<meta name="robots" content="noindex, nofollow">\n</head>');

const file = `docs/${slug}/${slug}_${version}.html`;
fs.mkdirSync(P('docs', slug), { recursive: true });
fs.writeFileSync(P(file), html);

const jf = P('docs.json');
const db = JSON.parse(fs.readFileSync(jf, 'utf8'));
let doc = db.docs.find((x) => x.slug === slug);
if (!doc) { doc = { no: Math.max(0, ...db.docs.map((x) => x.no || 0)) + 1, slug, title, project, versions: [] }; db.docs.push(doc); }
doc.title = title; if (project) doc.project = project;
const vi = doc.versions.findIndex((v) => v.version === version);
const entry = { version, sharedAt: date, file };
if (vi > -1) doc.versions[vi] = entry; else doc.versions.push(entry);
fs.writeFileSync(jf, JSON.stringify(db, null, 2) + '\n');
const i = vi;
console.log(`✔ ${i > -1 ? '갱신' : '등록'}: ${file} (${(html.length / 1024 / 1024).toFixed(1)}MB)`);
execFileSync('node', [P('tools', 'build.mjs')], { stdio: 'inherit' });
