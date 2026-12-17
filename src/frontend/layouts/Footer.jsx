import {
  CloudLightning,
  ExternalLink,
  Database,
  Code2,
  ShieldCheck,
} from "lucide-react";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <div className="footer-brand-heading">
              <CloudLightning size={26} strokeWidth={1.8} />

              <h3>Antikor MeteoUyarı 06</h3>
            </div>

            <p>
              Ankara, Adıyaman ve Türkiye genelindeki meteorolojik uyarıları
              açık veri altyapısıyla takip edebileceğiniz meteorolojik uyarı
              platformu.
            </p>
          </div>

          <div className="footer-column">
            <h4>Platform</h4>

            <a href="#ankara">Ankara Uyarıları</a>

            <a href="#adiyaman">Adıyaman Uyarıları</a>

            <a href="#turkiye">Türkiye Geneli</a>

            <a href="#arsiv">Geçmiş Uyarılar</a>
          </div>

          <div className="footer-column">
            <h4>Geliştiriciler</h4>

            <a href="#api">
              <Code2 size={15} />
              API Dokümantasyonu
            </a>

            <a
              href="/data/ankara.json"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Database size={15} />
              Ankara JSON
            </a>

            <a
              href="/data/adiyaman.json"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Database size={15} />
              Adıyaman JSON
            </a>

            <a
              href="/data/turkey.json"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Database size={15} />
              Türkiye JSON
            </a>
          </div>

          <div className="footer-column">
            <h4>Veri Kaynağı</h4>

            <a
              href="https://www.mgm.gov.tr/meteouyari/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Meteoroloji Genel Müdürlüğü
              <ExternalLink size={13} />
            </a>

            <p className="footer-source-description">
              Veriler MGM kaynaklarından otomatik olarak alınmaktadır.
            </p>
          </div>
        </div>

        <div className="footer-disclaimer">
          <ShieldCheck size={19} strokeWidth={1.8} />

          <p>
            Antikor MeteoUyarı bağımsız bir veri sunum platformudur. Resmî
            meteorolojik uyarılar ve güvenlik bilgileri için MGM duyurularını
            takip ediniz.
          </p>
        </div>

        <div className="footer-bottom">
          <span>© {year} Antikor MeteoUyarı 06.</span>

          <span>Antikor Açık Veri Ekosistemi</span>
        </div>
      </div>
    </footer>
  );
}
