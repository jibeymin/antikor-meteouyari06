import { PROVINCES } from "../constants/provinces.js";
import { getWarningLevel } from "../constants/warningLevels.js";
import { normalizeSearch } from "./formatters.js";

function findProvince(record) {
  const plate = Number(record?.ilPlaka);

  const byPlate = PROVINCES.find((province) => province.ilPlaka === plate);

  const name = normalizeSearch(record?.il ?? "");

  const byName = name
    ? PROVINCES.find((province) => normalizeSearch(province.il) === name)
    : null;

  if (byPlate && byName && byPlate.ilPlaka !== byName.ilPlaka) {
    return null;
  }

  return byPlate ?? byName ?? null;
}

export function normalizeTurkeyData(data, selectedDay = 1) {
  const day = selectedDay === 1 ? data?.today : data?.tomorrow;

  if (!day) {
    throw new Error("Seçilen güne ait Türkiye verisi bulunamadı.");
  }

  const provinceRows = Array.isArray(day.provinces) ? day.provinces : [];

  const alertRows = Array.isArray(day.alerts)
    ? day.alerts
    : Array.isArray(day.warnings)
      ? day.warnings
      : Array.isArray(day)
        ? day
        : [];

  const hasSupportedSchema =
    Array.isArray(day.provinces) ||
    Array.isArray(day.alerts) ||
    Array.isArray(day.warnings) ||
    Array.isArray(day);

  if (!hasSupportedSchema) {
    throw new Error("Türkiye JSON veri yapısı desteklenmiyor.");
  }

  const provinceMap = new Map(
    PROVINCES.map((province) => [
      province.ilPlaka,
      {
        ...province,
        level: "unknown",
        alerts: [],
        weathers: [],
      },
    ]),
  );

  function updateLevel(province, value, allowGreen) {
    const incoming = getWarningLevel(value);
    const current = getWarningLevel(province.level);

    if (incoming.code === null) {
      return;
    }

    if (incoming.key === "green" && !allowGreen) {
      return;
    }

    if (incoming.code > (current.code ?? -1)) {
      province.level = incoming.key;
    }
  }

  function addWeather(province, weather) {
    if (typeof weather === "string" && weather.trim()) {
      province.weathers.push(weather);
    }
  }

  function addAlert(province, alert) {
    if (!alert || typeof alert !== "object") {
      return;
    }

    const duplicate = province.alerts.some(
      (existing) => JSON.stringify(existing) === JSON.stringify(alert),
    );

    if (!duplicate) {
      province.alerts.push(alert);
    }

    updateLevel(province, alert.level, false);
    addWeather(province, alert.weather);

    if (Array.isArray(alert.weathers)) {
      alert.weathers.forEach((weather) => addWeather(province, weather));
    }
  }

  provinceRows.forEach((record) => {
    const match = findProvince(record);

    if (!match) return;

    const province = provinceMap.get(match.ilPlaka);

    updateLevel(province, record.maxLevel ?? record.level, true);

    if (Array.isArray(record.weathers)) {
      record.weathers.forEach((weather) => addWeather(province, weather));
    }

    if (Array.isArray(record.alerts)) {
      record.alerts.forEach((alert) => addAlert(province, alert));
    }
  });

  alertRows.forEach((record) => {
    const match = findProvince(record);

    if (!match) return;

    const province = provinceMap.get(match.ilPlaka);

    updateLevel(province, record.maxLevel ?? record.level, false);

    if (Array.isArray(record.alerts)) {
      record.alerts.forEach((alert) => addAlert(province, alert));
    } else {
      addAlert(province, record);
    }
  });

  return [...provinceMap.values()].map((province) => ({
    ...province,

    weathers: [...new Set(province.weathers)],

    alertCount: province.alerts.length,
  }));
}

export function getTurkeySummary(provinces) {
  return {
    total: provinces.length,

    affected: provinces.filter((province) =>
      ["yellow", "orange", "red"].includes(province.level),
    ).length,

    green: provinces.filter((province) => province.level === "green").length,

    yellow: provinces.filter((province) => province.level === "yellow").length,

    orange: provinces.filter((province) => province.level === "orange").length,

    red: provinces.filter((province) => province.level === "red").length,

    unknown: provinces.filter((province) => province.level === "unknown")
      .length,
  };
}
