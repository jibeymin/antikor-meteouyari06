import { useEffect, useState } from "react";

import {
  MapPin,
  Clock,
  RefreshCw,
  AlertCircle,
  ExternalLink,
  Database,
  Radio,
} from "lucide-react";

import DaySelector from "../components/DaySelector.jsx";
import WarningOverview from "../components/WarningOverview.jsx";
import WarningLevelCards from "../components/WarningLevelCards.jsx";
import AnkaraMap from "../components/AnkaraMap.jsx";
import DistrictGrid from "../components/DistrictGrid.jsx";
import DistrictDetailModal from "../components/DistrictDetailModal.jsx";

import useAnkaraWarnings from "../hooks/useAnkaraWarnings.js";
import useAdiyamanWarnings from "../hooks/useAdiyamanWarnings.js";

import { getDashboardProvince } from "../constants/dashboardProvinces.js";

import {
  formatDate,
  formatDateTime,
  getIstanbulDate,
  getRelativeTime,
} from "../utils/formatters.js";

const MAX_DATA_AGE = 14 * 60 * 60 * 1000;

/* =====================================================
   DATE HELPERS
   ===================================================== */

function getSelectedDate(snapshotDate, selectedDay) {
  if (!snapshotDate || !/^\d{4}-\d{2}-\d{2}$/.test(snapshotDate)) {
    return "Tarih bilinmiyor";
  }

  const date = new Date(`${snapshotDate}T12:00:00Z`);

  if (Number.isNaN(date.getTime())) {
    return "Tarih bilinmiyor";
  }

  if (selectedDay === 2) {
    date.setUTCDate(date.getUTCDate() + 1);
  }

  return formatDate(date);
}

/* =====================================================
   LOADING SKELETON
   ===================================================== */

function DashboardSkeleton() {
  return (
    <div
      className="dashboard-loading"
      role="status"
      aria-label="Meteorolojik veriler yükleniyor"
    >
      <span className="visually-hidden">Veriler yükleniyor...</span>

      <div className="skeleton skeleton-overview" />

      <div className="warning-level-grid">
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="skeleton skeleton-warning-card" />
        ))}
      </div>
    </div>
  );
}

/* =====================================================
   PROVINCE DASHBOARD
   ===================================================== */

export default function Dashboard({ city = "ankara" }) {
  return city === "adiyaman" ? <AdiyamanDashboard /> : <AnkaraDashboard />;
}

function AnkaraDashboard() {
  const weather = useAnkaraWarnings();

  return <DashboardContent weather={weather} city="ankara" />;
}

function AdiyamanDashboard() {
  const weather = useAdiyamanWarnings();

  return <DashboardContent weather={weather} city="adiyaman" />;
}

/* =====================================================
   SHARED DASHBOARD CONTENT
   ===================================================== */

function DashboardContent({ weather, city }) {
  const provinceConfig = getDashboardProvince(city);

  const {
    data,
    dayData,

    selectedDay,
    changeDay,

    districts,
    summary,

    loading,
    refreshing,
    error,
    refresh,

    generatedAt,
    snapshotDate,
  } = weather;

  const [now, setNow] = useState(Date.now);

  const [selectedDistrictId, setSelectedDistrictId] = useState(null);

  /* =====================================================
     DISTRICT SELECTION
     ===================================================== */

  function handleDistrictSelect(district) {
    setSelectedDistrictId(String(district.merkezId));
  }

  function handleDistrictClose() {
    setSelectedDistrictId(null);
  }

  const selectedDistrict = districts.find(
    (district) => String(district.merkezId) === selectedDistrictId,
  );

  const todayDistrict = data?.today?.districts?.find(
    (district) => String(district.merkezId) === selectedDistrictId,
  );

  const tomorrowDistrict = data?.tomorrow?.districts?.find(
    (district) => String(district.merkezId) === selectedDistrictId,
  );

  /* =====================================================
     DATA FRESHNESS
     ===================================================== */

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, 60000);

    return () => window.clearInterval(interval);
  }, []);

  const generatedTime = Date.parse(generatedAt);

  const dataAge = now - generatedTime;

  const isStale =
    Boolean(data) &&
    (snapshotDate !== getIstanbulDate(new Date(now)) ||
      !Number.isFinite(generatedTime) ||
      dataAge > MAX_DATA_AGE ||
      dataAge < -5 * 60 * 1000 ||
      Boolean(error));

  const selectedDate = getSelectedDate(snapshotDate, selectedDay);

  return (
    <div className="dashboard">
      {/* ===============================================
          PAGE HEADER
          =============================================== */}

      <section className="dashboard-header">
        <div className="dashboard-eyebrow">
          <MapPin size={15} />

          <span>
            {provinceConfig.plate}
            {" / "}
            {provinceConfig.name.toLocaleUpperCase("tr-TR")}
            {" / TÜRKİYE"}
          </span>
        </div>

        <h1>Meteorolojik Uyarı Merkezi</h1>

        <p>
          {provinceConfig.name} ili genelindeki {provinceConfig.districtCount}{" "}
          ilçeye ait meteorolojik uyarıları, tehlike seviyelerini ve günlük
          durum bilgilerini takip edin.
        </p>
      </section>

      {/* ===============================================
          TOOLBAR
          =============================================== */}

      <section className="dashboard-toolbar">
        <div className="dashboard-day-control">
          <DaySelector selectedDay={selectedDay} onChange={changeDay} />

          {data && (
            <span className="dashboard-selected-date">{selectedDate}</span>
          )}
        </div>

        <div className="dashboard-toolbar-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => refresh(false)}
            disabled={loading || refreshing}
            title="Son yayımlanan JSON kaydını tekrar yükle"
          >
            <Database size={16} />
            Veriyi Yenile
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => refresh(true)}
            disabled={loading || refreshing}
          >
            <RefreshCw size={16} className={refreshing ? "is-spinning" : ""} />

            {refreshing ? "Yenileniyor..." : "Canlı Yenile"}
          </button>
        </div>
      </section>

      {/* ===============================================
          LOADING STATE
          =============================================== */}

      {loading && <DashboardSkeleton />}

      {/* ===============================================
          ERROR STATE
          =============================================== */}

      {error && (
        <section className="state-card is-error" role="alert">
          <div className="state-icon">
            <AlertCircle size={26} />
          </div>

          <h3>{data ? "Veriler güncellenemedi" : "Veriler yüklenemedi"}</h3>

          <p>{error}</p>

          {data && <p>Son başarılı veri kaydı gösterilmektedir.</p>}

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

      {/* ===============================================
          MAIN DASHBOARD
          =============================================== */}

      {!loading && data && dayData && (
        <>
          {/* STALE DATA NOTICE */}

          {isStale && (
            <div className="snapshot-notice" role="status">
              <AlertCircle size={21} />

              <div>
                <strong>Güncel veri doğrulanamadı</strong>

                <p>
                  Gösterilen bilgiler son veri kaydına aittir. Güncel uyarılar
                  için MGM duyurularını kontrol edin.
                </p>
              </div>
            </div>
          )}

          {/* WARNING OVERVIEW */}

          <WarningOverview
            dayData={dayData}
            districtCount={districts.length}
            selectedDay={selectedDay}
            selectedDate={selectedDate}
            isStale={isStale}
            provinceName={provinceConfig.name}
          />

          {/* WARNING LEVEL CARDS */}

          <WarningLevelCards
            summary={summary}
            totalDistricts={districts.length}
            isStale={isStale}
            provinceName={provinceConfig.name}
          />

          {/* ===========================================
              INTERACTIVE PROVINCE MAP
              =========================================== */}

          <AnkaraMap
            key={`map-${provinceConfig.slug}`}
            city={provinceConfig.slug}
            districts={districts}
            selectedDay={selectedDay}
            isStale={isStale}
            onDistrictSelect={handleDistrictSelect}
          />

          {/* ===========================================
              DISTRICT GRID
              =========================================== */}

          <DistrictGrid
            key={`districts-${provinceConfig.slug}`}
            districts={districts}
            selectedDay={selectedDay}
            isStale={isStale}
            provinceName={provinceConfig.name}
            onDistrictSelect={handleDistrictSelect}
          />

          {/* ===========================================
              DATA INFORMATION
              =========================================== */}

          <section className="card dashboard-data-info">
            <div className="dashboard-data-item">
              <div className="dashboard-data-icon">
                <Clock size={21} />
              </div>

              <div>
                <span>Son Güncelleme</span>

                <strong>{formatDateTime(generatedAt)}</strong>

                <small>{getRelativeTime(generatedAt)}</small>
              </div>
            </div>

            <div className="dashboard-data-item">
              <div className="dashboard-data-icon">
                <Database size={21} />
              </div>

              <div>
                <span>Veri Kaynağı</span>

                <strong>Meteoroloji Genel Müdürlüğü</strong>

                <small>MGM MeteoUyarı</small>
              </div>
            </div>

            <div className="dashboard-data-item">
              <div className="dashboard-data-icon">
                <Radio size={21} />
              </div>

              <div>
                <span>Otomatik Senkronizasyon</span>

                <strong>Günde 3 kez</strong>

                <small>07:00 • 13:00 • 19:00</small>
              </div>
            </div>

            <a
              className="btn btn-secondary"
              href={`${provinceConfig.sourceUrl}&Gun=${selectedDay}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Resmî Kaynak
              <ExternalLink size={15} />
            </a>
          </section>
        </>
      )}

      {/* ===============================================
          DISTRICT DETAIL MODAL
          =============================================== */}

      {selectedDistrict && (
        <DistrictDetailModal
          key={selectedDistrict.merkezId}
          district={selectedDistrict}
          todayDistrict={todayDistrict}
          tomorrowDistrict={tomorrowDistrict}
          selectedDay={selectedDay}
          selectedDate={selectedDate}
          generatedAt={generatedAt}
          isStale={isStale}
          provinceName={provinceConfig.name}
          sourceUrl={provinceConfig.sourceUrl}
          onDayChange={changeDay}
          onClose={handleDistrictClose}
        />
      )}
    </div>
  );
}
