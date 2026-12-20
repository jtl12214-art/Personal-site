import sharp from 'sharp';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const imgRoot = path.join(repoRoot, 'public', 'assets', 'images');
const stagingRoot = path.join(__dirname, 'staging');

const PRIORITY_FOLDERS = [
  ['home', ['Main 1P_01.png', 'Main 1P_02.png', 'Main 1P_03.png']],
  ['home', null],
  ['about', ['1P.png']],
  ['flow18', ['1P.png']],
  ['pivot27', ['1P.png']],
  ['esg', ['1P.png']],
  ['support', ['1P.png']],
  ['newsroom', null],
  ['about', null],
  ['flow18', null],
  ['pivot27', null],
  ['esg', null],
  ['support', null],
  ['common', null],
];

async function toRgbaRaw(abs) {
  return sharp(abs).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
}

function rgbaBuffersEqual(a, b) {
  return (
    a.info.width === b.info.width &&
    a.info.height === b.info.height &&
    a.info.channels === b.info.channels &&
    a.data.length === b.data.length &&
    a.data.equals(b.data)
  );
}

async function listPngs(folder, onlyFiles) {
  const dir = path.join(imgRoot, folder);
  const names = await fs.readdir(dir);
  const filtered = onlyFiles
    ? names.filter((n) => onlyFiles.includes(n))
    : names.filter((n) => n.toLowerCase().endsWith('.png'));
  return filtered.map((n) => ({
    folder,
    name: n,
    abs: path.join(dir, n),
    rel: `public/assets/images/${folder}/${n}`,
    web: `/assets/images/${folder}/${n}`,
  }));
}

async function copyToPublic(stagingAbs, publicAbs) {
  await fs.mkdir(path.dirname(publicAbs), { recursive: true });
  await fs.copyFile(stagingAbs, publicAbs);
}

async function tryOptimize(entry) {
  const origStat = await fs.stat(entry.abs);
  const origSize = origStat.size;
  const origPx = await toRgbaRaw(entry.abs);

  const dir = path.join(stagingRoot, entry.folder);
  await fs.mkdir(dir, { recursive: true });
  const base = entry.name.replace(/\.png$/i, '');
  const webpStage = path.join(dir, `${base}.webp`);
  const optPngStage = path.join(dir, `${base}.opt.png`);

  await sharp(entry.abs).webp({ lossless: true, effort: 6 }).toFile(webpStage);
  await sharp(entry.abs).png({ compressionLevel: 9, effort: 10 }).toFile(optPngStage);

  const webpStat = await fs.stat(webpStage);
  const pngStat = await fs.stat(optPngStage);
  const webpPx = await toRgbaRaw(webpStage);
  const pngPx = await toRgbaRaw(optPngStage);
  const webpOk = rgbaBuffersEqual(origPx, webpPx);
  const pngOk = rgbaBuffersEqual(origPx, pngPx);

  const candidates = [{ kind: 'keep-png', size: origSize, web: entry.web }];

  if (webpOk && webpStat.size < origSize) {
    candidates.push({
      kind: 'webp',
      size: webpStat.size,
      web: entry.web.replace(/\.png$/i, '.webp'),
      staging: webpStage,
      publicAbs: path.join(imgRoot, entry.folder, `${base}.webp`),
    });
  }
  if (pngOk && pngStat.size < origSize) {
    candidates.push({
      kind: 'opt-png',
      size: pngStat.size,
      web: entry.web.replace(/\.png$/i, '.opt.png'),
      staging: optPngStage,
      publicAbs: path.join(imgRoot, entry.folder, `${base}.opt.png`),
    });
  }

  candidates.sort((a, b) => a.size - b.size);
  const best = candidates[0];

  let chosen = 'keep-png';
  let newWeb = entry.web;
  let newSize = origSize;

  if (best.kind === 'webp' || best.kind === 'opt-png') {
    await copyToPublic(best.staging, best.publicAbs);
    chosen = best.kind;
    newWeb = best.web;
    newSize = best.size;
  }

  const reduction = origSize > 0 ? ((origSize - newSize) / origSize) * 100 : 0;

  return {
    rel: entry.rel,
    beforeBytes: origSize,
    afterBytes: newSize,
    reductionPct: Math.round(reduction * 10) / 10,
    chosen,
    webBefore: entry.web,
    webAfter: newWeb,
    webpOk,
    pngOk,
    webpBytes: webpStat.size,
    optPngBytes: pngStat.size,
    width: origPx.info.width,
    height: origPx.info.height,
    losslessVerified: chosen === 'webp' ? webpOk : chosen === 'opt-png' ? pngOk : true,
  };
}

async function main() {
  await fs.rm(stagingRoot, { recursive: true, force: true });
  const seen = new Set();
  const queue = [];
  for (const [folder, files] of PRIORITY_FOLDERS) {
    const items = await listPngs(folder, files);
    for (const item of items) {
      if (seen.has(item.abs)) continue;
      seen.add(item.abs);
      queue.push(item);
    }
  }

  const results = [];
  for (const entry of queue) {
    try {
      results.push(await tryOptimize(entry));
      process.stdout.write('.');
    } catch (err) {
      results.push({ rel: entry.rel, error: String(err) });
      process.stdout.write('x');
    }
  }
  console.log('');
  const outPath = path.join(__dirname, 'optimize-report.json');
  await fs.writeFile(outPath, JSON.stringify(results, null, 2), 'utf8');
  const applied = results.filter((r) => r.chosen && r.chosen !== 'keep-png');
  console.log(`Optimized: ${applied.length} / ${results.length}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});