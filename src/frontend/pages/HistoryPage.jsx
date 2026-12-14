import { useMemo, useState } from "react";

import {
  History,
  CalendarDays,
  RefreshCw,
  MapPin,
  Globe2,
  BellRing,
  ShieldAlert,
  Search,
  SearchX,
  AlertCircle,
  Archive,
  Clock,
  ExternalLink,
} from "lucide-react";

import HistoryAlertCard from "../components/HistoryAlertCard.jsx";

import useWarningHistory from "../hooks/useWarningHistory.js";

import { normalizeHistorySnapshot } from "../utils/historyAdapter.js";

import { getWarningLevel } from "../constants/warningLevels.js";

import {
  formatDate,
  formatDateTime,
  normalizeSearch,
} from "../utils/formatters.js";

const FILTERS = [
  { value: "all", label: "Tümü" },
  { value: "yellow", label: "Sarı" },
  { value: "orange", label: "Turuncu" },
  { value: "red", label: "Kırmızı" },
];

function HistoryError({ message, onRetry }) {
  return (
    <div className="state-card is-error" role="alert">
      <div className="state-icon">
        <AlertCircle size={28} />
      </div>

      <h3>Arşiv verisi yüklenemedi</h3>

      <p>{message}</p>

      {onRetry && (
        <button type="button" className="btn btn-secondary" onClick={onRetry}>
          <RefreshCw size={16} />
          Tekrar Dene
        </button>
      )}
    </div>
  );
}

export default function HistoryPage() {
  const {
    dates,
    selectedDate,
    selectDate,

    snapshot,

    loadingDates,
    loadingSnapshot,

    datesError,
    snapshotError,

    refreshDates,
    refreshSnapshot,
  } = useWarningHistory();

  const [scope, setScope] = useState("ankara");

  const [selectedDay, setSelectedDay] = useState(1);

  const [query, setQuery] = useState("");

  const [filter, setFilter] = useState("all");

  /* =====================================================
     SNAPSHOT NORMALIZATION
     ===================================================== */

  const normalized = useMemo(() => {
    if (!snapshot) {
      return {
        data: null,
        error: null,
      };
    }

    try {
      return {
        data: normalizeHistorySnapshot(snapshot, scope, selectedDay),
        error: null,
      };
    } catch (error) {
      return {
        data: null,
        error: error.message,
      };
    }
  }, [snapshot, scope, selectedDay]);

  const archiveData = normalized.data;

  const pageError = snapshotError || normalized.error;

  const level = getWarningLevel(archiveData?.maxLevel);

  /* =====================================================
     ALERT FILTERING
     ===================================================== */

  const filteredAlerts = useMemo(() => {
    const search = normalizeSearch(query);

    return (archiveData?.alerts ?? [])
      .filter((alert) => {
        const searchableText = normalizeSearch(
          [alert?.il, alert?.ilce, alert?.text, alert?.weather]
            .filter(Boolean)
            .join(" "),
        );

        const matchesSearch = searchableText.includes(search);

        const matchesLevel = filter === "all" || alert?.level === filter;

        return matchesSearch && matchesLevel;
      })
      .sort((a, b) => {
        const aLevel = getWarningLevel(a?.level).code ?? -1;

        const bLevel = getWarningLevel(b?.level).code ?? -1;

        return bLevel - aLevel;
      });
  }, [archiveData, query, filter]);

  /* =====================================================
     STATISTICS
     ===================================================== */

  const stats = [
    {
      label: "Arşivlenen Tarih",
      value: loadingDates || datesError ? "—" : dates.length,
      icon: CalendarDays,
      level: "unknown",
    },
    {
      label: "Uyarı Kaydı",
      value: archiveData?.activeAlertCount ?? "—",
      icon: BellRing,
      level: "unknown",
    },
    {
      label: scope === "ankara" ? "Etkilenen İlçe" : "Etkilenen İl",
      value: archiveData?.affectedRegionCount ?? "—",
      icon: MapPin,
      level: "unknown",
    },
    {
      label: "En Yüksek Seviye",
      value: archiveData ? level.label : "—",
      icon: ShieldAlert,
      level: level.key,
    },
  ];

  return (
    <div className="dashboard history-page">
      {/* PAGE HEADER */}

      <section className="dashboard-header">
        <div className="dashboard-eyebrow">
          <History size={15} />
          METEOROLOJİK VERİ ARŞİVİ
        </div>

        <h1>Geçmiş Uyarı Arşivi</h1>

        <p>
          Ankara ve Türkiye genelindeki geçmiş meteorolojik uyarıları tarih
          bazlı inceleyin.
        </p>
      </section>

      {/* HISTORICAL DATA NOTICE */}

      <div className="history-information" role="note">
        <Archive size={21} />

        <div>
          <strong>Geçmiş Veri Kayıtları</strong>

          <p>
            Bu sayfadaki bilgiler arşivlenmiş meteorolojik uyarılardır. Güncel
            meteorolojik durumu temsil etmez.
          </p>
        </div>
      </div>

      {/* DATE SELECTION */}

      <section className="card history-controls">
        <div className="history-controls-header">
          <div>
            <h2 className="section-title">Arşiv Sorgulama</h2>

            <p className="section-description">
              Tarih ve bölge seçerek geçmiş kayıtları inceleyin.
            </p>
          </div>

          <button
            type="button"
            className="btn-icon"
            aria-label="Arşiv tarihlerini yenile"
            onClick={refreshDates}
            disabled={loadingDates}
          >
            <RefreshCw
              size={19}
              className={loadingDates ? "is-spinning" : ""}
            />
          </button>
        </div>

        <div className="history-form-grid">
          <div className="history-form-field">
            <label htmlFor="history-date">Arşiv Tarihi</label>

            <select
              id="history-date"
              className="select"
              value={selectedDate}
              disabled={loadingDates || dates.length === 0}
              onChange={(event) => selectDate(event.target.value)}
            >
              {dates.length === 0 && <option value="">Tarih bulunamadı</option>}

              {dates.map((date) => (
                <option value={date} key={date}>
                  {formatDate(date)}
                </option>
              ))}
            </select>
          </div>

          <div className="history-form-field">
            <label>Bölge</label>

            <div
              className="history-segmented"
              role="group"
              aria-label="Arşiv bölgesi"
            >
              <button
                type="button"
                className={scope === "ankara" ? "is-active" : ""}
                aria-pressed={scope === "ankara"}
                onClick={() => setScope("ankara")}
              >
                <MapPin size={17} />
                Ankara
              </button>

              <button
                type="button"
                className={scope === "turkey" ? "is-active" : ""}
                aria-pressed={scope === "turkey"}
                onClick={() => setScope("turkey")}
              >
                <Globe2 size={17} />
                Türkiye
              </button>
            </div>
          </div>

          <div className="history-form-field">
            <label>Uyarı Günü</label>

            <div
              className="history-segmented"
              role="group"
              aria-label="Arşiv uyarı günü"
            >
              <button
                type="button"
                className={selectedDay === 1 ? "is-active" : ""}
                aria-pressed={selectedDay === 1}
                onClick={() => setSelectedDay(1)}
              >
                Kayıt Günü
              </button>

              <button
                type="button"
                className={selectedDay === 2 ? "is-active" : ""}
                aria-pressed={selectedDay === 2}
                onClick={() => setSelectedDay(2)}
              >
                Ertesi Gün
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* LOADING */}

      {(loadingDates || loadingSnapshot) && (
        <div
          className="dashboard-loading"
          role="status"
          aria-label="Arşiv verileri yükleniyor"
        >
          <div className="skeleton skeleton-overview" />

          <div className="warning-level-grid">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="skeleton skeleton-warning-card" />
            ))}
          </div>
        </div>
      )}

      {/* ERRORS */}

      {datesError && (
        <HistoryError message={datesError} onRetry={refreshDates} />
      )}

      {!datesError && pageError && (
        <HistoryError message={pageError} onRetry={refreshSnapshot} />
      )}

      {/* EMPTY HISTORY */}

      {!loadingDates && !datesError && dates.length === 0 && (
        <div className="state-card">
          <div className="state-icon">
            <Archive size={30} />
          </div>

          <h3>Henüz arşiv kaydı bulunmuyor</h3>

          <p>
            Bot tarafından oluşturulan tarihsel kayıtlar burada gösterilecektir.
          </p>
        </div>
      )}

      {/* ARCHIVE CONTENT */}

      {!loadingDates && !loadingSnapshot && !pageError && archiveData && (
        <>
          {/* STATISTICS */}

          <div className="turkey-stats-grid">
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <article
                  key={stat.label}
                  className={`card turkey-stat-card level-${stat.level}`}
                >
                  <div className="turkey-stat-icon">
                    <Icon size={24} />
                  </div>

                  <strong className="history-stat-value">{stat.value}</strong>

                  <span>{stat.label}</span>
                </article>
              );
            })}
          </div>

          {/* ALERT LIST */}

          <section className="district-section">
            <div className="district-section-header">
              <div>
                <h2 className="section-title">Arşiv Kayıtları</h2>

                <p className="section-description">
                  {formatDate(selectedDate)}
                  {" · "}
                  {scope === "ankara" ? "Ankara" : "Türkiye Geneli"}
                  {" · "}
                  {selectedDay === 1 ? "Kayıt günü" : "Ertesi gün"}
                </p>
              </div>

              <span className="district-count-badge">
                <Archive size={15} />
                {archiveData.hasAlertData ? filteredAlerts.length : "—"} kayıt
              </span>
            </div>

            {/* FILTER TOOLBAR */}

            <div className="card district-toolbar">
              <div className="input-wrapper">
                <Search size={19} />

                <input
                  type="search"
                  className="input"
                  placeholder="İl, ilçe veya uyarı metni ara..."
                  aria-label="Arşiv kayıtlarında ara"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>

              <div
                className="district-filters"
                role="group"
                aria-label="Arşiv uyarı filtreleri"
              >
                {FILTERS.map((item) => (
                  <button
                    type="button"
                    key={item.value}
                    className={[
                      "district-filter-button",
                      item.value === filter ? "is-active" : "",
                      item.value !== "all" ? `level-${item.value}` : "",
                    ].join(" ")}
                    aria-pressed={item.value === filter}
                    onClick={() => setFilter(item.value)}
                  >
                    {item.value !== "all" && <span className="level-dot" />}

                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* ALERT RESULTS */}

            {!archiveData.hasAlertData ? (
              <div className="state-card">
                <div className="state-icon">
                  <AlertCircle size={28} />
                </div>

                <h3>Uyarı detayları mevcut değil</h3>

                <p>
                  Bu arşiv kaydında meteorolojik uyarı metinleri bulunmuyor.
                </p>
              </div>
            ) : filteredAlerts.length > 0 ? (
              <div className="history-alert-grid">
                {filteredAlerts.map((alert, index) => (
                  <HistoryAlertCard
                    key={`${alert?.id ?? "alert"}-${index}`}
                    alert={alert}
                  />
                ))}
              </div>
            ) : (
              <div className="state-card">
                <div className="state-icon">
                  {query || filter !== "all" ? (
                    <SearchX size={28} />
                  ) : (
                    <Archive size={28} />
                  )}
                </div>

                <h3>
                  {query || filter !== "all"
                    ? "Sonuç bulunamadı"
                    : "Arşivlenmiş uyarı metni yok"}
                </h3>

                <p>
                  {query || filter !== "all"
                    ? "Arama ve filtre kriterlerine uygun kayıt bulunamadı."
                    : "Seçilen tarih ve bölgeye ait uyarı metni kaydedilmemiş."}
                </p>

                {(query || filter !== "all") && (
                  <button
                    className="btn btn-secondary"
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setFilter("all");
                    }}
                  >
                    Filtreleri Temizle
                  </button>
                )}
              </div>
            )}
          </section>

          {/* ARCHIVE INFORMATION */}

          <div className="card turkey-source-card">
            <Clock size={22} />

            <div>
              <span>Arşivin Oluşturulma Zamanı</span>

              <strong>{formatDateTime(archiveData.generatedAt)}</strong>
            </div>

            <a
              href="https://www.mgm.gov.tr/meteouyari/"
              className="btn btn-secondary"
              target="_blank"
              rel="noopener noreferrer"
            >
              Resmî Kaynak
              <ExternalLink size={15} />
            </a>
          </div>
        </>
      )}
    </div>
  );
}
