import { LEVEL_ORDER, getWarningLevel } from "../constants/warningLevels.js";

export default function WarningLevelCards({
  summary,
  totalDistricts,
  isStale = false,
  provinceName = "Ankara",
}) {
  if (!summary || !totalDistricts) {
    return null;
  }

  return (
    <section
      className="warning-level-section"
      aria-labelledby="warning-level-title"
    >
      <div className="section-heading">
        <h2 id="warning-level-title" className="section-title">
          Uyarı Seviyeleri
        </h2>

        <p className="section-description">
          {isStale
            ? "Son veri kaydındaki ilçe dağılımı."
            : `${provinceName} ilçelerinin meteorolojik uyarı seviyelerine göre dağılımı.`}
        </p>
      </div>

      <div className="warning-level-grid">
        {LEVEL_ORDER.map((key) => {
          const level = getWarningLevel(key);

          const Icon = level.icon;

          const count = Number.isInteger(summary[key]) ? summary[key] : null;

          const percentage =
            count !== null
              ? Math.min(100, Math.max(0, (count / totalDistricts) * 100))
              : null;

          const formattedPercentage =
            percentage !== null
              ? new Intl.NumberFormat("tr-TR", {
                  maximumFractionDigits: 1,
                }).format(percentage)
              : "—";

          return (
            <article
              key={key}
              className={`card warning-level-card level-${key}`}
            >
              <div className="warning-level-accent" aria-hidden="true" />

              <div className="warning-level-card-top">
                <div className="warning-level-icon">
                  <Icon size={25} strokeWidth={1.8} />
                </div>

                <strong className="warning-level-count">{count ?? "—"}</strong>
              </div>

              <div className="warning-level-card-content">
                <h3>{level.shortLabel}</h3>

                <span>{level.label}</span>
              </div>

              <div className="warning-level-progress">
                <div
                  className="warning-level-progress-fill"
                  style={{
                    width: `${percentage ?? 0}%`,
                  }}
                />
              </div>

              <div className="warning-level-card-bottom">
                <span>{count ?? "—"} ilçe</span>

                <strong>
                  {percentage !== null ? `%${formattedPercentage}` : "—"}
                </strong>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
