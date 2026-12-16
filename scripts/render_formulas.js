#!/usr/bin/env node
/**
 * Offline TeX -> SVG formula renderer for generated handouts.
 *
 * Usage:
 *   node render_formulas.js <html-file> [--check]
 *
 * Converts \(...\) and \[...\] in the HTML body into inline SVG using
 * mathjax-full. Skips <script> and <style> blocks. Idempotent: safe to run
 * multiple times (already-rendered formulas are left untouched).
 *
 * mathjax-full is installed on first run into a temp cache directory
 * (override with MATHJAX_DIR). Run with --check to only validate delimiters.
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const {execFileSync} = require('child_process');

const args = process.argv.slice(2);
const checkOnly = args.includes('--check');
const htmlPath = args.find(a => !a.startsWith('--'));
if (!htmlPath) {
  console.error('Usage: node render_formulas.js <html-file> [--check]');
  process.exit(2);
}
if (!fs.existsSync(htmlPath)) {
  console.error('File not found: ' + htmlPath);
  process.exit(2);
}

let html = fs.readFileSync(htmlPath, 'utf8');

// ---- delimiter validation ----
function validate(source) {
  const bodyStart = source.indexOf('<body');
  const body = bodyStart === -1 ? source : source.slice(bodyStart);
  let inline = 0, display = 0, unclosed = 0;
  let i = 0;
  while (i < body.length) {
    if (body[i] === '\\') {
      const c = body[i + 1];
      if (c === '(' || c === '[') {
        const close = c === '(' ? ')' : ']';
        let j = i + 2, found = -1;
        while (j < body.length) {
          if (body[j] === '\\') {
            let k = j;
            while (k < body.length && body[k] === '\\') k++;
            if ((k - j) % 2 === 1 && body[k] === close) { found = j; break; }
            j = k;
          } else j++;
        }
        if (found === -1) unclosed++;
        else if (c === '(') inline++; else display++;
        i = found === -1 ? i + 2 : found + 2;
        continue;
      }
      i += 2;
      continue;
    }
    i++;
  }
  return {inline, display, unclosed};
}

const before = validate(html);
console.log('delimiters: inline=' + before.inline + ' display=' + before.display +
            ' unclosed=' + before.unclosed);
if (before.unclosed > 0) {
  console.error('ERROR: unclosed formula delimiter(s). Fix before rendering.');
  process.exit(1);
}
if (checkOnly) {
  console.log('check only, no changes written.');
  process.exit(0);
}
if (before.inline === 0 && before.display === 0) {
  console.log('no formulas to render; file unchanged.');
  process.exit(0);
}

// ---- locate / install mathjax-full ----
function locateMathJax() {
  const candidates = [];
  if (process.env.MATHJAX_DIR) candidates.push(process.env.MATHJAX_DIR);
  candidates.push(path.join(__dirname, 'node_modules'));
  candidates.push(path.join(os.tmpdir(), 'workbuddy-mathjax-render'));
  for (const dir of candidates) {
    const entry = path.join(dir, 'node_modules', 'mathjax-full', 'js', 'mathjax.js');
    if (fs.existsSync(entry)) return dir;
  }
  const cacheDir = candidates[candidates.length - 1];
  fs.mkdirSync(cacheDir, {recursive: true});
  console.log('Installing mathjax-full into ' + cacheDir + ' ...');
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  execFileSync(npmCmd, ['install', 'mathjax-full@3.2.2', '--no-audit', '--no-fund', '--silent'],
    {cwd: cacheDir, stdio: 'inherit', shell: process.platform === 'win32'});
  return cacheDir;
}
const mjDir = locateMathJax();
const base = path.join(mjDir, 'node_modules', 'mathjax-full', 'js');
const {mathjax} = require(path.join(base, 'mathjax.js'));
const {TeX} = require(path.join(base, 'input', 'tex.js'));
const {SVG} = require(path.join(base, 'output', 'svg.js'));
const {liteAdaptor} = require(path.join(base, 'adaptors', 'liteAdaptor.js'));
const {RegisterHTMLHandler} = require(path.join(base, 'handlers', 'html.js'));
const {AllPackages} = require(path.join(base, 'input', 'tex', 'AllPackages.js'));

const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);
const tex = new TeX({packages: AllPackages, processEscapes: true});
const svg = new SVG({fontCache: 'none'});
const doc = mathjax.document('', {InputJax: tex, OutputJax: svg});

function decodeEntities(s) {
  return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ')
          .replace(/&amp;/g, '&');
}
function renderTex(raw, display) {
  return adaptor.outerHTML(doc.convert(decodeEntities(raw), {display}));
}

// ---- split head / body, skip script and style ----
const bodyStart = html.indexOf('<body');
const head = html.slice(0, bodyStart);
let body = html.slice(bodyStart);
const parts = [];
let pos = 0;
const re = /<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>/g;
let m;
while ((m = re.exec(body)) !== null) {
  if (m.index > pos) parts.push({text: body.slice(pos, m.index), skip: false});
  parts.push({text: m[0], skip: true});
  pos = m.index + m[0].length;
}
if (pos < body.length) parts.push({text: body.slice(pos), skip: false});

let renderedInline = 0, renderedDisplay = 0, errors = [];
function processSegment(seg) {
  let out = '', i = 0;
  while (i < seg.length) {
    if (seg[i] === '\\') {
      const c = seg[i + 1];
      if (c === '(' || c === '[') {
        const close = c === '(' ? ')' : ']';
        const display = c === '[';
        let j = i + 2, found = -1;
        while (j < seg.length) {
          if (seg[j] === '\\') {
            let k = j;
            while (k < seg.length && seg[k] === '\\') k++;
            if ((k - j) % 2 === 1 && seg[k] === close) { found = j; break; }
            j = k;
          } else j++;
        }
        if (found === -1) { out += seg.slice(i, i + 2); i += 2; continue; }
        const raw = seg.slice(i + 2, found);
        try {
          out += renderTex(raw, display);
          if (display) renderedDisplay++; else renderedInline++;
        } catch (e) {
          errors.push(raw.slice(0, 60) + ' :: ' + e.message);
          out += seg.slice(i, found + 2);
        }
        i = found + 2;
        continue;
      }
      out += seg.slice(i, i + 2);
      i += 2;
      continue;
    }
    out += seg[i];
    i++;
  }
  return out;
}
let newBody = '';
for (const p of parts) newBody += p.skip ? p.text : processSegment(p.text);

// remove client-side MathJax loader if the source still has one
let newHead = head
  .replace(/<script>\s*window\.MathJax[\s\S]*?<\/script>\s*/, '')
  .replace(/<script[^>]*mathjax[^>]*\.js[^>]*><\/script>\s*/i, '');
if (!newHead.includes('mjx-container[jax="SVG"]')) {
  newHead = newHead.replace('</style>',
    '  mjx-container[jax="SVG"]{vertical-align:middle}\n' +
    '  mjx-container[jax="SVG"][display]{display:block;margin:6px 0}\n</style>');
}

fs.writeFileSync(htmlPath, newHead + newBody, 'utf8');
const after = validate(fs.readFileSync(htmlPath, 'utf8'));
console.log('rendered: inline=' + renderedInline + ' display=' + renderedDisplay +
            ' errors=' + errors.length);
console.log('remaining delimiters: inline=' + after.inline + ' display=' + after.display);
errors.slice(0, 20).forEach(e => console.log('  ERROR ' + e));
console.log('done: ' + htmlPath);
