import { useState } from "react";
import { CloudLightning } from "lucide-react";

export default function BrandLogo({ activePage = "ankara" }) {
  const [imageError, setImageError] = useState(false);

  const subtitles = {
    ankara: "ANKARA • 06",
    adiyaman: "ADIYAMAN • 02",
    turkiye: "TÜRKİYE GENELİ",
    arsiv: "ANKARA • ADIYAMAN",
    api: "AÇIK VERİ PLATFORMU",
  };

  const subtitle = subtitles[activePage] ?? subtitles.ankara;

  return (
    <a
      href="#ankara"
      className="brand-logo"
      aria-label="Antikor MeteoUyarı ana sayfa"
    >
      <div className="brand-logo-image">
        {!imageError ? (
          <img
            src="/assets/images/logo.png"
            alt="Antikor"
            onError={() => setImageError(true)}
          />
        ) : (
          <CloudLightning size={26} strokeWidth={1.8} aria-hidden="true" />
        )}
      </div>

      <div className="brand-logo-content">
        <span className="brand-logo-title">
          Antikor <strong>MeteoUyarı</strong>
        </span>

        <span className="brand-logo-subtitle">{subtitle}</span>
      </div>
    </a>
  );
}
