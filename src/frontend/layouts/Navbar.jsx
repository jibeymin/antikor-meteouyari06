import { useEffect, useState } from "react";

import { MapPin, Globe2, History, Code2, Menu, X } from "lucide-react";

import BrandLogo from "../components/BrandLogo.jsx";
import ThemeToggle from "../components/ThemeToggle.jsx";

const navigationItems = [
  {
    id: "ankara",
    label: "Ankara",
    plate: "06",
    icon: MapPin,
  },
  {
    id: "adiyaman",
    label: "Adıyaman",
    plate: "02",
    icon: MapPin,
  },
  {
    id: "turkiye",
    label: "Türkiye Geneli",
    icon: Globe2,
  },
  {
    id: "arsiv",
    label: "Uyarı Arşivi",
    icon: History,
  },
  {
    id: "api",
    label: "API",
    icon: Code2,
  },
];

export default function Navbar({ activePage }) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [activePage]);

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <BrandLogo activePage={activePage} />

        <nav
          id="main-navigation"
          className={`navbar-navigation ${menuOpen ? "is-open" : ""}`}
          aria-label="Ana navigasyon"
        >
          {navigationItems.map((item) => {
            const Icon = item.icon;

            const isActive = activePage === item.id;

            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={`navbar-link ${isActive ? "is-active" : ""} ${
                  item.plate ? "navbar-province-link" : ""
                }`}
                aria-current={isActive ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
              >
                <Icon size={17} strokeWidth={1.8} />

                {item.plate && (
                  <span className="navbar-plate">{item.plate}</span>
                )}

                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        <div className="navbar-actions">
          <ThemeToggle />

          <button
            type="button"
            className="btn-icon navbar-menu-toggle"
            onClick={() => setMenuOpen((previous) => !previous)}
            aria-label={menuOpen ? "Menüyü kapat" : "Menüyü aç"}
            aria-expanded={menuOpen}
            aria-controls="main-navigation"
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
    </header>
  );
}
