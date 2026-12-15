#!/usr/bin/env node
// motion-forge renderer: film page (HTML) -> frames in headless Chromium -> ffmpeg -> MP4.
//   node render.mjs <project>/scenes/film.html --out <project>/out/film-v1.mp4 [--audio mix.wav] [--from 0 --to 12.5]
//        [--workers 4] [--preview] [--frames 0,45,300 --png-dir dir]
//   node render.mjs serve <project>   # render queue for sandboxed agents (see SKILL.md "Sandboxed agents")
// Pages are served over http: /engine/... = this folder, /project/... = the project folder (parent of scenes/).
import http from 'node:http';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ENGINE = path.dirname(fileURLToPath(import.meta.url));
const FX = [path.join(ENGINE, '..', 'effects'), path.join(process.env.MOTION_FORGE_HOME || path.join(os.homedir(), '.motion-forge'), 'effects')];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.otf': 'font/otf',
  '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.hdr': 'application/octet-stream', '.mp4': 'video/mp4' };

export function findChromium() {
  const cands = [process.env.MF_CHROMIUM];
  try { cands.push(chromium.executablePath()); } catch {}
  const roots = [path.join(os.homedir(), '.cache/ms-playwright'), path.join(os.homedir(), 'Library/Caches/ms-playwright'), path.join(process.env.LOCALAPPDATA || '', 'ms-playwright')];
  for (const r of roots) {
    if (!fs.existsSync(r)) continue;
    for (const d of fs.readdirSync(r).sort().reverse()) {
      if (d.startsWith('chromium_headless_shell-')) cands.push(...['chrome-headless-shell-linux64/chrome-headless-shell', 'chrome-headless-shell-mac-arm64/chrome-headless-shell', 'chrome-headless-shell-mac-x64/chrome-headless-shell', 'chrome-headless-shell-win64/chrome-headless-shell.exe'].map(p => path.join(r, d, p)));
      if (d.startsWith('chromium-')) cands.push(...['chrome-linux64/chrome', 'chrome-linux/chrome', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-win/chrome.exe', 'chrome-win64/chrome.exe'].map(p => path.join(r, d, p)));
    }
  }
  cands.push('/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe');
  const hit = cands.find(p => p && fs.existsSync(p));
  if (!hit) throw new Error('Chromium not found. Run: npx playwright-core install chromium-headless-shell  (inside the engine folder), or set MF_CHROMIUM');
  return hit;
}

function serve(projectDir) {
  const srv = http.createServer((req, res) => {
    let u; try { u = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400); return res.end('bad url'); }
    let [root, rest] = u.startsWith('/engine/fx/') ? [FX[0], u.slice(11)] : u.startsWith('/engine/') ? [ENGINE, u.slice(8)] : u.startsWith('/project/') ? [projectDir, u.slice(9)] : [null];
    if (root === FX[0] && !fs.existsSync(path.resolve(root, rest))) root = FX[1]; // user effects in ~/.motion-forge/effects
    const file = root && path.resolve(root, rest);
    const rel = file && path.relative(path.resolve(root), file);
    if (!file || rel.startsWith('..') || path.isAbsolute(rel) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('404 ' + u); }
    res.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'access-control-allow-origin': '*' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(ok => srv.listen(0, '127.0.0.1', () => ok(srv)));
}

async function openPage(browser, url, logs) {
  const page = await browser.newPage({ viewport: { width: 400, height: 700 } });
  page.on('pageerror', e => logs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'log') logs.push(m.type() + ': ' + m.text()); });
  const res = await page.goto(url);
  if (!res || !res.ok()) throw new Error(`film page not found (${res && res.status()}): ${url}`);
  await page.waitForFunction(() => window.__MF, null, { timeout: 60000 }).catch(() => { throw new Error('the page never called MF.film(): ' + (logs.join(' | ') || 'no console output')); });
  await page.evaluate(() => window.__MF.ready);
  return page;
}
const grab = (page, i, type) => page.evaluate(async ([i, type]) => {
  const c = await window.__MF.frame(i); const blob = await new Promise(r => c.toBlob(r, type, 0.92));
  const b = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let k = 0; k < b.length; k += 0x8000) s += String.fromCharCode(...b.subarray(k, k + 0x8000)); return btoa(s);
}, [i, type]);

function ffmpeg(args) {
  const p = spawn('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((ok, no) => p.on('close', c => c ? no(new Error('ffmpeg exit ' + c)) : ok()));
  return { stdin: p.stdin, done };
}

export async function render(o) {
  const html = path.resolve(o.html), projectDir = path.resolve(o.project || path.dirname(path.dirname(html)));
  const srv = await serve(projectDir), port = srv.address().port;
  const url = `http://127.0.0.1:${port}/project/${path.relative(projectDir, html).split(path.sep).join('/')}`;
  const browser = await chromium.launch({ executablePath: findChromium(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'] });
  const logs = [];
  let tmp;
  try {
    const probe = await openPage(browser, url, logs), meta = await probe.evaluate(() => window.__MF.meta); await probe.close();
    const fps = meta.fps, all = meta.frames;
    if (o.frames) { // still frames for checks
      fs.mkdirSync(o.pngDir, { recursive: true }); const page = await openPage(browser, url, logs);
      for (const f of o.frames) fs.writeFileSync(path.join(o.pngDir, `${f}.png`), Buffer.from(await grab(page, f, 'image/png'), 'base64'));
      return { meta, logs, pngDir: o.pngDir };
    }
    const a = Math.max(0, Math.round((o.from ?? 0) * fps)), b = Math.min(all, o.to != null ? Math.round(o.to * fps) : all);
    if (b <= a) throw new Error(`empty frame range: from ${a} to ${b} (film has ${all} frames)`);
    const cap = +process.env.MF_MAX_WORKERS || 6;  // lower it on laptops or when several renders run at once
    const n = b - a, W = Math.max(1, Math.min(o.workers || Math.max(1, Math.min(cap, os.cpus().length >> 1)), cap, Math.ceil(n / 30)));
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mf-')); // Chromium JPEGs are full-range BT.601; deliver limited-range BT.709 with tags, or players and Instagram shift the colours.
    const tags = ['-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709'];
    const scale = ['-vf', (o.preview ? 'scale=540:-2,' : '') + 'scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p', ...tags];
    const enc = o.preview ? ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28'] : ['-c:v', 'libx264', '-preset', 'medium', '-crf', '16'];
    const t0 = Date.now(); let doneFrames = 0;
    await Promise.all(Array.from({ length: W }, async (_, w) => {
      const s = a + Math.floor(n * w / W), e = a + Math.floor(n * (w + 1) / W); if (e <= s) return;
      const page = await openPage(browser, url, logs);
      const ff = ffmpeg(['-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', ...scale, ...enc, '-r', String(fps), path.join(tmp, `part${w}.mp4`)]);
      for (let i = s; i < e; i++) {
        const buf = Buffer.from(await grab(page, i, 'image/jpeg'), 'base64');
        if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
        if (++doneFrames % 60 === 0) process.stderr.write(`  ${doneFrames}/${n} frames, ${((Date.now() - t0) / 1000).toFixed(0)} s\n`);
      }
      ff.stdin.end(); await ff.done; await page.close();
    }));
    const list = path.join(tmp, 'list.txt'); fs.writeFileSync(list, Array.from({ length: W }, (_, w) => `file '${path.join(tmp, `part${w}.mp4`)}'`).filter((_, w) => fs.existsSync(path.join(tmp, `part${w}.mp4`))).join('\n'));
    fs.mkdirSync(path.dirname(path.resolve(o.out)), { recursive: true });
    const audio = o.audio ? ['-ss', String(a / fps), '-t', String(n / fps), '-i', o.audio] : [];
    const mux = ffmpeg(['-f', 'concat', '-safe', '0', '-i', list, ...audio, '-map', '0:v', ...(o.audio ? ['-map', '1:a', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000'] : []),
      '-c:v', 'copy', '-bsf:v', 'h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0', ...tags, '-movflags', '+faststart', '-t', String(n / fps), path.resolve(o.out)]);
    mux.stdin.end(); await mux.done; fs.rmSync(tmp, { recursive: true, force: true });
    return { meta, logs, out: o.out, seconds: (Date.now() - t0) / 1000, frames: n };
  } finally { await browser.close(); srv.close(); if (tmp) fs.rmSync(tmp, { recursive: true, force: true }); }
}

// queue mode: a sandboxed agent writes <project>/.mf-queue/<name>.json = {args: [...render.mjs args]}; we run it outside the sandbox.
async function queue(projectDir) {
  const q = path.join(path.resolve(projectDir), '.mf-queue'); fs.mkdirSync(q, { recursive: true });
  console.log('motion-forge render service watching', q);
  const beat = () => fs.writeFileSync(path.join(q, '.alive'), String(Date.now()));  // heartbeat: mf.py render sends jobs here while it is fresh
  beat(); setInterval(beat, 2000);  // keeps beating during long renders
  const root = path.resolve(projectDir);
  const inside = p => { const r = path.relative(root, path.resolve(root, p)); return !r.startsWith('..') && !path.isAbsolute(r); };
  for (;;) {
    for (const f of fs.readdirSync(q).filter(n => n.endsWith('.json'))) {
      const job = path.join(q, f), busy = job + '.running';
      try {
        fs.renameSync(job, busy);
        const o = parse(JSON.parse(fs.readFileSync(busy, 'utf8')).args.map(String));
        if (o.project) throw new Error('--project is not allowed in queued jobs');
        for (const k of ['html', 'out', 'pngDir', 'audio']) if (o[k]) { if (!inside(o[k])) throw new Error('paths must stay inside the project'); o[k] = path.resolve(root, o[k]); }
        const r = await render(o); fs.writeFileSync(job.replace(/\.json$/, '.done'), JSON.stringify(r, null, 1)); console.log('done', f);
      } catch (e) { fs.writeFileSync(job.replace(/\.json$/, '.error'), String(e.stack || e)); console.log('error', f, e.message); }
      fs.rmSync(busy, { force: true });
    }
    await new Promise(r => setTimeout(r, 1000));
  }
}

function parse(argv) {
  const o = { html: argv[0] };
  for (let i = 1; i < argv.length; i++) {
    const k = argv[i], v = argv[i + 1];
    if (k === '--out') o.out = v, i++; else if (k === '--audio') o.audio = v, i++; else if (k === '--from') o.from = +v, i++;
    else if (k === '--to') o.to = +v, i++; else if (k === '--workers') o.workers = +v, i++; else if (k === '--preview') o.preview = true;
    else if (k === '--project') o.project = v, i++; else if (k === '--frames') o.frames = v.split(',').map(Number), i++;
    else if (k === '--png-dir') o.pngDir = v, i++; else throw new Error('unknown arg ' + k);
  }
  if (!o.out && !o.frames) throw new Error('need --out or --frames');
  if (o.frames && !o.pngDir) o.pngDir = path.join(path.dirname(path.dirname(path.resolve(o.html))), 'out', 'frames');
  return o;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  if (!argv.length || argv[0] === '-h' || argv[0] === '--help') { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 7).join('\n')); process.exit(0); }
  (argv[0] === 'serve' ? queue(argv[1] || '.') : render(parse(argv)).then(r => { console.log(JSON.stringify({ ...r, logs: r.logs.slice(0, 20) }, null, 1)); if (r.logs.some(l => l.startsWith('pageerror'))) process.exitCode = 2; }))
    .catch(e => { console.error(e.message); process.exit(1); });
}
