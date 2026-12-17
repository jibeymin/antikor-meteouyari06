import { ChevronRight, MapPin, Bell } from "lucide-react";

import { getWarningLevel } from "../constants/warningLevels.js";

import { getWeatherEvent } from "../constants/weatherEvents.js";

export default function DistrictCard({
  district,
  onSelect,
  isStale = false,
  provinceName = "Ankara",
}) {
  const resolvedProvinceName = district.il || provinceName;

  const level = getWarningLevel(district.level);

  const LevelIcon = level.icon;

  const weathers = Array.isArray(district.weathers)
    ? [...new Set(district.weathers)]
    : [];

  const alertCount = Array.isArray(district.alerts)
    ? district.alerts.length
    : null;

  return (
    <button
      type="button"
      className={`card district-card level-${isStale ? "unknown" : level.key}`}
      onClick={() => onSelect(district)}
      aria-label={`${resolvedProvinceName}, ${district.ilce} detayları, ${
        isStale ? "son kayıt: " : ""
      }${level.label}`}
    >
      <div className="district-card-accent" />

      <div className="district-card-header">
        <div className="district-card-icon">
          <LevelIcon size={24} strokeWidth={1.8} />
        </div>

        <ChevronRight size={20} className="district-card-chevron" />
      </div>

      <div className="district-card-content">
        <div className="district-card-location">
          <MapPin size={12} />
          <span>{resolvedProvinceName.toLocaleUpperCase("tr-TR")}</span>
        </div>

        <h3>{district.ilce}</h3>

        <div className="district-card-level">
          <span className="level-dot" />

          <span>
            {isStale ? "Son kayıt: " : ""}
            {level.label}
          </span>
        </div>
      </div>

      {weathers.length > 0 && (
        <div className="district-card-weathers">
          {weathers.map((code) => {
            const weather = getWeatherEvent(code);

            const WeatherIcon = weather.icon;

            return (
              <span key={code} className="district-weather-chip">
                <WeatherIcon size={14} />

                {weather.label}
              </span>
            );
          })}
        </div>
      )}

      <div className="district-card-footer">
        <span>
          <Bell size={14} />
          {alertCount ?? "—"} uyarı kaydı
        </span>

        <strong>Detaylar</strong>
      </div>
    </button>
  );
}
