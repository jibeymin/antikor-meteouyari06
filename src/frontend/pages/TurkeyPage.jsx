import { useEffect, useMemo, useState } from "react";

import {
  Globe2,
  Search,
  RefreshCw,
  MapPin,
  BellRing,
  AlertTriangle,
  ShieldAlert,
  AlertCircle,
  SearchX,
  Clock,
  ExternalLink,
  X,
} from "lucide-react";

import DaySelector from "../components/DaySelector.jsx";
import ProvinceCard from "../components/ProvinceCard.jsx";
import ProvinceDetailModal from "../components/ProvinceDetailModal.jsx";

import useTurkeyWarnings from "../hooks/useTurkeyWarnings.js";

import {
  normalizeTurkeyData,
  getTurkeySummary,
} from "../utils/turkeyAdapter.js";

import {
  normalizeSearch,
  formatDateTime,
  getIstanbulDate,
} from "../utils/formatters.js";

import { getWarningLevel } from "../constants/warningLevels.js";

const FILTERS = [
  { value: "all", label: "Tümü" },
  { value: "warnings", label: "Uyarı Olanlar" },
  { value: "green", label: "Yeşil" },
  { value: "yellow", label: "Sarı" },
  { value: "orange", label: "Turuncu" },
  { value: "red", label: "Kırmızı" },
  { value: "unknown", label: "Bilinmiyor" },
];

const collator = new Intl.Collator("tr-TR");

const MAX_DATA_AGE = 14 * 60 * 60 * 1000;

export default function TurkeyPage() {
  const { data, selectedDay, changeDay, loading, refreshing, error, refresh } =
    useTurkeyWarnings();

  const [query, setQuery] = useState("");

  const [filter, setFilter] = useState("all");

  const [sortBy, setSortBy] = useState("severity");

  const [selectedProvinceId, setSelectedProvinceId] = useState(null);

  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, 60000);

    return () => window.clearInterval(interval);
  }, []);

  /* =====================================================
     NORMALIZE DATA
     ===================================================== */

  const normalized = useMemo(() => {
    if (!data) {
      return {
        provinces: [],
        error: null,
      };
    }

    try {
      return {
        provinces: normalizeTurkeyData(data, selectedDay),
        error: null,
      };
    } catch (err) {
      return {
        provinces: [],
        error: err.message,
      };
    }
  }, [data, selectedDay]);

  const provinces = normalized.provinces;

  const pageError = error || normalized.error;

  const summary = useMemo(() => getTurkeySummary(provinces), [provinces]);

  const generatedTime = Date.parse(data?.generatedAt);
  const dataAge = now - generatedTime;

  const isStale =
    Boolean(data) &&
    (data.date !== getIstanbulDate(new Date(now)) ||
      !Number.isFinite(generatedTime) ||
      dataAge > MAX_DATA_AGE ||
      dataAge < -5 * 60 * 1000 ||
      Boolean(pageError));

  /* =====================================================
     SEARCH AND FILTERING
     ===================================================== */

  const filteredProvinces = useMemo(() => {
    const search = normalizeSearch(query);

    const result = provinces.filter((province) => {
      const matchesSearch =
        normalizeSearch(province.il).includes(search) ||
        province.plate.includes(search) ||
        String(province.ilPlaka).includes(search);

      if (!matchesSearch) return false;

      if (filter === "all") return true;

      if (filter === "warnings") {
        return ["yellow", "orange", "red"].includes(province.level);
      }

      return province.level === filter;
    });

    return result.sort((a, b) => {
      const nameOrder = collator.compare(a.il, b.il);

      if (sortBy === "name") {
        return nameOrder;
      }

      if (sortBy === "plate") {
        return a.ilPlaka - b.ilPlaka;
      }

      const aLevel = getWarningLevel(a.level).code ?? -1;

      const bLevel = getWarningLevel(b.level).code ?? -1;

      return bLevel - aLevel || nameOrder;
    });
  }, [provinces, query, filter, sortBy]);

  const selectedProvince = provinces.find(
    (province) => province.ilPlaka === selectedProvinceId,
  );

  const counts = {
    all: summary.total,
    warnings: summary.affected,
    green: summary.green,
    yellow: summary.yellow,
    orange: summary.orange,
    red: summary.red,
    unknown: summary.unknown,
  };

  function resetFilters() {
    setQuery("");
    setFilter("all");
    setSortBy("severity");
  }

  const stats = [
    {
      title: "Toplam İl",
      value: summary.total,
      icon: MapPin,
      level: "unknown",
    },
    {
      title: "Uyarı Bulunan İl",
      value: summary.affected,
      icon: BellRing,
      level: "yellow",
    },
    {
      title: "Turuncu Uyarı",
      value: summary.orange,
      icon: AlertTriangle,
      level: "orange",
    },
    {
      title: "Kırmızı Uyarı",
      value: summary.red,
      icon: ShieldAlert,
      level: "red",
    },
  ];

  return (
    <div className="dashboard turkey-page">
      {/* PAGE HEADER */}

      <section className="dashboard-header">
        <div className="dashboard-eyebrow">
          <Globe2 size={15} />
          TÜRKİYE / 81 İL
        </div>

        <h1>Türkiye Geneli Uyarılar</h1>

        <p>
          Türkiye'nin 81 ilindeki meteorolojik uyarıları, tehlike seviyelerini
          ve MGM duyurularını takip edin.
        </p>
      </section>

      {/* TOOLBAR */}

      <section className="dashboard-toolbar">
        <DaySelector selectedDay={selectedDay} onChange={changeDay} />

        <div className="dashboard-toolbar-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => refresh(false)}
            disabled={loading || refreshing}
          >
            <RefreshCw size={16} className={refreshing ? "is-spinning" : ""} />

            {refreshing ? "Yenileniyor..." : "Veriyi Yenile"}
          </button>
        </div>
      </section>

      {/* LOADING */}

      {loading && (
        <div
          className="dashboard-loading"
          role="status"
          aria-label="Türkiye verileri yükleniyor"
        >
          <div className="warning-level-grid">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="skeleton skeleton-warning-card" />
            ))}
          </div>

          <div className="skeleton skeleton-overview" />
        </div>
      )}

      {/* ERROR */}

      {pageError && (
        <section className="state-card is-error" role="alert">
          <div className="state-icon">
            <AlertCircle size={27} />
          </div>

          <h3>Türkiye verileri yüklenemedi</h3>

          <p>{pageError}</p>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => refresh(false)}
            disabled={refreshing}
          >
            <RefreshCw size={16} />
            Tekrar Dene
          </button>
        </section>
      )}

      {!loading && provinces.length > 0 && (
        <>
          {/* DATA WARNINGS */}

          {(isStale || summary.unknown > 0) && (
            <div className="snapshot-notice" role="status">
              <AlertCircle size={22} />

              <div>
                <strong>Veri Durumu</strong>

                {isStale && (
                  <p>Güncel veri doğrulanamadı. Son veri kaydı gösteriliyor.</p>
                )}

                {summary.unknown > 0 && (
                  <p>
                    {summary.unknown} ilin uyarı seviyesi doğrulanamadı. Bu
                    iller tehlikesiz olarak değerlendirilmemektedir.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* STATISTICS */}

          <div className="turkey-stats-grid">
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <article
                  key={stat.title}
                  className={`card turkey-stat-card level-${
                    isStale ? "unknown" : stat.level
                  }`}
                >
                  <div className="turkey-stat-icon">
                    <Icon size={25} />
                  </div>

                  <strong>{stat.value}</strong>

                  <span>{stat.title}</span>
                </article>
              );
            })}
          </div>

          {/* PROVINCE SECTION */}

          <section className="district-section">
            <div className="district-section-header">
              <div>
                <h2 className="section-title">İl Durumları</h2>

                <p className="section-description">
                  {isStale
                    ? "Son kayıttaki il durumları"
                    : "Seçilen güne ait meteorolojik uyarılar"}
                </p>
              </div>

              <span className="district-count-badge">
                <MapPin size={15} />
                {provinces.length} il
              </span>
            </div>

            {/* SEARCH */}

            <div className="card district-toolbar">
              <div className="district-search-row">
                <div className="input-wrapper district-search">
                  <Search size={19} />

                  <input
                    className="input"
                    type="search"
                    placeholder="İl adı veya plaka kodu..."
                    aria-label="İl adı veya plaka kodu"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </div>

                <select
                  className="select turkey-sort"
                  aria-label="İlleri sırala"
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                >
                  <option value="severity">Uyarı seviyesine göre</option>

                  <option value="name">İl adı: A - Z</option>

                  <option value="plate">Plaka koduna göre</option>
                </select>
              </div>

              {/* FILTERS */}

              <div
                className="district-filters"
                role="group"
                aria-label="Uyarı seviyesi filtreleri"
              >
                {FILTERS.map((item) => {
                  const hasColor = [
                    "green",
                    "yellow",
                    "orange",
                    "red",
                    "unknown",
                  ].includes(item.value);

                  return (
                    <button
                      key={item.value}
                      type="button"
                      className={[
                        "district-filter-button",
                        filter === item.value ? "is-active" : "",
                        hasColor ? `level-${item.value}` : "",
                      ].join(" ")}
                      aria-pressed={filter === item.value}
                      onClick={() => setFilter(item.value)}
                    >
                      {hasColor && <span className="level-dot" />}

                      {item.label}

                      <span className="district-filter-count">
                        {counts[item.value]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RESULT COUNT */}

            <div className="district-result-bar">
              <span aria-live="polite">
                {filteredProvinces.length} / {provinces.length} il gösteriliyor
              </span>

              {(query || filter !== "all" || sortBy !== "severity") && (
                <button
                  type="button"
                  className="district-reset-button"
                  onClick={resetFilters}
                >
                  <X size={14} />
                  Filtreleri Temizle
                </button>
              )}
            </div>

            {/* PROVINCE GRID */}

            {filteredProvinces.length > 0 ? (
              <div className="province-grid">
                {filteredProvinces.map((province) => (
                  <ProvinceCard
                    key={province.ilPlaka}
                    province={province}
                    isStale={isStale}
                    onSelect={(item) => setSelectedProvinceId(item.ilPlaka)}
                  />
                ))}
              </div>
            ) : (
              <div className="state-card">
                <div className="state-icon">
                  <SearchX size={28} />
                </div>

                <h3>Sonuç bulunamadı</h3>

                <p>Arama ve filtre kriterlerine uygun il kaydı bulunamadı.</p>

                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={resetFilters}
                >
                  Filtreleri Temizle
                </button>
              </div>
            )}
          </section>

          {/* DATA SOURCE */}

          <div className="card turkey-source-card">
            <Clock size={22} />

            <div>
              <span>Son Güncelleme</span>

              <strong>{formatDateTime(data.generatedAt)}</strong>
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

      {/* DETAIL MODAL */}

      {selectedProvince && (
        <ProvinceDetailModal
          province={selectedProvince}
          selectedDay={selectedDay}
          generatedAt={data?.generatedAt}
          isStale={isStale}
          onClose={() => setSelectedProvinceId(null)}
        />
      )}
    </div>
  );
}
