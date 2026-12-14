import { useEffect, useRef } from "react";

import { X, Clock, BellOff, AlertCircle, ExternalLink } from "lucide-react";

import { getWarningLevel } from "../constants/warningLevels.js";

import { getWeatherEvent } from "../constants/weatherEvents.js";

import { formatDateTime } from "../utils/formatters.js";

export default function ProvinceDetailModal({
  province,
  selectedDay,
  generatedAt,
  isStale = false,
  onClose,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }, []);

  if (!province) return null;

  const level = getWarningLevel(province.level);
  const LevelIcon = level.icon;

  function closeModal() {
    dialogRef.current?.close();
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className="district-dialog"
      aria-labelledby="province-modal-title"
      onCancel={(event) => {
        event.preventDefault();
        closeModal();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          closeModal();
        }
      }}
    >
      <div className="district-modal">
        <header className="district-modal-header">
          <div className="province-plate">{province.plate}</div>

          <div className="district-modal-heading">
            <span>TÜRKİYE / İL DETAYI</span>

            <h2 id="province-modal-title">{province.il}</h2>
          </div>

          <button
            type="button"
            className="btn-icon"
            aria-label="Kapat"
            onClick={closeModal}
            autoFocus
          >
            <X size={22} />
          </button>
        </header>

        <div className="district-modal-body">
          <div className="district-modal-date">
            {isStale ? "Son veri kaydı · " : ""}
            {selectedDay === 1 ? "Bugün" : "Yarın"}
          </div>

          {isStale && (
            <div className="snapshot-notice">
              <AlertCircle size={19} />
              Güncel meteorolojik durum doğrulanamadı.
            </div>
          )}

          <div
            className={`district-modal-overview level-${
              isStale ? "unknown" : level.key
            }`}
          >
            <div className="district-modal-overview-icon">
              <LevelIcon size={32} />
            </div>

            <div>
              <span>KAYITTAKİ UYARI SEVİYESİ</span>

              <h3>{level.label}</h3>

              <p>{level.description}</p>
            </div>
          </div>

          <section className="district-modal-section">
            <h3>Meteorolojik Hadiseler</h3>

            {province.weathers.length > 0 ? (
              <div className="district-modal-weathers">
                {province.weathers.map((code) => {
                  const weather = getWeatherEvent(code);
                  const WeatherIcon = weather.icon;

                  return (
                    <div key={code} className="modal-weather-item">
                      <WeatherIcon size={23} />
                      {weather.label}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="district-modal-empty">
                Meteorolojik hadise detayı bulunmuyor.
              </div>
            )}
          </section>

          <section className="district-modal-section">
            <h3>MGM Uyarıları</h3>

            {province.alerts.length === 0 ? (
              <div className="district-modal-empty-alerts">
                <BellOff size={30} />

                <strong>Uyarı kaydı bulunmuyor</strong>

                <p>
                  Bu durum tek başına meteorolojik tehlike bulunmadığı anlamına
                  gelmez.
                </p>
              </div>
            ) : (
              <div className="district-alert-list">
                {province.alerts.map((alert, index) => {
                  const alertLevel = getWarningLevel(alert.level);

                  const AlertIcon = alertLevel.icon;

                  return (
                    <article
                      key={`${alert.id ?? "alert"}-${index}`}
                      className={`district-alert-card level-${
                        isStale ? "unknown" : alertLevel.key
                      }`}
                    >
                      <div className="district-alert-heading">
                        <AlertIcon size={20} />

                        <strong>{alertLevel.label}</strong>
                      </div>

                      {typeof alert.ilce === "string" && (
                        <span className="text-muted">{alert.ilce}</span>
                      )}

                      <p>
                        {typeof alert.text === "string" && alert.text.trim()
                          ? alert.text
                          : "Uyarı açıklaması sağlanmamış."}
                      </p>

                      <div className="district-alert-dates">
                        <div>
                          <span>Başlangıç</span>

                          <strong>{formatDateTime(alert.begin)}</strong>
                        </div>

                        <div>
                          <span>Bitiş</span>

                          <strong>{formatDateTime(alert.end)}</strong>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <div className="district-modal-update">
            <Clock size={18} />

            <div>
              <span>Son Güncelleme</span>

              <strong>{formatDateTime(generatedAt)}</strong>
            </div>
          </div>

          <a
            className="district-modal-source"
            href="https://www.mgm.gov.tr/meteouyari/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Meteoroloji Genel Müdürlüğü
            <ExternalLink size={14} />
          </a>
        </div>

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
