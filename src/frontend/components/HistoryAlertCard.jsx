import { MapPin, Clock, CalendarDays } from "lucide-react";

import { getWarningLevel } from "../constants/warningLevels.js";

import { getWeatherEvent } from "../constants/weatherEvents.js";

import { formatDateTime } from "../utils/formatters.js";

export default function HistoryAlertCard({ alert }) {
  const level = getWarningLevel(alert?.level);

  const LevelIcon = level.icon;

  const weathers = [
    ...new Set(
      [
        alert?.weather,
        ...(Array.isArray(alert?.weathers) ? alert.weathers : []),
      ].filter((item) => typeof item === "string"),
    ),
  ];

  const location = [alert?.il, alert?.ilce]
    .filter((item) => typeof item === "string" && item)
    .join(" / ");

  return (
    <article className={`card history-alert-card level-${level.key}`}>
      <div className="history-alert-accent" />

      <div className="history-alert-header">
        <div className="history-alert-icon">
          <LevelIcon size={25} />
        </div>

        <div className="history-alert-heading">
          <span>ARŞİVLENMİŞ UYARI</span>

          <h3>{level.label}</h3>
        </div>

        <span className="history-record-badge">Geçmiş Kayıt</span>
      </div>

      {location && (
        <div className="history-alert-location">
          <MapPin size={16} />

          <span>{location}</span>
        </div>
      )}

      {weathers.length > 0 && (
        <div className="district-card-weathers">
          {weathers.map((code) => {
            const weather = getWeatherEvent(code);

            const Icon = weather.icon;

            return (
              <span className="district-weather-chip" key={code}>
                <Icon size={15} />

                {weather.label}
              </span>
            );
          })}
        </div>
      )}

      <p className="history-alert-text">
        {typeof alert?.text === "string" && alert.text.trim()
          ? alert.text
          : "Uyarı açıklaması bulunmuyor."}
      </p>

      <div className="history-alert-dates">
        <div>
          <CalendarDays size={17} />

          <div>
            <span>Başlangıç</span>

            <strong>{formatDateTime(alert?.begin)}</strong>
          </div>
        </div>

        <div>
          <Clock size={17} />

          <div>
            <span>Bitiş</span>

            <strong>{formatDateTime(alert?.end)}</strong>
          </div>
        </div>
      </div>
    </article>
  );
}
