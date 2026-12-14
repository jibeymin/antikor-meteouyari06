import { useState, useEffect, useRef } from "react";

import { Copy, Check, ChevronDown, ExternalLink, Play } from "lucide-react";

import { getEndpointUrl } from "../constants/apiEndpoints.js";

export default function ApiEndpointCard({ endpoint, onTest }) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");

  const timerRef = useRef(null);

  useEffect(() => {
    return () => clearTimeout(timerRef.current);
  }, []);

  async function copyEndpoint() {
    try {
      await navigator.clipboard.writeText(getEndpointUrl(endpoint.path));

      setCopied(true);
      setCopyError("");

      clearTimeout(timerRef.current);

      timerRef.current = setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      setCopyError("Adres kopyalanamadı.");
    }
  }

  return (
    <article className="card api-endpoint-card">
      <div className="api-endpoint-header">
        <span className="api-method">{endpoint.method}</span>

        <code>{endpoint.path}</code>

        <button
          type="button"
          className="btn-icon"
          aria-label="API adresini kopyala"
          title="Adresi kopyala"
          onClick={copyEndpoint}
        >
          {copied ? <Check size={18} /> : <Copy size={18} />}
        </button>

        <button
          type="button"
          className="btn-icon"
          aria-label="Endpoint detayları"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          <ChevronDown
            size={20}
            className={expanded ? "api-chevron-open" : ""}
          />
        </button>
      </div>

      {copyError && (
        <p role="alert" className="api-copy-error">
          {copyError}
        </p>
      )}

      <div className="api-endpoint-description">
        <h3>{endpoint.title}</h3>

        <p>{endpoint.description}</p>
      </div>

      {expanded && (
        <div className="api-endpoint-details">
          <h4>Query Parametreleri</h4>

          {endpoint.params.length > 0 ? (
            <div className="api-table-wrapper">
              <table className="api-parameter-table">
                <thead>
                  <tr>
                    <th>Parametre</th>
                    <th>Tip</th>
                    <th>Açıklama</th>
                  </tr>
                </thead>

                <tbody>
                  {endpoint.params.map((param) => (
                    <tr key={param.name}>
                      <td>
                        <code>{param.name}</code>
                      </td>

                      <td>{param.type}</td>

                      <td>{param.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-muted">Bu endpoint parametre gerektirmez.</p>
          )}

          <h4>Örnek İstek</h4>

          <div className="api-code-block">
            <code>GET {endpoint.example}</code>
          </div>
        </div>
      )}

      <div className="api-endpoint-actions">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => onTest(endpoint.id)}
        >
          <Play size={15} />
          API'yi Test Et
        </button>

        <a
          href={getEndpointUrl(endpoint.example)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-secondary"
        >
          JSON Aç
          <ExternalLink size={15} />
        </a>
      </div>
    </article>
  );
}
