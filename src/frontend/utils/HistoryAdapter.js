import { getWarningLevel } from "../constants/warningLevels.js";

const PROVINCE_SCOPES = {
  ankara: 6,
  adiyaman: 2,
};

export function normalizeHistoryDates(data) {
  const records = Array.isArray(data)
    ? data
    : (data?.dates ?? data?.history ?? data?.items);

  if (!Array.isArray(records)) {
    throw new Error("Arşiv tarih listesi okunamadı.");
  }

  return [
    ...new Set(
      records
        .map((item) => (typeof item === "string" ? item : item?.date))
        .filter(
          (date) =>
            typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date),
        ),
    ),
  ].sort((a, b) => b.localeCompare(a));
}

export function normalizeHistorySnapshot(
  snapshot,
  scope = "ankara",
  selectedDay = 1,
) {
  if (!snapshot) {
    return null;
  }

  const root = snapshot.snapshot ?? snapshot.data ?? snapshot;

  const isProvinceScope = Object.hasOwn(PROVINCE_SCOPES, scope);

  let regionalData = root[scope];

  if (
    !regionalData &&
    isProvinceScope &&
    Number(root.province?.ilPlaka) === PROVINCE_SCOPES[scope]
  ) {
    regionalData = root;
  }

  if (!regionalData) {
    if (scope === "adiyaman") {
      return null;
    }

    throw new Error("Seçilen bölgeye ait arşiv kaydı bulunamadı.");
  }

  const day = selectedDay === 1 ? regionalData.today : regionalData.tomorrow;

  if (!day) {
    if (scope === "adiyaman") {
      return null;
    }

    throw new Error("Seçilen güne ait arşiv verisi bulunamadı.");
  }

  const alerts = Array.isArray(day.alerts)
    ? day.alerts
    : Array.isArray(day.warnings)
      ? day.warnings
      : null;

  const districts = Array.isArray(day.districts) ? day.districts : [];

  const provinces = Array.isArray(day.provinces) ? day.provinces : [];

  const regions = isProvinceScope ? districts : provinces;

  const affectedRegions = regions.filter((region) =>
    ["yellow", "orange", "red"].includes(region.maxLevel ?? region.level),
  );

  const maxLevel = getWarningLevel(day.maxLevel);

  return {
    date: regionalData.date ?? root.date ?? snapshot.date ?? null,

    generatedAt:
      regionalData.generatedAt ??
      root.generatedAt ??
      snapshot.generatedAt ??
      null,

    alerts: alerts ?? [],

    hasAlertData: alerts !== null,

    regions,

    affectedRegionCount:
      day.affectedDistrictCount ??
      day.affectedProvinceCount ??
      (regions.length > 0 ? affectedRegions.length : null),

    activeAlertCount: day.activeAlertCount ?? alerts?.length ?? null,

    maxLevel: maxLevel.key,

    summaryByLevel: day.summaryByLevel ?? null,
  };
}
