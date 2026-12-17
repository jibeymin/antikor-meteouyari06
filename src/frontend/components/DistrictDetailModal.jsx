import { useEffect, useRef } from "react";

import {
  X,
  MapPin,
  Clock,
  BellOff,
  AlertCircle,
  ExternalLink,
  CalendarDays,
} from "lucide-react";

import { getWarningLevel } from "../constants/warningLevels.js";

import { getWeatherEvent } from "../constants/weatherEvents.js";

import { formatDateTime } from "../utils/formatters.js";

function DayComparison({ label, district, active, onClick, isStale }) {
  const level = getWarningLevel(district?.level);

  const Icon = level.icon;

  return (
    <button
      type="button"
      className={[
        "district-comparison-card",
        active ? "is-active" : "",
        `level-${isStale ? "unknown" : level.key}`,
      ].join(" ")}
      onClick={onClick}
      aria-pressed={active}
      disabled={!district}
    >
      <span>{label}</span>

      <div>
        <Icon size={20} />

        <strong>{level.label}</strong>
      </div>
    </button>
  );
}

export default function DistrictDetailModal({
  district,
  todayDistrict,
  tomorrowDistrict,
  selectedDay,
  selectedDate,
  generatedAt,
  isStale = false,
  provinceName = "Ankara",
  sourceUrl = "https://www.mgm.gov.tr/meteouyari/Il.aspx?id=90601",
  onDayChange,
  onClose,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }, []);

  if (!district) {
    return null;
  }
  const resolvedProvinceName = district.il || provinceName;

  const level = getWarningLevel(district.level);

  const LevelIcon = level.icon;

  const weathers = Array.isArray(district.weathers)
    ? [...new Set(district.weathers)]
    : null;

  const alerts = Array.isArray(district.alerts) ? district.alerts : null;

  function closeModal() {
    dialogRef.current?.close();
    onClose();
  }

  function handleCancel(event) {
    event.preventDefault();
    closeModal();
  }

  function handleBackdropClick(event) {
    if (event.target === event.currentTarget) {
      closeModal();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="district-dialog"
      aria-labelledby="district-modal-title"
      onCancel={handleCancel}
      onClick={handleBackdropClick}
    >
      <div className="district-modal">
        {/* HEADER */}

        <header className="district-modal-header">
          <div className="district-modal-location-icon">
            <MapPin size={26} />
          </div>

          <div className="district-modal-heading">
            <span>
              {resolvedProvinceName.toLocaleUpperCase("tr-TR")} / İLÇE DETAYI
            </span>

            <h2 id="district-modal-title">{district.ilce}</h2>
          </div>

          <button
            type="button"
            className="btn-icon"
            aria-label="Detay penceresini kapat"
            onClick={closeModal}
            autoFocus
          >
            <X size={21} />
          </button>
        </header>

        <div className="district-modal-body">
          {/* DATE */}

          <div className="district-modal-date">
            <CalendarDays size={16} />

            <span>{selectedDate}</span>
          </div>

          {/* STALE DATA NOTICE */}

          {isStale && (
            <div className="snapshot-notice" role="status">
              <AlertCircle size={19} />

              <span>
                Güncel durum doğrulanamadı. Son veri kaydı gösteriliyor.
              </span>
            </div>
          )}

          {/* TODAY / TOMORROW COMPARISON */}

          <div className="district-day-comparison">
            <DayComparison
              label="Bugün"
              district={todayDistrict}
              active={selectedDay === 1}
              onClick={() => onDayChange(1)}
              isStale={isStale}
            />

            <DayComparison
              label="Yarın"
              district={tomorrowDistrict}
              active={selectedDay === 2}
              onClick={() => onDayChange(2)}
              isStale={isStale}
            />
          </div>

          {/* WARNING LEVEL */}

          <div
            className={`district-modal-overview level-${
              isStale ? "unknown" : level.key
            }`}
          >
            <div className="district-modal-overview-icon">
              <LevelIcon size={34} strokeWidth={1.7} />
            </div>

            <div>
              <span>
                {isStale
                  ? "SON KAYITTAKİ UYARI SEVİYESİ"
                  : "METEOROLOJİK UYARI SEVİYESİ"}
              </span>

              <h3>{level.label}</h3>

              <p>{level.description}</p>
            </div>
          </div>

          {/* WEATHER EVENTS */}

          <section className="district-modal-section">
            <h3>Meteorolojik Hadiseler</h3>

            {weathers && weathers.length > 0 ? (
              <div className="district-modal-weathers">
                {weathers.map((code) => {
                  const weather = getWeatherEvent(code);

                  const WeatherIcon = weather.icon;

                  return (
                    <div key={code} className="modal-weather-item">
                      <WeatherIcon size={24} />

                      <span>{weather.label}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="district-modal-empty">
                {weathers === null
                  ? "Meteorolojik hadise bilgisi alınamadı."
                  : "Kayıtlı meteorolojik hadise bulunmuyor."}
              </div>
            )}
          </section>

          {/* MGM ALERTS */}

          <section className="district-modal-section">
            <h3>MGM Uyarıları</h3>

            {alerts === null ? (
              <div className="district-modal-empty">
                Uyarı detayları alınamadı.
              </div>
            ) : alerts.length === 0 ? (
              <div className="district-modal-empty-alerts">
                <BellOff size={30} strokeWidth={1.6} />

                <strong>Uyarı kaydı bulunmuyor</strong>

                <p>Seçilen güne ait veri kaydında uyarı metni bulunmuyor.</p>
              </div>
            ) : (
              <div className="district-alert-list">
                {alerts.map((alert, index) => {
                  const alertLevel = getWarningLevel(alert?.level);

                  const AlertIcon = alertLevel.icon;

                  return (
                    <article
                      key={`${alert?.id ?? "alert"}-${index}`}
                      className={`district-alert-card level-${
                        isStale ? "unknown" : alertLevel.key
                      }`}
                    >
                      <div className="district-alert-heading">
                        <AlertIcon size={20} />

                        <strong>{alertLevel.label}</strong>
                      </div>

                      <p>
                        {typeof alert?.text === "string" && alert.text.trim()
                          ? alert.text
                          : "Uyarı açıklaması sağlanmamış."}
                      </p>

                      <div className="district-alert-dates">
                        <div>
                          <span>Başlangıç</span>

                          <strong>{formatDateTime(alert?.begin)}</strong>
                        </div>

                        <div>
                          <span>Bitiş</span>

                          <strong>{formatDateTime(alert?.end)}</strong>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* UPDATE INFORMATION */}

          <div className="district-modal-update">
            <Clock size={18} />

            <div>
              <span>Son Güncelleme</span>

              <strong>{formatDateTime(generatedAt)}</strong>
            </div>
          </div>

          <a
            className="district-modal-source"
            href={`${sourceUrl}&Gun=${selectedDay}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Meteoroloji Genel Müdürlüğü
            <ExternalLink size={14} />
          </a>
        </div>

        {/* FOOTER */}

        <footer className="district-modal-footer">
          <button
            type="button"
            className="btn btn-primary"
            onClick={closeModal}
          >
            Kapat
          </button>
        </footer>
      </div>
    </dialog>
  );
}
