// 공유용 인덱스 빌드 (외부 패키지 없음, Node 18+)
//   node tools/build.mjs        → docs.json + site.json 으로 index.html 생성
// 문서 등록은 tools/add.mjs 를 쓴다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lintCss } from './lint-css.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const P = (...a) => path.join(ROOT, ...a);
const read = (p) => fs.readFileSync(p, 'utf8');
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fail = (m) => { console.error('✖ ' + m); process.exit(1); };
const iconUri = (f) => 'data:image/png;base64,' + fs.readFileSync(P('src', 'icons', f)).toString('base64');
const iconLinks = () => [
  `<link rel="icon" type="image/png" sizes="32x32" href="${iconUri('icon-32.png')}">`,
  `<link rel="icon" type="image/png" sizes="192x192" href="${iconUri('icon-192.png')}">`,
  `<link rel="apple-touch-icon" sizes="180x180" href="${iconUri('apple-touch-180.png')}">`,
].join('\n');

const css = read(P('src', 'doc.css')) + '\n' + read(P('src', 'share.css'));
const errs = lintCss(css);
if (errs.length) { errs.forEach((e) => console.error('✖ ' + e)); fail('CSS 규격 위반'); }

const site = JSON.parse(read(P('site.json')));
const { docs } = JSON.parse(read(P('docs.json')));
const tones = Object.fromEntries((site.projects || []).map((p) => [p.name, p.tone]));
const projectTag = (n) => n ? `<span class="tag tone-${esc(tones[n] || 'mute')}">${esc(n)}</span>` : '<span class="mute">-</span>';

// 등록된 파일이 실제로 있는지 확인
for (const d of docs) for (const v of d.versions) if (!fs.existsSync(P(v.file))) fail(`docs.json의 파일이 없습니다: ${v.file}`);

// 버전은 최신이 위, 문서는 최근 공유일이 위
const vkey = (v) => String(v.version).replace(/^v/i, '').split('.').map((n) => String(n).padStart(4, '0')).join('.');
const latest = (d) => d.versions.map((v) => v.sharedAt).sort().pop() || '';
const sorted = docs.map((d, i) => ({ ...d, _i: i, versions: [...d.versions].sort((x, y) => vkey(y).localeCompare(vkey(x))) }))
  .sort((a, b) => latest(b).localeCompare(latest(a)) || b._i - a._i);

const rows = sorted.map((d) => {
  const q = esc([d.no, d.title, d.project, ...d.versions.map((v) => v.version)].join(' ')).toLowerCase();
  const vlist = d.versions.map((v) => `<li class="ver-row"><span class="tag tone-ink">${esc(v.version)}</span><span class="ver-date">${esc(v.sharedAt || '-')}</span><a class="btn" href="${esc(v.file)}" target="_blank" rel="noopener noreferrer">열기</a><a class="btn" href="${esc(v.file)}" download="${esc(`${d.title}_${v.version}.html`)}">다운로드</a><button class="btn" type="button" data-copy="${esc(v.file)}">복사</button></li>`).join('');
  return `<tr data-project="${esc(d.project || '')}" data-q="${q}">
  <td class="nowrap"><div class="cell-first">${esc(d.no ?? '-')}</div></td>
  <td><div class="cell-first">${projectTag(d.project)}</div></td>
  <td><div class="cell-first"><strong>${esc(d.title)}</strong></div></td>
  <td><ul class="ver-list">${vlist}</ul></td></tr>`;
});

const used = [...new Set(docs.map((d) => d.project).filter(Boolean))];
const projectNames = [...(site.projects || []).map((p) => p.name).filter((n) => used.includes(n)), ...used.filter((n) => !tones[n])];
const chip = (v, label, on) => `<button class="fchip${on ? ' active' : ''}" type="button" data-value="${esc(v)}" aria-pressed="${on}">${esc(label)}</button>`;
const filters = `<div class="filters">
  ${projectNames.length ? `<div class="filter-row"><span class="filter-label">프로젝트</span><div class="chips">${chip('', '전체', true)}${projectNames.map((n) => chip(n, n, false)).join('')}</div></div>` : ''}
  <div class="filter-row"><span class="filter-label">검색</span><div class="chips"><input class="search" type="search" placeholder="번호·제목 검색" autocomplete="off"><span class="mute result-count"></span></div></div>
</div>`;
const table = `<div class="table-wrap"><table class="share-table">
<colgroup><col class="w-xs"><col class="w-md"><col class="w-fluid"><col class="w-xl"></colgroup>
<thead><tr><th>번호</th><th>프로젝트</th><th>제목</th><th>버전 · 공유일</th></tr></thead>
<tbody>${rows.join('\n') || '<tr><td colspan="4" class="mute">공유 중인 문서가 없습니다.</td></tr>'}<tr class="empty-row" hidden><td colspan="4" class="mute">조건에 맞는 문서가 없습니다.</td></tr></tbody></table></div>`;

const updated = (sorted[0] && latest(sorted[0])) || new Date().toISOString().slice(0, 10).replace(/-/g, '.');
const html = read(P('src', 'index-frame.html'))
  .replace('{{ICONS}}', () => iconLinks())
  .replace(/\{\{TITLE\}\}/g, () => esc(site.title))
  .replace('{{DESC}}', () => (site.description ? `<p class="meta">${esc(site.description)}</p>` : ''))
  .replace('{{UPDATED}}', () => esc(updated))
  .replace('{{FILTERS}}', () => filters)
  .replace('{{TABLE}}', () => table)
  .replace('{{CSS}}', () => css);
fs.writeFileSync(P('index.html'), html);
console.log(`✔ index.html 생성 (문서 ${docs.length}건)`);
