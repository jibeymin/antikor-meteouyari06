import { ChevronRight, Bell } from "lucide-react";

import { getWarningLevel } from "../constants/warningLevels.js";

import { getWeatherEvent } from "../constants/weatherEvents.js";

export default function ProvinceCard({ province, onSelect, isStale = false }) {
  const level = getWarningLevel(province.level);
  const LevelIcon = level.icon;

  return (
    <button
      type="button"
      className={`card province-card level-${isStale ? "unknown" : level.key}`}
      onClick={() => onSelect(province)}
      aria-label={`${province.il} uyarı detayları`}
    >
      <div className="province-card-accent" />

      <div className="province-card-header">
        <div className="province-plate">{province.plate}</div>

        <div className="province-card-status-icon">
          <LevelIcon size={24} strokeWidth={1.8} />
        </div>
      </div>

      <div className="province-card-content">
        <span className="province-card-eyebrow">TÜRKİYE</span>

        <h3>{province.il}</h3>

        <div className="province-card-level">
          <span className="level-dot" />

          <span>
            {isStale && "Son kayıt: "}
            {level.label}
          </span>
        </div>
      </div>

      {province.weathers.length > 0 && (
        <div className="district-card-weathers">
          {province.weathers.map((code) => {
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

      <div className="province-card-footer">
        <span>
          <Bell size={14} />

          {province.level === "unknown" && province.alertCount === 0
            ? "Veri eksik"
            : `${province.alertCount} uyarı kaydı`}
        </span>

        <ChevronRight size={18} />
      </div>
    </button>
  );
}
