import { MapPin, ShieldAlert, BellRing, AlertCircle } from "lucide-react";

import { getWarningLevel } from "../constants/warningLevels.js";

import { formatNumber } from "../utils/formatters.js";

export default function WarningOverview({
  dayData,
  districtCount,
  selectedDay,
  selectedDate,
  isStale = false,
  provinceName = "Ankara",
}) {
  if (!dayData) {
    return null;
  }

  const level = getWarningLevel(dayData.maxLevel);

  const LevelIcon = isStale ? AlertCircle : level.icon;

  const affectedDistrictCount = dayData.districts.filter(
    (district) => district.level !== "green",
  ).length;

  const stats = [
    {
      label: "Toplam İlçe",
      value: districtCount,
      icon: MapPin,
    },
    {
      label: "Etkilenen İlçe",
      value: affectedDistrictCount,
      icon: ShieldAlert,
    },
    {
      label: "Uyarı Kaydı",
      value: dayData.activeAlertCount,
      icon: BellRing,
    },
  ];

  return (
    <section
      className={`card warning-overview level-${
        isStale ? "unknown" : level.key
      }`}
      aria-labelledby="warning-overview-title"
    >
      <div className="warning-overview-main">
        <div className="warning-overview-icon">
          <LevelIcon size={42} strokeWidth={1.6} aria-hidden="true" />
        </div>

        <div className="warning-overview-content">
          <span className="warning-overview-eyebrow">
            {provinceName.toLocaleUpperCase("tr-TR")} GENEL DURUMU
          </span>

          <h2 id="warning-overview-title">
            {isStale ? "Güncel Durum Doğrulanamadı" : level.label}
          </h2>

          <p>
            {isStale
              ? `Son kayıttaki uyarı seviyesi: ${level.label}`
              : level.description}
          </p>

          <span className="warning-overview-day">
            {selectedDate || (selectedDay === 1 ? "Bugün" : "Yarın")}
          </span>
        </div>

        <div className="warning-overview-indicator">
          <span className="level-dot" />

          <span>{isStale ? "Son Kayıt" : `${level.shortLabel} Seviye`}</span>
        </div>
      </div>

      <div className="warning-overview-stats">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div key={stat.label} className="warning-overview-stat">
              <div className="warning-stat-label">
                <Icon size={16} strokeWidth={1.8} />

                <span>{stat.label}</span>
              </div>

              <strong>{formatNumber(stat.value)}</strong>
            </div>
          );
        })}
      </div>
    </section>
  );
}
