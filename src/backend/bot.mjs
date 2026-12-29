import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchAllMgmData } from './mgm-client.mjs';
import { buildSnapshots } from './normalizer.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..');

async function writeJson(filePath, data) {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

async function writeText(filePath, content) {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, content, 'utf8');
}

async function resolveSvgWithFallback({ fetchedSvg, candidatePaths, label }) {
  if (typeof fetchedSvg === 'string' && fetchedSvg.includes('<svg')) {
    return fetchedSvg;
  }

  for (const candidatePath of candidatePaths) {
    try {
      const cached = await readFile(candidatePath, 'utf8');
      if (cached.includes('<svg')) {
        return cached;
      }
    } catch {
      // Sonraki yedek dosya yolunu dene
    }
  }

  throw new Error(`${label} ne MGM üzerinden çekilebildi ne de yerel önbellekte bulundu.`);
}

async function rebuildHistoryIndex(historyDir) {
  const files = await readdir(historyDir);
  const dateFiles = files
    .filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f))
    .sort((a, b) => b.localeCompare(a));

  const items = [];
  for (const file of dateFiles) {
    const raw = await readFile(path.join(historyDir, file), 'utf8');
    const parsed = JSON.parse(raw);
    items.push({
      date: parsed.date,
      generatedAt: parsed.generatedAt,
      ankaraTodayMaxLevel: parsed.ankara?.today?.maxLevel ?? 'green',
      ankaraTodayAlertCount: parsed.ankara?.today?.activeAlertCount ?? 0,
      adiyamanTodayMaxLevel: parsed.adiyaman?.today?.maxLevel ?? 'green',
      adiyamanTodayAlertCount: parsed.adiyaman?.today?.activeAlertCount ?? 0,
      turkeyTodayAlertCount: parsed.turkey?.today?.activeAlertCount ?? 0,
      turkeyAffectedProvinceCount: parsed.turkey?.today?.activeProvinces?.length ?? 0
    });
  }

  return {
    updatedAt: new Date().toISOString(),
    count: items.length,
    dates: items.map((i) => i.date),
    items
  };
}

export async function runBot() {
  console.log('[Antikor Bot] MGM MeteoUyarı verileri çekiliyor...');
  const raw = await fetchAllMgmData();
  const snapshots = buildSnapshots(raw);

  const dataLatestDir = path.join(ROOT_DIR, 'data', 'latest');
  const dataHistoryDir = path.join(ROOT_DIR, 'data', 'history');
  const dataMapsDir = path.join(ROOT_DIR, 'data', 'maps');
  const publicDataDir = path.join(ROOT_DIR, 'public', 'data');

  const [ankaraSvg, adiyamanSvg] = await Promise.all([
    resolveSvgWithFallback({
      fetchedSvg: raw.ankaraSvg,
      candidatePaths: [
        path.join(dataMapsDir, '90601.svg'),
        path.join(publicDataDir, 'maps', '90601.svg')
      ],
      label: 'Ankara SVG (90601)'
    }),
    resolveSvgWithFallback({
      fetchedSvg: raw.adiyamanSvg,
      candidatePaths: [
        path.join(dataMapsDir, '90201.svg'),
        path.join(publicDataDir, 'maps', '90201.svg')
      ],
      label: 'Adıyaman SVG (90201)'
    })
  ]);

  await Promise.all([
    writeJson(path.join(dataLatestDir, 'ankara.json'), snapshots.ankara),
    writeJson(path.join(dataLatestDir, 'adiyaman.json'), snapshots.adiyaman),
    writeJson(path.join(dataLatestDir, 'turkey.json'), snapshots.turkey),
    writeJson(path.join(dataLatestDir, 'towns.json'), snapshots.towns),
    writeJson(path.join(dataLatestDir, 'meta.json'), snapshots.meta),
    writeText(path.join(dataMapsDir, '90601.svg'), ankaraSvg),
    writeText(path.join(dataMapsDir, '90201.svg'), adiyamanSvg),

    writeJson(path.join(publicDataDir, 'ankara.json'), snapshots.ankara),
    writeJson(path.join(publicDataDir, 'adiyaman.json'), snapshots.adiyaman),
    writeJson(path.join(publicDataDir, 'turkey.json'), snapshots.turkey),
    writeJson(path.join(publicDataDir, 'towns.json'), snapshots.towns),
    writeJson(path.join(publicDataDir, 'meta.json'), snapshots.meta),
    writeText(path.join(publicDataDir, 'maps', '90601.svg'), ankaraSvg),
    writeText(path.join(publicDataDir, 'maps', '90201.svg'), adiyamanSvg),

    writeJson(
      path.join(dataHistoryDir, `${snapshots.historyEntry.date}.json`),
      snapshots.historyEntry
    )
  ]);

  const historyIndex = await rebuildHistoryIndex(dataHistoryDir);
  await Promise.all([
    writeJson(path.join(dataHistoryDir, 'index.json'), historyIndex),
    writeJson(path.join(publicDataDir, 'history-index.json'), historyIndex)
  ]);

  console.log('[Antikor Bot] Tamamlandı:', JSON.stringify(snapshots.meta, null, 2));
  return snapshots.meta;
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  runBot().catch((err) => {
    console.error('[Antikor Bot] Hata:', err);
    process.exit(1);
  });
}
