import React, { useState } from "react";
import { Menu, X, MapPin, ShieldCheck } from "lucide-react";
import { Mark } from "../shared/Brand";

export type MarketplacePage = "home" | "detail" | "inquiry";

export type MarketplaceShellProps = {
  active: MarketplacePage;
  sellerName: string;
  sellerCity: string;
  availableCount: number;
  soldCount: number;
  onNavigateHome: () => void;
  onJumpPickupInfo?: () => void;
  children: React.ReactNode;
};

export default function MarketplaceShell({
  active,
  sellerName,
  sellerCity,
  availableCount,
  soldCount,
  onNavigateHome,
  children,
}: MarketplaceShellProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const goHome = () => {
    setMenuOpen(false);
    onNavigateHome();
  };

  return (
    <div
      className="mp-shell"
      onKeyDown={(e) => {
        if (e.key === "Escape" && menuOpen) setMenuOpen(false);
      }}
    >
      <header className="mp-header">
        <div className="mp-container mp-header__inner">
          <button
            type="button"
            className="mp-brand"
            onClick={goHome}
          >
            <Mark size={34} color="currentColor" />
            <span className="mp-brand__text">
              <strong>{sellerName}</strong>
              <small>Local Marketplace · {sellerCity}</small>
            </span>
          </button>

          <nav className="mp-nav" aria-label="Marketplace navigation">
            <button
              type="button"
              className="mp-nav__link"
              aria-current={active === "home" ? "page" : undefined}
              onClick={goHome}
            >
              Catalog
            </button>
            <span className="mp-nav__pill" aria-label="Inventory summary">
              {availableCount} available · {soldCount} sold
            </span>
          </nav>

          <button
            type="button"
            className="mp-menu-btn"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {menuOpen && (
          <nav className="mp-drawer" aria-label="Mobile marketplace navigation">
            <div className="mp-container mp-drawer__inner">
              <button
                type="button"
                className="mp-drawer__link"
                aria-current={active === "home" ? "page" : undefined}
                onClick={goHome}
              >
                Browse catalog ({availableCount} available)
              </button>
              <p className="mp-drawer__meta">
                Local pickup in {sellerCity} · Cash (CAD) or Interac e-Transfer
                (CAD) in person only.
              </p>
            </div>
          </nav>
        )}
      </header>

      <main id="main" tabIndex={-1} className="mp-main">
        {children}
      </main>

      <footer className="mp-footer">
        <div className="mp-container mp-footer__inner">
          <div className="mp-footer__item">
            <MapPin size={16} aria-hidden="true" />
            <span>
              {sellerName} · Local pickup in {sellerCity} · Prices in CAD
            </span>
          </div>
          <div className="mp-footer__item">
            <ShieldCheck size={16} aria-hidden="true" />
            <span>
              No online checkout or card processing · Cash (CAD) or Interac
              e-Transfer (CAD) in person
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
