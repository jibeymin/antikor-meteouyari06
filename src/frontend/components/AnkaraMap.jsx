import { useEffect, useRef, useState } from "react";

import DOMPurify from "dompurify";

import {
  MapPin,
  Map,
  AlertCircle,
  MousePointerClick,
  RefreshCw,
} from "lucide-react";

import { getAnkaraMap, getAdiyamanMapSvg } from "../services/meteoService.js";

import { getDashboardProvince } from "../constants/dashboardProvinces.js";

import { LEVEL_ORDER, getWarningLevel } from "../constants/warningLevels.js";

const SVG_NS = "http://www.w3.org/2000/svg";

export default function AnkaraMap({
  city = "ankara",
  districts = [],
  isStale = false,
  selectedDay = 1,
  onDistrictSelect,
}) {
  const provinceConfig = getDashboardProvince(city);

  const mapRef = useRef(null);

  const [svgText, setSvgText] = useState(null);
  const [loading, setLoading] = useState(true);

  const [loadError, setLoadError] = useState(null);
  const [mapError, setMapError] = useState(null);

  const [retryKey, setRetryKey] = useState(0);

  const [hoveredId, setHoveredId] = useState(null);
  const [selectedId, setSelectedId] = useState(null);

  const callbackRef = useRef(onDistrictSelect);

  useEffect(() => {
    callbackRef.current = onDistrictSelect;
  }, [onDistrictSelect]);

  /* =====================================================
     SVG LOADING
     ===================================================== */

  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    async function loadMap() {
      setLoading(true);
      setLoadError(null);
      setMapError(null);
      setSvgText(null);

      try {
        const getMap =
          provinceConfig.slug === "adiyaman" ? getAdiyamanMapSvg : getAnkaraMap;

        const result = await getMap({
          signal: controller.signal,
        });

        if (active) {
          setSvgText(result);
        }
      } catch (error) {
        if (active && error.name !== "AbortError") {
          setLoadError(`${provinceConfig.name} ilçe haritası yüklenemedi.`);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadMap();

    return () => {
      active = false;
      controller.abort();
    };
  }, [retryKey, provinceConfig]);

  /* =====================================================
     SVG RENDERING
     ===================================================== */

  useEffect(() => {
    const container = mapRef.current;

    if (!svgText || !container) {
      return;
    }

    setMapError(null);
    setHoveredId(null);

    container.replaceChildren();

    try {
      const sanitizedSvg = DOMPurify.sanitize(svgText, {
        USE_PROFILES: {
          svg: true,
          svgFilters: false,
        },

        FORBID_TAGS: [
          "script",
          "foreignObject",
          "iframe",
          "style",
          "image",
          "a",
        ],

        FORBID_ATTR: ["style", "href", "xlink:href"],
      });

      const template = document.createElement("template");

      template.innerHTML = sanitizedSvg;

      const originalSvg = template.content.querySelector("svg");

      if (!originalSvg || originalSvg.namespaceURI !== SVG_NS) {
        throw new Error("SVG harita dosyası geçersiz.");
      }

      const svg = originalSvg.cloneNode(true);

      /* RESPONSIVE SVG */

      if (!svg.hasAttribute("viewBox")) {
        const width = Number.parseFloat(svg.getAttribute("width"));

        const height = Number.parseFloat(svg.getAttribute("height"));

        if (
          Number.isFinite(width) &&
          Number.isFinite(height) &&
          width > 0 &&
          height > 0
        ) {
          svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
        } else {
          throw new Error("SVG harita boyutları belirlenemedi.");
        }
      }

      svg.removeAttribute("width");
      svg.removeAttribute("height");

      svg.setAttribute("preserveAspectRatio", "xMidYMid meet");

      svg.setAttribute("role", "group");

      svg.setAttribute(
        "aria-label",
        `${provinceConfig.name} interaktif ilçe haritası`,
      );

      svg.classList.add("ankara-svg-map");

      /* DISTRICT MATCHING */

      const elementsById = new MapConstructor(
        Array.from(svg.querySelectorAll("[id]")).map((element) => [
          element.id,
          element,
        ]),
      );

      const matches = districts.map((district) => ({
        district,
        element: elementsById.get(String(district.merkezId)),
      }));

      const missingDistricts = matches.filter(
        ({ element }) =>
          !element || !["path", "polygon", "g"].includes(element.localName),
      );

      const uniqueDistrictIds = new Set(
        districts.map((district) => String(district.merkezId)),
      );

      if (
        districts.length !== provinceConfig.districtCount ||
        uniqueDistrictIds.size !== provinceConfig.districtCount ||
        missingDistricts.length > 0
      ) {
        throw new Error(
          `${provinceConfig.name} SVG haritasındaki ilçe kimlikleri veri kayıtlarıyla eşleşmedi.`,
        );
      }

      /* DISTRICT COLORS AND EVENTS */

      matches.forEach(({ district, element }) => {
        const districtId = String(district.merkezId);

        const level = getWarningLevel(district.level);

        const color = isStale ? "var(--map-neutral)" : level.color;

        const shapes =
          element.localName === "g"
            ? Array.from(element.querySelectorAll("path, polygon"))
            : [element];

        if (shapes.length === 0) {
          throw new Error(`${district.ilce} harita alanı bulunamadı.`);
        }

        element.classList.add("map-district");

        element.setAttribute("data-district-id", districtId);

        element.setAttribute("tabindex", "0");
        element.setAttribute("role", "button");
        element.setAttribute("aria-pressed", "false");

        element.setAttribute(
          "aria-label",
          `${district.ilce}: ${
            isStale ? `Son kayıt, ${level.label}` : level.label
          }`,
        );

        shapes.forEach((shape) => {
          shape.classList.add("map-district-shape");

          shape.setAttribute("fill", color);

          shape.setAttribute("stroke", "var(--map-border)");

          shape.setAttribute("stroke-width", "1.2");

          shape.setAttribute("vector-effect", "non-scaling-stroke");

          shape.setAttribute("stroke-linejoin", "round");
        });

        /* NATIVE SVG TOOLTIP */

        Array.from(element.children)
          .filter((child) => child.localName === "title")
          .forEach((child) => child.remove());

        const title = document.createElementNS(SVG_NS, "title");

        title.textContent = `${district.ilce} — ${
          isStale ? "Son kayıt: " : ""
        }${level.label}`;

        element.prepend(title);

        /* HOVER */

        element.addEventListener("pointerenter", () => {
          setHoveredId(districtId);
        });

        element.addEventListener("pointerleave", () => {
          setHoveredId(null);
        });

        /* KEYBOARD FOCUS */

        element.addEventListener("focus", () => {
          setHoveredId(districtId);
        });

        element.addEventListener("blur", () => {
          setHoveredId(null);
        });

        /* DISTRICT SELECTION */

        function selectDistrict() {
          setSelectedId(districtId);

          callbackRef.current?.(district);
        }

        element.addEventListener("click", selectDistrict);

        element.addEventListener("keydown", (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();

            selectDistrict();
          }
        });
      });

      container.appendChild(svg);
    } catch (error) {
      container.replaceChildren();

      setMapError(error.message || "Harita görüntülenemedi.");
    }

    return () => {
      container.replaceChildren();
    };
  }, [svgText, districts, isStale, provinceConfig]);

  /* =====================================================
     SELECTED DISTRICT STYLE
     ===================================================== */

  useEffect(() => {
    const container = mapRef.current;

    if (!container) {
      return;
    }

    container.querySelectorAll("[data-district-id]").forEach((element) => {
      const active = element.getAttribute("data-district-id") === selectedId;

      element.classList.toggle("is-selected", active);

      element.setAttribute("aria-pressed", String(active));
    });
  }, [selectedId, svgText, districts, isStale]);

  /* =====================================================
     DISTRICT INFORMATION
     ===================================================== */

  const activeDistrictId = hoveredId ?? selectedId;

  const activeDistrict = districts.find(
    (district) => String(district.merkezId) === activeDistrictId,
  );

  const activeLevel = getWarningLevel(activeDistrict?.level);

  const ActiveIcon = activeLevel.icon;

  const error = loadError || mapError;

  return (
    <section
      className="card ankara-map-card"
      aria-labelledby="ankara-map-title"
    >
      {/* HEADER */}

      <div className="ankara-map-header">
        <div>
          <h2 id="ankara-map-title" className="section-title">
            {provinceConfig.name} İlçe Haritası
          </h2>

          <p className="section-description">
            İlçelerin meteorolojik uyarı seviyelerini harita üzerinde inceleyin.
          </p>
        </div>

        <div className="map-day-badge">
          <MapPin size={15} />

          <span>
            {isStale ? "Son Kayıt" : selectedDay === 1 ? "Bugün" : "Yarın"}
          </span>
        </div>
      </div>

      {/* STALE DATA NOTICE */}

      {isStale && (
        <div className="snapshot-notice" role="status">
          <AlertCircle size={18} />

          <span>
            Güncel veri doğrulanamadığı için harita nötr renkte gösteriliyor.
          </span>
        </div>
      )}

      {/* LOADING */}

      {loading && (
        <div className="map-loading" role="status">
          <div className="spinner" />

          <span>Harita yükleniyor...</span>
        </div>
      )}

      {/* ERROR */}

      {error && (
        <div className="state-card is-error" role="alert">
          <div className="state-icon">
            <AlertCircle size={26} />
          </div>

          <h3>Harita görüntülenemedi</h3>

          <p>{error}</p>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setRetryKey((value) => value + 1)}
          >
            <RefreshCw size={16} />
            Tekrar Dene
          </button>
        </div>
      )}

      {/* SVG CONTAINER */}

      <div className="ankara-map-viewport" hidden={loading || Boolean(error)}>
        <div ref={mapRef} className="ankara-map-svg-container" />
      </div>

      {!loading && !error && (
        <>
          {/* LEGEND */}

          <div className="map-legend">
            {LEVEL_ORDER.map((key) => {
              const level = getWarningLevel(key);

              const Icon = level.icon;

              return (
                <div key={key} className={`map-legend-item level-${key}`}>
                  <span className="map-legend-color" />

                  <Icon size={15} />

                  <span>{level.label}</span>
                </div>
              );
            })}
          </div>

          {/* DISTRICT INFORMATION */}

          {activeDistrict ? (
            <div
              className={`map-district-info level-${
                isStale ? "unknown" : activeLevel.key
              }`}
            >
              <div className="map-district-info-icon">
                <ActiveIcon size={28} />
              </div>

              <div className="map-district-info-content">
                <span>{isStale ? "Son İlçe Kaydı" : "İlçe Durumu"}</span>

                <h3>{activeDistrict.ilce}</h3>

                <p>{activeLevel.label}</p>
              </div>

              <div className="map-district-info-meta">
                <strong>
                  {Array.isArray(activeDistrict.alerts)
                    ? activeDistrict.alerts.length
                    : "—"}
                </strong>

                <span>Uyarı Kaydı</span>
              </div>
            </div>
          ) : (
            <div className="map-instruction">
              <MousePointerClick size={19} />

              <span>
                Bilgileri görmek için bir ilçenin üzerine gelin veya ilçeye
                dokunun.
              </span>
            </div>
          )}

          <div className="map-source">
            <Map size={14} />

            <span>Harita ve uyarı verileri: Meteoroloji Genel Müdürlüğü</span>
          </div>
        </>
      )}
    </section>
  );
}

/*
 * Lucide Map ikonu ile JavaScript Map sınıfının
 * isim çakışmasını önler.
 */
const MapConstructor = globalThis.Map;
