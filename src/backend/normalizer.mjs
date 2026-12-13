import {
  ALERT_LEVELS,
  ANKARA_MERKEZ_ID,
  ANKARA_PROVINCE_CODE,
  SEVERITY_KEYS,
  resolveWeather
} from './constants.mjs';

/**
 * Türkiye saat dilimine (Europe/Istanbul) göre YYYY-MM-DD tarih dizesi üretir.
 * @param {Date} [date]
 */
export function getTrDateString(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Istanbul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date);

  const get = (type) => parts.find((p) => p.type === type)?.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/**
 * MGM towns dizisini normalize eder ve hızlı erişim indeksleri döndürür.
 * @param {Array<object>} townsRaw
 */
export function normalizeTowns(townsRaw) {
  const list = townsRaw
    .filter((t) => t && Number.isFinite(Number(t.merkezId)))
    .map((t) => ({
      merkezId: Number(t.merkezId),
      ilPlaka: Number(t.ilPlaka),
      il: String(t.il ?? '').trim(),
      ilce: String(t.ilce ?? '').trim(),
      enlem: Number(t.enlem),
      boylam: Number(t.boylam)
    }))
    .sort((a, b) => a.merkezId - b.merkezId);

  const byId = new Map();
  for (const town of list) {
    byId.set(town.merkezId, town);
  }

  return { list, byId };
}

function createInitialDistrictRecord(town) {
  const green = ALERT_LEVELS.green;
  return {
    merkezId: town.merkezId,
    ilPlaka: town.ilPlaka,
    il: town.il,
    ilce: town.ilce,
    enlem: town.enlem,
    boylam: town.boylam,
    level: green.level,
    levelCode: green.code,
    levelLabel: green.label,
    colorHex: green.colorHex,
    weathers: [],
    alerts: []
  };
}

function mergeWeatherList(existing, incoming) {
  const seen = new Set(existing.map((w) => w.code));
  for (const item of incoming) {
    if (!seen.has(item.code)) {
      seen.add(item.code);
      existing.push(item);
    }
  }
}

function resolveMaxLevel(currentLevel, candidateLevel) {
  const current = ALERT_LEVELS[currentLevel] ?? ALERT_LEVELS.green;
  const candidate = ALERT_LEVELS[candidateLevel] ?? ALERT_LEVELS.green;
  return candidate.code > current.code ? candidate : current;
}

/**
 * Tek bir gün (Bugün=1 veya Yarın=2) için uyarıları normalize eder.
 * filterProvinceCode verilirse sadece o ilin tüm ilçeleri (uyarı olmasa bile yeşil olarak) döndürülür.
 */
export function buildDayPayload({
  dayNumber,
  label,
  rawAlerts,
  townsList,
  townById,
  filterProvinceCode = null
}) {
  const scopedTowns =
    filterProvinceCode !== null
      ? townsList.filter((t) => t.ilPlaka === filterProvinceCode)
      : townsList;

  const districtMap = new Map();
  for (const town of scopedTowns) {
    districtMap.set(town.merkezId, createInitialDistrictRecord(town));
  }

  const normalizedAlerts = [];

  for (const raw of rawAlerts ?? []) {
    const baseAlert = {
      id: raw._id ?? null,
      alertNo: raw.alertNo ?? null,
      begin: raw.begin ?? null,
      end: raw.end ?? null,
      levels: {}
    };

    let hasScopedHit = false;

    for (const levelKey of SEVERITY_KEYS) {
      const levelMeta = ALERT_LEVELS[levelKey];
      const townIds = Array.isArray(raw.towns?.[levelKey])
        ? raw.towns[levelKey].map(Number)
        : [];
      const weatherCodes = Array.isArray(raw.weather?.[levelKey])
        ? raw.weather[levelKey].map(String)
        : [];
      const weathers = weatherCodes.map(resolveWeather);
      const text = typeof raw.text?.[levelKey] === 'string' ? raw.text[levelKey].trim() : '';

      const scopedDistricts = [];
      for (const id of townIds) {
        const town = townById.get(id);
        if (filterProvinceCode !== null && (!town || town.ilPlaka !== filterProvinceCode)) {
          continue;
        }

        const fallbackTown = town ?? {
          merkezId: id,
          ilPlaka: null,
          il: 'Bilinmiyor',
          ilce: String(id),
          enlem: null,
          boylam: null
        };

        scopedDistricts.push({
          merkezId: fallbackTown.merkezId,
          ilPlaka: fallbackTown.ilPlaka,
          il: fallbackTown.il,
          ilce: fallbackTown.ilce
        });

        const districtRecord = districtMap.get(id);
        if (districtRecord) {
          const nextLevel = resolveMaxLevel(districtRecord.level, levelKey);
          districtRecord.level = nextLevel.level;
          districtRecord.levelCode = nextLevel.code;
          districtRecord.levelLabel = nextLevel.label;
          districtRecord.colorHex = nextLevel.colorHex;
          mergeWeatherList(districtRecord.weathers, weathers);
          districtRecord.alerts.push({
            alertNo: raw.alertNo ?? null,
            level: levelMeta.level,
            levelCode: levelMeta.code,
            levelLabel: levelMeta.label,
            colorHex: levelMeta.colorHex,
            text,
            weathers,
            begin: raw.begin ?? null,
            end: raw.end ?? null
          });
        }
      }

      if (scopedDistricts.length > 0 || (filterProvinceCode === null && (text || weathers.length > 0))) {
        if (scopedDistricts.length > 0) {
          hasScopedHit = true;
        }
        baseAlert.levels[levelKey] = {
          level: levelMeta.level,
          levelCode: levelMeta.code,
          levelLabel: levelMeta.label,
          colorHex: levelMeta.colorHex,
          text,
          weathers,
          districtCount: scopedDistricts.length,
          districts: scopedDistricts
        };
      }
    }

    if (filterProvinceCode === null || hasScopedHit) {
      normalizedAlerts.push(baseAlert);
    }
  }

  const allDistricts = Array.from(districtMap.values());
  const summaryByLevel = { green: 0, yellow: 0, orange: 0, red: 0 };
  let maxLevelMeta = ALERT_LEVELS.green;

  const provinceMap = new Map();

  for (const d of allDistricts) {
    summaryByLevel[d.level] = (summaryByLevel[d.level] ?? 0) + 1;
    maxLevelMeta = resolveMaxLevel(maxLevelMeta.level, d.level);

    if (d.ilPlaka !== null) {
      if (!provinceMap.has(d.ilPlaka)) {
        provinceMap.set(d.ilPlaka, {
          ilPlaka: d.ilPlaka,
          il: d.il,
          maxLevel: 'green',
          maxLevelCode: 0,
          maxLevelLabel: ALERT_LEVELS.green.label,
          colorHex: ALERT_LEVELS.green.colorHex,
          totalDistricts: 0,
          affectedDistrictCount: 0,
          summaryByLevel: { green: 0, yellow: 0, orange: 0, red: 0 }
        });
      }
      const p = provinceMap.get(d.ilPlaka);
      p.totalDistricts += 1;
      p.summaryByLevel[d.level] += 1;
      if (d.levelCode > 0) {
        p.affectedDistrictCount += 1;
      }
      const pMax = resolveMaxLevel(p.maxLevel, d.level);
      p.maxLevel = pMax.level;
      p.maxLevelCode = pMax.code;
      p.maxLevelLabel = pMax.label;
      p.colorHex = pMax.colorHex;
    }
  }

  const activeDistricts = allDistricts.filter((d) => d.levelCode > 0);
  const activeProvinces = Array.from(provinceMap.values())
    .filter((p) => p.maxLevelCode > 0)
    .sort((a, b) => b.maxLevelCode - a.maxLevelCode || a.ilPlaka - b.ilPlaka);

  const result = {
    day: dayNumber,
    label,
    maxLevel: maxLevelMeta.level,
    maxLevelCode: maxLevelMeta.code,
    maxLevelLabel: maxLevelMeta.label,
    colorHex: maxLevelMeta.colorHex,
    activeAlertCount: normalizedAlerts.length,
    affectedDistrictCount: activeDistricts.length,
    summaryByLevel,
    alerts: normalizedAlerts
  };

  if (filterProvinceCode !== null) {
    result.districts = allDistricts;
  } else {
    result.activeProvinces = activeProvinces;
    result.activeDistricts = activeDistricts;
  }

  return result;
}

/**
 * Tüm çıktı JSON dosyalarını tek seferde üretir.
 */
export function buildSnapshots({ todayRaw, tomorrowRaw, townsRaw, fetchedAt }) {
  const { list: townsList, byId: townById } = normalizeTowns(townsRaw);
  const trDate = getTrDateString(new Date(fetchedAt));

  const ankaraToday = buildDayPayload({
    dayNumber: 1,
    label: 'Bugün',
    rawAlerts: todayRaw,
    townsList,
    townById,
    filterProvinceCode: ANKARA_PROVINCE_CODE
  });

  const ankaraTomorrow = buildDayPayload({
    dayNumber: 2,
    label: 'Yarın',
    rawAlerts: tomorrowRaw,
    townsList,
    townById,
    filterProvinceCode: ANKARA_PROVINCE_CODE
  });

  const turkeyToday = buildDayPayload({
    dayNumber: 1,
    label: 'Bugün',
    rawAlerts: todayRaw,
    townsList,
    townById,
    filterProvinceCode: null
  });

  const turkeyTomorrow = buildDayPayload({
    dayNumber: 2,
    label: 'Yarın',
    rawAlerts: tomorrowRaw,
    townsList,
    townById,
    filterProvinceCode: null
  });

  const ankara = {
    generatedAt: fetchedAt,
    date: trDate,
    sourceUrl: 'https://www.mgm.gov.tr/meteouyari/Il.aspx?id=90601&Gun=1',
    province: {
      ilPlaka: ANKARA_PROVINCE_CODE,
      il: 'Ankara',
      merkezId: ANKARA_MERKEZ_ID,
      districtCount: ankaraToday.districts.length
    },
    today: ankaraToday,
    tomorrow: ankaraTomorrow
  };

  const turkey = {
    generatedAt: fetchedAt,
    date: trDate,
    sourceUrl: 'https://www.mgm.gov.tr/meteouyari/Turkiye.aspx',
    totalDistrictCount: townsList.length,
    today: turkeyToday,
    tomorrow: turkeyTomorrow
  };

  const towns = {
    generatedAt: fetchedAt,
    totalCount: townsList.length,
    ankaraCount: ankaraToday.districts.length,
    items: townsList
  };

  const meta = {
    generatedAt: fetchedAt,
    date: trDate,
    ankara: {
      todayMaxLevel: ankaraToday.maxLevel,
      todayActiveAlerts: ankaraToday.activeAlertCount,
      todayAffectedDistricts: ankaraToday.affectedDistrictCount,
      tomorrowMaxLevel: ankaraTomorrow.maxLevel,
      tomorrowActiveAlerts: ankaraTomorrow.activeAlertCount,
      tomorrowAffectedDistricts: ankaraTomorrow.affectedDistrictCount
    },
    turkey: {
      todayMaxLevel: turkeyToday.maxLevel,
      todayActiveAlerts: turkeyToday.activeAlertCount,
      todayAffectedProvinces: turkeyToday.activeProvinces.length,
      todayAffectedDistricts: turkeyToday.affectedDistrictCount,
      tomorrowMaxLevel: turkeyTomorrow.maxLevel,
      tomorrowActiveAlerts: turkeyTomorrow.activeAlertCount,
      tomorrowAffectedProvinces: turkeyTomorrow.activeProvinces.length,
      tomorrowAffectedDistricts: turkeyTomorrow.affectedDistrictCount
    }
  };

  const historyEntry = {
    date: trDate,
    generatedAt: fetchedAt,
    ankara: {
      today: ankaraToday,
      tomorrow: ankaraTomorrow
    },
    turkey: {
      today: turkeyToday,
      tomorrow: turkeyTomorrow
    },
    raw: {
      today: todayRaw,
      tomorrow: tomorrowRaw
    }
  };

  return { ankara, turkey, towns, meta, historyEntry };
}
