import { useMemo, useState } from "react";

import { Search, SlidersHorizontal, MapPin, X, SearchX } from "lucide-react";

import DistrictCard from "./DistrictCard.jsx";

import { getWarningLevel } from "../constants/warningLevels.js";

import { normalizeSearch } from "../utils/formatters.js";

const FILTERS = [
  {
    value: "all",
    label: "Tümü",
  },
  {
    value: "warnings",
    label: "Uyarı Olanlar",
  },
  {
    value: "green",
    label: "Yeşil",
  },
  {
    value: "yellow",
    label: "Sarı",
  },
  {
    value: "orange",
    label: "Turuncu",
  },
  {
    value: "red",
    label: "Kırmızı",
  },
];

const collator = new Intl.Collator("tr-TR");

export default function DistrictGrid({
  districts = [],
  selectedDay = 1,
  isStale = false,
  provinceName = "Ankara",
  onDistrictSelect,
}) {
  const [query, setQuery] = useState("");

  const [filter, setFilter] = useState("all");

  const [sortBy, setSortBy] = useState("severity");

  const counts = useMemo(() => {
    return {
      all: districts.length,

      warnings: districts.filter((district) =>
        ["yellow", "orange", "red"].includes(district.level),
      ).length,

      green: districts.filter((district) => district.level === "green").length,

      yellow: districts.filter((district) => district.level === "yellow")
        .length,

      orange: districts.filter((district) => district.level === "orange")
        .length,

      red: districts.filter((district) => district.level === "red").length,
    };
  }, [districts]);

  const filteredDistricts = useMemo(() => {
    const normalizedQuery = normalizeSearch(query);

    const result = districts.filter((district) => {
      const matchesSearch = normalizeSearch(district.ilce).includes(
        normalizedQuery,
      );

      if (!matchesSearch) {
        return false;
      }

      if (filter === "all") {
        return true;
      }

      if (filter === "warnings") {
        return ["yellow", "orange", "red"].includes(district.level);
      }

      return district.level === filter;
    });

    return result.sort((a, b) => {
      const nameOrder = collator.compare(a.ilce, b.ilce);

      if (sortBy === "name-asc") {
        return nameOrder;
      }

      if (sortBy === "name-desc") {
        return -nameOrder;
      }

      const aLevel = getWarningLevel(a.level).code ?? -1;

      const bLevel = getWarningLevel(b.level).code ?? -1;

      return bLevel - aLevel || nameOrder;
    });
  }, [districts, query, filter, sortBy]);

  function resetFilters() {
    setQuery("");
    setFilter("all");
    setSortBy("severity");
  }

  return (
    <section
      className="district-section"
      aria-labelledby="district-section-title"
    >
      {/* HEADER */}

      <div className="district-section-header">
        <div>
          <h2 id="district-section-title" className="section-title">
            İlçe Durumları
          </h2>

          <p className="section-description">
            {isStale
              ? "Son veri kaydındaki ilçe durumları."
              : `${provinceName} ili genelindeki ${districts.length} ilçeye ait meteorolojik uyarılar.`}
          </p>
        </div>

        <span className="district-count-badge">
          <MapPin size={15} />
          {districts.length} ilçe
        </span>
      </div>

      {/* SEARCH AND SORT */}

      <div className="card district-toolbar">
        <div className="district-search-row">
          <div className="input-wrapper district-search">
            <Search size={19} />

            <input
              type="search"
              className="input"
              placeholder="İlçe adı ile ara..."
              aria-label="İlçe ara"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>

          <div className="district-sort">
            <SlidersHorizontal size={17} />

            <select
              className="select"
              value={sortBy}
              aria-label="İlçeleri sırala"
              onChange={(event) => setSortBy(event.target.value)}
            >
              <option value="severity">Uyarı seviyesine göre</option>

              <option value="name-asc">İlçe adı: A - Z</option>

              <option value="name-desc">İlçe adı: Z - A</option>
            </select>
          </div>
        </div>

        {/* FILTER BUTTONS */}

        <div
          className="district-filters"
          role="group"
          aria-label="Uyarı seviyesine göre filtrele"
        >
          {FILTERS.map((item) => {
            const isActive = filter === item.value;

            const hasColor = ["green", "yellow", "orange", "red"].includes(
              item.value,
            );

            return (
              <button
                key={item.value}
                type="button"
                className={[
                  "district-filter-button",
                  isActive ? "is-active" : "",
                  hasColor ? `level-${item.value}` : "",
                ].join(" ")}
                aria-pressed={isActive}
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

      {/* RESULTS */}

      <div className="district-result-bar">
        <span aria-live="polite">
          {filteredDistricts.length} / {districts.length} ilçe gösteriliyor
          {" · "}
          {isStale ? "Son kayıt" : selectedDay === 1 ? "Bugün" : "Yarın"}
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

      {/* DISTRICT GRID */}

      {filteredDistricts.length > 0 ? (
        <div className="district-grid">
          {filteredDistricts.map((district) => (
            <DistrictCard
              key={district.merkezId}
              district={district}
              provinceName={provinceName}
              isStale={isStale}
              onSelect={onDistrictSelect}
            />
          ))}
        </div>
      ) : (
        <div className="state-card">
          <div className="state-icon">
            <SearchX size={28} />
          </div>

          <h3>Sonuç bulunamadı</h3>

          <p>Seçtiğiniz arama ve filtre kriterlerine uygun ilçe bulunamadı.</p>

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
  );
}
