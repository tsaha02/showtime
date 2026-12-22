#!/usr/bin/env node
// Rebuild the PDF from the Markdown plan and journal. No cloud access required.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '../..');
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
function inline(text) {
  return escape(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
      return /^https?:\/\//.test(href) ? `<a href="${href}">${label}</a>` : label;
    })
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
}
function markdown(source) {
  const lines = source.split(/\r?\n/);
  const out = [];
  let paragraph = [], code = null, list = null, table = false;
  const flush = () => { if (paragraph.length) { out.push(`<p>${inline(paragraph.join(' '))}</p>`); paragraph = []; } };
  const closeList = () => { if (list) { out.push(`</${list}>`); list = null; } };
  const closeTable = () => { if (table) { out.push('</tbody></table>'); table = false; } };
  for (const line of lines) {
    if (line.startsWith('```')) {
      flush(); closeList(); closeTable();
      if (code !== null) { out.push(`<pre>${escape(code.join('\n'))}</pre>`); code = null; } else code = [];
      continue;
    }
    if (code !== null) { code.push(line); continue; }
    if (line.startsWith('|')) {
      flush(); closeList();
      if (/^\|[\s:|\-]+\|$/.test(line)) continue;
      const cells = line.replace(/^\||\|$/g, '').split('|').map(x => inline(x.trim()));
      if (!table) { out.push(`<table><thead><tr>${cells.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>`); table = true; }
      else out.push(`<tr>${cells.map(x => `<td>${x}</td>`).join('')}</tr>`);
      continue;
    }
    closeTable();
    const heading = line.match(/^(#{1,6}) (.+)$/);
    if (heading) { flush(); closeList(); const n = Math.min(heading[1].length + 1, 6); out.push(`<h${n}>${inline(heading[2])}</h${n}>`); continue; }
    if (/^---+$/.test(line)) { flush(); closeList(); out.push('<hr>'); continue; }
    const item = line.match(/^(\s*)(?:([-*])|\d+\.) (.+)$/);
    if (item) {
      flush(); const tag = item[2] ? 'ul' : 'ol';
      if (list !== tag) { closeList(); out.push(`<${tag}>`); list = tag; }
      out.push(`<li>${inline(item[3].replace(/^\[ \] /, '☐ '))}</li>`); continue;
    }
    if (!line.trim()) { flush(); closeList(); continue; }
    if (list && /^\s+/.test(line)) {
      out[out.length - 1] = out[out.length - 1].replace('</li>', ` ${inline(line.trim())}</li>`);
    } else { closeList(); paragraph.push(line.replace(/^>\s?/, '')); }
  }
  flush(); closeList(); closeTable();
  return out.join('\n');
}
(async () => {
  const plan = fs.readFileSync(path.join(root, 'devops/README.md'), 'utf8');
  const journal = fs.readFileSync(path.join(root, 'devops/JOURNAL.md'), 'utf8');
  const handoff = fs.readFileSync(path.join(root, 'devops/CONTINUE.md'), 'utf8');
  const chrome = process.env.SHOWTIME_CHROME_PATH || (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : undefined);
  const browser = await chromium.launch({ headless: true, ...(chrome && fs.existsSync(chrome) ? { executablePath: chrome } : {}) });
  try {
    const page = await browser.newPage();
    await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><title>ShowTime DevOps Learning Plan — Revision 1.6</title><style>
      @page { size: A4 landscape; margin: 17mm 15mm 18mm; }
      * { box-sizing: border-box; } body { font: 10pt/1.48 Arial, sans-serif; color: #233247; margin: 0; }
      h1,h2,h3,h4 { color: #123e50; line-height: 1.2; break-after: avoid; }
      h2 { font-size: 22pt; border-bottom: 2px solid #16867e; padding-bottom: 8px; }
      h3 { font-size: 17pt; margin-top: 26px; } h4 { font-size: 13pt; margin-top: 18px; }
      p { margin: 9px 0; orphans: 3; widows: 3; } a { color: #06776f; text-decoration: none; overflow-wrap: anywhere; }
      ul,ol { padding-left: 22px; } li { margin: 5px 0; } strong { color: #123e50; }
      code { font: 9pt 'Courier New', monospace; overflow-wrap: anywhere; background: #edf3f5; }
      pre { font: 7.1pt/1.38 'Courier New', monospace; padding: 12px; background: #edf3f5; border-left: 3px solid #16867e; white-space: pre-wrap; overflow-wrap: anywhere; break-inside: avoid; }
      table { width: 100%; border-collapse: collapse; font-size: 9pt; margin: 12px 0; table-layout: fixed; }
      th,td { border: 1px solid #cfdbdf; padding: 7px; text-align: left; vertical-align: top; overflow-wrap: anywhere; }
      th { background: #123e50; color: white; } tr { break-inside: avoid; } thead { display: table-header-group; }
      hr { border: 0; border-top: 1px solid #d4e0e4; margin: 20px 0; }
      .cover { break-after: page; padding: 32mm 18mm; } .cover h1 { font-size: 36pt; max-width: 680px; }
      .cover .eyebrow { letter-spacing: 3px; color: #16867e; font-weight: bold; }
      .cover p { font-size: 15pt; max-width: 640px; } .appendix { break-before: page; }
    </style></head><body><section class="cover"><div class="eyebrow">SHOWTIME • DEVOPS LEARNING PLAN</div><h1>Moving ShowTime<br>to Google Cloud</h1><p>Learn Docker, CI/CD, Kubernetes, Terraform, and operations by working on a real booking application.</p><p>Revision 1.6 · 22 December 2026</p><p>Complete master plan and working journal.<br>Phase 5 deployment checkpoint: Vercel customer/admin flows reported working. Remaining acceptance deferred for full mobile development; Phase 5 remains open.</p></section>${markdown(plan)}<section class="appendix"><h1>Appendix: working journal</h1>${markdown(journal)}</section><section class="appendix"><h1>Appendix: resume in a new chat</h1>${markdown(handoff)}</section></body></html>`, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.pdf({ path: path.join(root, 'devops/ShowTime-DevOps-Learning-Plan.pdf'), printBackground: true, preferCSSPageSize: true, displayHeaderFooter: true,
      headerTemplate: '<div style="font:8px Arial;color:#58717a;width:100%;padding:0 15mm">ShowTime → Google Cloud | DevOps Learning Plan · Revision 1.6</div>',
      footerTemplate: '<div style="font:8px Arial;color:#58717a;width:100%;padding:0 15mm;text-align:right">Page <span class="pageNumber"></span> of <span class="totalPages"></span></div>' });
    console.log('Generated devops/ShowTime-DevOps-Learning-Plan.pdf');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
