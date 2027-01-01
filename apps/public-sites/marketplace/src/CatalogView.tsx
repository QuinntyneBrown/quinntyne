import React from "react";
import { Search, MapPin, X, RotateCcw, ArrowUpRight } from "lucide-react";
import {
  PRICE_TIERS,
  SORT_OPTIONS,
  DEFAULT_CRITERIA,
  formatCad,
  getCategories,
  filterAndSortItems,
} from "./marketplace.js";
import { resolveArtwork } from "./artwork.js";

export type CatalogItem = {
  id: string;
  title: string;
  priceCad: number;
  condition: "New" | "Like New" | "Good" | "Fair";
  category: string;
  status: "available" | "sold";
  pickupArea: string;
  description: string;
  specs: string[];
  images: { ref: string; alt: string }[];
  listedDate: string;
};

export type Criteria = {
  query: string;
  condition: "All" | "New" | "Used";
  category: string;
  priceTier: "All" | "under-50" | "50-200" | "200-plus";
  includeSold: boolean;
  sort: "featured" | "price-asc" | "price-desc";
};

type CatalogViewProps = {
  items: CatalogItem[];
  catalogErrors: string[];
  criteria: Criteria;
  sellerCity: string;
  onChangeCriteria: (next: Criteria) => void;
  onSelectItem: (itemId: string) => void;
};

export default function CatalogView({
  items,
  catalogErrors,
  criteria,
  sellerCity,
  onChangeCriteria,
  onSelectItem,
}: CatalogViewProps) {
  const categories = getCategories(items);
  const visible = filterAndSortItems(items, criteria);
  const availableCount = items.filter((i) => i.status === "available").length;
  const soldCount = items.filter((i) => i.status === "sold").length;

  const hasActiveFilters =
    criteria.query.trim() !== "" ||
    criteria.condition !== "All" ||
    criteria.category !== "All" ||
    criteria.priceTier !== "All" ||
    criteria.includeSold !== false ||
    criteria.sort !== "featured";

  const update = (patch: Partial<Criteria>) =>
    onChangeCriteria({ ...criteria, ...patch });

  const clearFilters = () =>
    onChangeCriteria({ ...(DEFAULT_CRITERIA as Criteria) });

  return (
    <div className="mp-container mp-stack-lg">
      <section className="mp-hero">
        <div className="mp-hero__copy">
          <h1>Personal gear &amp; studio items</h1>
          <p className="mp-hero__lead">
            New and gently used personal items priced in Canadian dollars (CAD)
            for local pickup in {sellerCity}. Inspect in person and pay with
            Cash (CAD) or Interac e-Transfer (CAD) — no online checkout.
          </p>
        </div>
        <div className="mp-hero__stats" aria-label="Catalog highlights">
          <div className="mp-stat">
            <span className="mp-stat__num">{availableCount}</span>
            <span className="mp-stat__label">Available now</span>
          </div>
          <div className="mp-stat">
            <span className="mp-stat__num">{soldCount}</span>
            <span className="mp-stat__label">Recently sold</span>
          </div>
          <div className="mp-stat">
            <span className="mp-stat__num">CAD</span>
            <span className="mp-stat__label">In-person only</span>
          </div>
        </div>
      </section>

      {catalogErrors.length > 0 && (
        <div className="mp-alert mp-alert--warn" role="alert">
          <strong>Catalog notice:</strong> {catalogErrors.length} invalid entry
          skipped during schema validation.
        </div>
      )}

      <section
        className="mp-filter-panel"
        aria-label="Search, filter, and sort listings"
      >
        <div className="mp-filter-row">
          <div className="mp-field mp-field--grow">
            <label className="mp-label" htmlFor="mp-search">
              Search items
            </label>
            <div className="mp-search-wrap">
              <Search size={17} className="mp-search-icon" aria-hidden="true" />
              <input
                id="mp-search"
                type="search"
                className="mp-input mp-input--search"
                value={criteria.query}
                onChange={(e) => update({ query: e.target.value })}
                placeholder="Search title, specs, category, or neighbourhood…"
              />
              {criteria.query && (
                <button
                  type="button"
                  className="mp-search-clear"
                  aria-label="Clear search query"
                  onClick={() => update({ query: "" })}
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </div>

          <div className="mp-field">
            <span className="mp-label" id="mp-cond-label">
              Condition
            </span>
            <div
              className="mp-segmented"
              role="group"
              aria-labelledby="mp-cond-label"
            >
              {(["All", "New", "Used"] as const).map((cond) => (
                <button
                  key={cond}
                  type="button"
                  className="mp-segmented__btn"
                  aria-pressed={criteria.condition === cond}
                  onClick={() => update({ condition: cond })}
                >
                  {cond}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mp-filter-row mp-filter-row--controls">
          <div className="mp-field">
            <label className="mp-label" htmlFor="mp-category">
              Category
            </label>
            <select
              id="mp-category"
              className="mp-select"
              value={criteria.category}
              onChange={(e) => update({ category: e.target.value })}
            >
              <option value="All">All categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="mp-field">
            <label className="mp-label" htmlFor="mp-price-tier">
              CAD price tier
            </label>
            <select
              id="mp-price-tier"
              className="mp-select mp-select--price"
              value={criteria.priceTier}
              onChange={(e) =>
                update({ priceTier: e.target.value as Criteria["priceTier"] })
              }
            >
              {PRICE_TIERS.map((tier) => (
                <option key={tier.id} value={tier.id}>
                  {tier.label}
                </option>
              ))}
            </select>
          </div>

          <div className="mp-field">
            <label className="mp-label" htmlFor="mp-sort">
              Sort by
            </label>
            <select
              id="mp-sort"
              className="mp-select mp-select--sort"
              value={criteria.sort}
              onChange={(e) =>
                update({ sort: e.target.value as Criteria["sort"] })
              }
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <label className="mp-toggle" htmlFor="mp-include-sold">
            <input
              id="mp-include-sold"
              type="checkbox"
              checked={criteria.includeSold}
              onChange={(e) => update({ includeSold: e.target.checked })}
            />
            <span>Include sold</span>
          </label>
        </div>
      </section>

      <div className="mp-results-bar">
        <p className="mp-results-count" role="status" aria-live="polite">
          Showing <strong>{visible.length}</strong>{" "}
          {visible.length === 1 ? "item" : "items"}
          {criteria.includeSold ? " (including sold)" : " (available only)"}
        </p>
        {hasActiveFilters && (
          <button
            type="button"
            className="mp-btn mp-btn--ghost mp-btn--sm"
            onClick={clearFilters}
          >
            <RotateCcw size={15} aria-hidden="true" />
            Reset filters
          </button>
        )}
      </div>

      {visible.length === 0 ? (
        <section className="mp-empty-state" aria-live="polite">
          <h2>No matching items</h2>
          <p>
            No listings match your current search or filter settings. Try a
            broader keyword, include sold items, or reset all filters to browse
            everything available.
          </p>
          <button
            type="button"
            className="mp-btn mp-btn--primary"
            onClick={clearFilters}
          >
            Clear filters
          </button>
        </section>
      ) : (
        <section className="mp-grid" aria-label="Marketplace listings">
          {visible.map((item) => {
            const cover = item.images[0];
            const isSold = item.status === "sold";
            return (
              <article
                key={item.id}
                className="mp-card"
                data-listing-card=""
                data-item-id={item.id}
                data-status={item.status}
                data-price-cad={String(item.priceCad)}
              >
                <button
                  type="button"
                  className="mp-card__trigger"
                  onClick={() => onSelectItem(item.id)}
                >
                  <div className="mp-card__media">
                    <img
                      src={resolveArtwork(cover.ref)}
                      alt={cover.alt}
                      width={800}
                      height={600}
                    />
                    <span
                      className={
                        isSold
                          ? "mp-badge mp-badge--sold mp-badge--overlay"
                          : "mp-badge mp-badge--available mp-badge--overlay"
                      }
                    >
                      {isSold ? "Sold" : "Available"}
                    </span>
                  </div>

                  <div className="mp-card__body">
                    <div className="mp-card__head">
                      <h2 className="mp-card__title">{item.title}</h2>
                      <span className="mp-price">
                        {formatCad(item.priceCad)}
                      </span>
                    </div>

                    <div className="mp-card__tags">
                      <span className="mp-badge mp-badge--condition">
                        {item.condition}
                      </span>
                      <span className="mp-card__cat">{item.category}</span>
                    </div>

                    <p className="mp-card__desc">{item.description}</p>

                    <div className="mp-card__foot">
                      <span className="mp-card__pickup">
                        <MapPin size={14} aria-hidden="true" />
                        {item.pickupArea}
                      </span>
                      <span className="mp-card__cta" aria-hidden="true">
                        {isSold ? "View listing" : "Details"}
                        <ArrowUpRight size={15} />
                      </span>
                    </div>
                  </div>
                </button>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
