import { useState, useRef, useEffect } from "react";

import { Play, Code2, Copy, Check, Clock, AlertCircle } from "lucide-react";

import {
  API_ENDPOINTS,
  STATIC_ENDPOINTS,
  getEndpointUrl,
} from "../constants/apiEndpoints.js";

const TEST_ENDPOINTS = [
  ...API_ENDPOINTS,
  ...STATIC_ENDPOINTS.filter((item) => item.path.endsWith(".json")).map(
    (item) => ({
      ...item,
      id: item.path,
      params: [],
    }),
  ),
];

export default function ApiPlayground({ endpointId, onEndpointChange }) {
  const [params, setParams] = useState({});
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const controllerRef = useRef(null);
  const copyTimerRef = useRef(null);

  const endpoint =
    TEST_ENDPOINTS.find((item) => item.id === endpointId) ?? TEST_ENDPOINTS[0];

 useEffect(() => {
   return () => {
     const controller = controllerRef.current;

     controllerRef.current = null;

     controller?.abort();

     clearTimeout(copyTimerRef.current);
   };
 }, []);

 useEffect(() => {
   const previousController = controllerRef.current;

   controllerRef.current = null;

   previousController?.abort();

   clearTimeout(copyTimerRef.current);

   setParams({});
   setResponse(null);
   setLoading(false);
   setError("");
   setCopied(false);
 }, [endpointId]);

  const query = new URLSearchParams();

  endpoint.params.forEach((param) => {
    const value = params[param.name];

    if (value !== undefined && value.trim() !== "") {
      query.set(param.name, value.trim());
    }
  });

  const queryString = query.toString();

  const requestUrl = getEndpointUrl(
    `${endpoint.path}${queryString ? `?${queryString}` : ""}`,
  );

  async function sendRequest(event) {
    event.preventDefault();

    controllerRef.current?.abort();

    const controller = new AbortController();

    controllerRef.current = controller;

    const startTime = performance.now();

    setLoading(true);
    setError("");
    setResponse(null);
    setCopied(false);

    const timeout = setTimeout(() => {
      controller.abort();
    }, 20000);

    try {
      const result = await fetch(requestUrl, {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
        cache: "no-store",
        signal: controller.signal,
      });

      const contentType = result.headers.get("content-type") || "";

      if (!contentType.includes("json")) {
        throw new Error(
          `HTTP ${result.status}: Sunucu JSON yanıtı döndürmedi.`,
        );
      }

      const body = await result.json();

      if (controllerRef.current !== controller) {
        return;
      }

      setResponse({
        status: result.status,
        ok: result.ok,
        duration: Math.round(performance.now() - startTime),
        body,
      });
    } catch (err) {
      if (controllerRef.current === controller) {
        setError(
          err.name === "AbortError"
            ? "İstek iptal edildi veya zaman aşımına uğradı."
            : err.message || "API isteği başarısız.",
        );
      }
    } finally {
      clearTimeout(timeout);

      if (controllerRef.current === controller) {
        setLoading(false);
      }
    }
  }

  async function copyResponse() {
    if (!response) return;

    try {
      await navigator.clipboard.writeText(
        JSON.stringify(response.body, null, 2),
      );

      setCopied(true);

      clearTimeout(copyTimerRef.current);

      copyTimerRef.current = setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      setError("JSON yanıtı kopyalanamadı.");
    }
  }

  const formattedResponse = response
    ? JSON.stringify(response.body, null, 2)
    : "";

  const MAX_PREVIEW_LENGTH = 50000;

  return (
    <section id="api-playground" className="card api-playground">
      <div className="api-playground-heading">
        <div className="state-icon">
          <Code2 size={26} />
        </div>

        <div>
          <h2 className="section-title">API Playground</h2>

          <p className="section-description">
            Endpoint seçin ve gerçek JSON yanıtını inceleyin.
          </p>
        </div>
      </div>

      <form className="api-playground-form" onSubmit={sendRequest}>
        <div className="history-form-field">
          <label htmlFor="api-endpoint-select">Endpoint</label>

          <select
            id="api-endpoint-select"
            className="select"
            value={endpoint.id}
            disabled={loading}
            onChange={(event) => onEndpointChange(event.target.value)}
          >
            {TEST_ENDPOINTS.map((item) => (
              <option key={item.id} value={item.id}>
                GET {item.path}
              </option>
            ))}
          </select>
        </div>

        {endpoint.params.length > 0 && (
          <div className="api-playground-parameters">
            {endpoint.params.map((param) => (
              <div className="history-form-field" key={param.name}>
                <label htmlFor={`api-param-${param.name}`}>{param.name}</label>

                {param.values ? (
                  <select
                    id={`api-param-${param.name}`}
                    className="select"
                    value={params[param.name] ?? ""}
                    onChange={(event) => {
                      setParams((previous) => ({
                        ...previous,
                        [param.name]: event.target.value,
                      }));
                    }}
                  >
                    <option value="">Belirtilmedi</option>

                    {param.values.map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id={`api-param-${param.name}`}
                    className="input"
                    type={param.type === "date" ? "date" : "text"}
                    value={params[param.name] ?? ""}
                    placeholder={param.placeholder}
                    onChange={(event) => {
                      setParams((previous) => ({
                        ...previous,
                        [param.name]: event.target.value,
                      }));
                    }}
                  />
                )}

                <small className="text-muted">{param.description}</small>
              </div>
            ))}
          </div>
        )}

        <div className="api-request-url">
          <span className="api-method">GET</span>
          <code>{requestUrl}</code>
        </div>

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? <span className="spinner" /> : <Play size={16} />}

          {loading ? "İstek gönderiliyor..." : "İsteği Gönder"}
        </button>
      </form>

      {error && (
        <div className="api-response-error" role="alert">
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      <div className="api-response">
        <div className="api-response-header">
          <h3>JSON Response</h3>

          {response && (
            <div className="api-response-meta">
              <span
                className={`api-http-status ${
                  response.ok ? "is-success" : "is-error"
                }`}
              >
                HTTP {response.status}
              </span>

              <span>
                <Clock size={14} />
                {response.duration} ms
              </span>

              <button
                type="button"
                className="btn-icon"
                aria-label="JSON yanıtını kopyala"
                onClick={copyResponse}
              >
                {copied ? <Check size={17} /> : <Copy size={17} />}
              </button>
            </div>
          )}
        </div>

        <pre className="api-response-code">
          <code>
            {loading
              ? "Sunucu yanıtı bekleniyor..."
              : response
                ? formattedResponse.slice(0, MAX_PREVIEW_LENGTH)
                : "// API yanıtı burada görüntülenecek."}
          </code>
        </pre>

        {formattedResponse.length > MAX_PREVIEW_LENGTH && (
          <p className="section-description">
            Büyük yanıt nedeniyle önizleme kısaltıldı. Kopyalama butonu tam JSON
            verisini kopyalar.
          </p>
        )}
      </div>
    </section>
  );
}
