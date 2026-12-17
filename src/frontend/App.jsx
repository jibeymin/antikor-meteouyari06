import { useEffect, useState } from "react";

import MainLayout from "./layouts/MainLayout.jsx";

import Dashboard from "./pages/Dashboard.jsx";
import TurkeyPage from "./pages/TurkeyPage.jsx";
import HistoryPage from "./pages/HistoryPage.jsx";
import ApiPage from "./pages/ApiPage.jsx";

import ErrorBoundary from "./components/ErrorBoundary.jsx";

const validPages = ["ankara", "adiyaman", "turkiye", "arsiv", "api"];

const pageTitles = {
  ankara: "Ankara (06)",
  adiyaman: "Adıyaman (02)",
  turkiye: "Türkiye Geneli",
  arsiv: "Uyarı Arşivi",
  api: "API Dokümantasyonu",
};

function getActivePage() {
  const page = window.location.hash.replace("#", "").trim();

  return validPages.includes(page) ? page : "ankara";
}

export default function App() {
  const [activePage, setActivePage] = useState(getActivePage);

  useEffect(() => {
    function handleHashChange() {
      setActivePage(getActivePage());

      window.scrollTo({
        top: 0,
        behavior: "instant",
      });
    }

    window.addEventListener("hashchange", handleHashChange);

    return () => {
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, []);

  useEffect(() => {
    document.title = `${pageTitles[activePage]} | Antikor MeteoUyarı 06`;
  }, [activePage]);

  function renderPage() {
    switch (activePage) {
      case "adiyaman":
        return <Dashboard key="adiyaman" city="adiyaman" />;

      case "turkiye":
        return <TurkeyPage />;

      case "arsiv":
        return <HistoryPage />;

      case "api":
        return <ApiPage />;

      case "ankara":
      default:
        return <Dashboard key="ankara" city="ankara" />;
    }
  }

  return (
    <MainLayout activePage={activePage}>
      <ErrorBoundary key={activePage}>{renderPage()}</ErrorBoundary>
    </MainLayout>
  );
}
