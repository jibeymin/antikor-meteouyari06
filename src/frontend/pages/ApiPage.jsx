import { useState } from "react";

import {
  Code2,
  Server,
  Database,
  Globe2,
  ExternalLink,
  FileJson,
  Info,
} from "lucide-react";

import ApiEndpointCard from "../components/ApiEndpointCard.jsx";
import ApiPlayground from "../components/ApiPlayground.jsx";

import {
  API_ENDPOINTS,
  STATIC_ENDPOINTS,
  getApiBaseUrl,
  getEndpointUrl,
} from "../constants/apiEndpoints.js";

const stats = [
  {
    label: "REST Endpoint",
    value: API_ENDPOINTS.length,
    icon: Server,
  },
  {
    label: "Veri Formatı",
    value: "JSON",
    icon: FileJson,
  },
  {
    label: "CORS",
    value: "Açık",
    icon: Globe2,
  },
];

export default function ApiPage() {
  const [endpointId, setEndpointId] = useState("ankara");

  function handleTest(endpoint) {
    setEndpointId(endpoint);

    document.getElementById("api-playground")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  return (
    <div className="dashboard api-page">
      <section className="dashboard-header">
        <div className="dashboard-eyebrow">
          <Code2 size={15} />
          ANTİKOR / DEVELOPER CENTER
        </div>

        <h1>API Dokümantasyonu</h1>

        <p>
          Ankara, Adıyaman ve Türkiye genelindeki meteorolojik uyarı verilerini
          web, mobil ve masaüstü uygulamalarınıza entegre edin.
        </p>
      </section>

      <div className="api-stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <article key={stat.label} className="card api-stat-card">
              <div className="state-icon">
                <Icon size={26} />
              </div>

              <strong>{stat.value}</strong>

              <span>{stat.label}</span>
            </article>
          );
        })}
      </div>

      <section className="card api-base-card">
        <h2 className="section-title">Base URL</h2>

        <p className="section-description">
          API isteklerinizde kullanılacak sunucu adresi.
        </p>

        <div className="api-code-block">
          <code>{getApiBaseUrl()}</code>
        </div>

        {import.meta.env.DEV && !import.meta.env.VITE_API_BASE_URL && (
          <div className="history-information">
            <Info size={20} />

            <div>
              <strong>Yerel geliştirme ortamı</strong>

              <p>
                Vite sunucusu statik JSON dosyalarını sunar. REST API istekleri
                için Vercel geliştirme sunucusu veya canlı API adresi
                yapılandırılmalıdır.
              </p>
            </div>
          </div>
        )}
      </section>

      <section className="district-section">
        <div className="section-heading">
          <h2 className="section-title">REST API Endpoints</h2>

          <p className="section-description">
            Kullanılabilir meteorolojik veri servisleri.
          </p>
        </div>

        <div className="api-endpoints-list">
          {API_ENDPOINTS.map((endpoint) => (
            <ApiEndpointCard
              key={endpoint.id}
              endpoint={endpoint}
              onTest={handleTest}
            />
          ))}
        </div>
      </section>

      <ApiPlayground endpointId={endpointId} onEndpointChange={setEndpointId} />

      <section className="district-section">
        <div className="section-heading">
          <h2 className="section-title">Statik CDN Verileri</h2>

          <p className="section-description">
            Bot tarafından güncellenen statik JSON ve SVG dosyaları.
          </p>
        </div>

        <div className="api-static-grid">
          {STATIC_ENDPOINTS.map((item) => (
            <article key={item.path} className="card api-static-card">
              <div className="state-icon">
                <Database size={23} />
              </div>

              <h3>{item.title}</h3>

              <p>{item.description}</p>

              <code>{item.path}</code>

              <a
                href={getEndpointUrl(item.path)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary"
              >
                Dosyayı Aç
                <ExternalLink size={15} />
              </a>
            </article>
          ))}
        </div>
      </section>

      <section className="card api-integration-card">
        <h2 className="section-title">
          JavaScript Entegrasyonu
        </h2>

        <p className="section-description">
          Ankara ve Adıyaman meteorolojik uyarılarını
          almak için örnek API istekleri.
        </p>

        <h3 className="section-title">
          Ankara (06)
        </h3>

        <pre className="api-response-code">
          <code>
            {`const response = await fetch(
        "${getApiBaseUrl()}/api/ankara?gun=1"
      );

      if (!response.ok) {
        throw new Error("Veriler alınamadı");
      }

      const data = await response.json();

      console.log(data);`}
          </code>
        </pre>

        <h3 className="section-title">
          Adıyaman (02)
        </h3>

        <pre className="api-response-code">
          <code>
            {`const response = await fetch(
        "${getApiBaseUrl()}/api/adiyaman?gun=1"
      );

      if (!response.ok) {
        throw new Error("Veriler alınamadı");
      }

      const data = await response.json();

      console.log(data);`}
          </code>
        </pre>
      </section>

      <div className="history-information">
        <Info size={21} />

        <div>
          <strong>Veri Kaynağı ve Kullanım</strong>

          <p>
            Meteorolojik veriler MGM kaynaklarından alınmaktadır. Uygulamalarda
            güncelleme zamanı mutlaka gösterilmeli, eksik veya eski veriler
            güncel tehlikesiz durum olarak değerlendirilmemelidir.
          </p>
        </div>
      </div>
    </div>
  );
}
