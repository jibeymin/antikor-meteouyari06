import { Component } from "react";

import { AlertCircle, RefreshCw } from "lucide-react";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);

    this.state = {
      hasError: false,
    };
  }

  static getDerivedStateFromError() {
    return {
      hasError: true,
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error("[Antikor MeteoUyarı]", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <section
          className="state-card is-error global-error-state"
          role="alert"
        >
          <div className="state-icon">
            <AlertCircle size={30} />
          </div>

          <h3>Beklenmeyen bir hata oluştu</h3>

          <p>Sayfa görüntülenirken bir sorun oluştu. Lütfen yeniden deneyin.</p>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => this.setState({ hasError: false })}
          >
            <RefreshCw size={17} />
            Tekrar Dene
          </button>

          <a
            href="https://www.mgm.gov.tr/meteouyari/"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary"
          >
            Resmî MGM Uyarıları
          </a>
        </section>
      );
    }

    return this.props.children;
  }
}
