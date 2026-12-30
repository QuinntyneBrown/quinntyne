import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Heart,
  MapPin,
  Menu,
  Search,
  Sparkles,
  Ticket,
  X,
} from "lucide-react";
import { Mark } from "./Brand";
import { createEventPosterUri, TORONTO_SKYLINE_IMAGE } from "./artwork";
import {
  CATEGORIES,
  DATE_BUCKETS,
  defaultConfig,
  defaultEvents,
  EventCategory,
  filterEvents,
  isSafeExternalBookingUrl,
  PRICE_BUCKETS,
  PriceFilterBucket,
  SiteConfig,
  TorontoEvent,
} from "./data";
import { readSavedIds, writeSavedIds } from "./storage";
import {
  DateFilterBucket,
  formatIsoDateToronto,
  formatTorontoTodayLabel,
  getNextOccurrenceLabel,
  getTorontoTodayIso,
  TORONTO_TIMEZONE,
} from "./torontoDate";

export type EventsPage = "home" | "detail" | "saved" | "about";

export const viewport = "web";

export const pages: Record<EventsPage, EventsPage> = {
  home: "home",
  detail: "detail",
  saved: "saved",
  about: "about",
};

export { defaultConfig, defaultEvents, isSafeExternalBookingUrl };
export type { SiteConfig, TorontoEvent };

export interface TorontoEventsProps {
  start?: string;
  events?: TorontoEvent[];
  config?: Partial<SiteConfig>;
  now?: Date | string;
  initialEventId?: string;
}

const SSR_ANCHOR_DATE = new Date("2026-12-29T17:00:00Z");

function resolveInitialPage(start?: string): EventsPage {
  if (
    start === "home" ||
    start === "detail" ||
    start === "saved" ||
    start === "about"
  ) {
    return start;
  }
  return "home";
}

function resolveDate(value?: Date | string): Date {
  if (!value) return SSR_ANCHOR_DATE;
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? SSR_ANCHOR_DATE : parsed;
}

export default function TorontoEvents(props: TorontoEventsProps) {
  const catalog =
    props.events && props.events.length > 0 ? props.events : defaultEvents;
  const config: SiteConfig = { ...defaultConfig, ...props.config };

  const [page, setPage] = useState<EventsPage>(() =>
    resolveInitialPage(props.start),
  );
  const [selectedEventId, setSelectedEventId] = useState<string>(
    () =>
      props.initialEventId ||
      catalog.find((e) => e.featured)?.id ||
      catalog[0]?.id ||
      "",
  );
  const opener = useRef<{ page: EventsPage; id: string } | null>(null);
  useEffect(() => {
    if (page === "detail" || !opener.current) return;
    if (page === opener.current.page) {
      const button = document.getElementById(opener.current.id);
      (button ?? document.querySelector<HTMLElement>(".ev-nav__btn[aria-current]"))?.focus();
    }
    opener.current = null;
  }, [page]);

  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<EventCategory>("All");
  const [dateBucket, setDateBucket] = useState<DateFilterBucket>("all");
  const [priceBucket, setPriceBucket] = useState<PriceFilterBucket>("all");
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [clockDate, setClockDate] = useState<Date>(() =>
    resolveDate(props.now),
  );

  const validEventIds = useMemo(
    () => new Set(catalog.map((e) => e.id)),
    [catalog],
  );

  useEffect(() => {
    if (!props.now) {
      setClockDate(new Date());
    }
    const loaded = readSavedIds(validEventIds);
    setSavedIds(loaded.ids);
    setStorageAvailable(loaded.available);
  }, [props.now, validEventIds]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (menuOpen) {
        setMenuOpen(false);
        return;
      }
      if (page === "detail") {
        setPage(opener.current?.page ?? "home");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen, page]);

  const todayIso = useMemo(() => getTorontoTodayIso(clockDate), [clockDate]);
  const todayLabel = useMemo(
    () => formatTorontoTodayLabel(clockDate),
    [clockDate],
  );

  const featuredEvents = useMemo(() => {
    const list = catalog.filter((e) => e.featured);
    return list.length > 0 ? list : catalog.slice(0, 3);
  }, [catalog]);

  const activeFeatured =
    featuredEvents[
      ((featuredIndex % featuredEvents.length) + featuredEvents.length) %
        featuredEvents.length
    ];

  const categoryCounts = useMemo(() => {
    const counts: Record<EventCategory, number> = {
      All: 0,
      "Concerts & Music": 0,
      "Exhibitions & Museums": 0,
      "Film & Festivals": 0,
      "Theatre & Comedy": 0,
      "Outdoor & Seasonal": 0,
    };
    const withoutCategory = filterEvents(
      catalog,
      { query, category: "All", dateBucket, priceBucket },
      todayIso,
    );
    counts.All = withoutCategory.length;
    for (const item of withoutCategory) {
      counts[item.category] = (counts[item.category] || 0) + 1;
    }
    return counts;
  }, [catalog, query, dateBucket, priceBucket, todayIso]);

  const visibleEvents = useMemo(
    () =>
      filterEvents(
        catalog,
        { query, category, dateBucket, priceBucket },
        todayIso,
      ),
    [catalog, query, category, dateBucket, priceBucket, todayIso],
  );

  const savedSet = useMemo(() => new Set(savedIds), [savedIds]);
  const savedEvents = useMemo(
    () => catalog.filter((e) => savedSet.has(e.id)),
    [catalog, savedSet],
  );

  const selectedEvent =
    catalog.find((e) => e.id === selectedEventId) || catalog[0];

  const navigate = (target: EventsPage) => {
    setPage(target);
    setMenuOpen(false);
    if (typeof window !== "undefined") window.scrollTo(0, 0);
  };

  const openDetail = (eventId: string, button: HTMLButtonElement) => {
    opener.current = { page, id: button.id };
    setSelectedEventId(eventId);
    navigate("detail");
  };

  const toggleSave = (eventId: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(eventId)
        ? prev.filter((id) => id !== eventId)
        : [...prev, eventId];
      const persisted = writeSavedIds(next);
      if (!persisted) setStorageAvailable(false);
      return next;
    });
  };

  const clearSaved = () => {
    setSavedIds([]);
    const persisted = writeSavedIds([]);
    if (!persisted) setStorageAvailable(false);
  };

  const hasActiveFilters =
    query.trim().length > 0 ||
    category !== "All" ||
    dateBucket !== "all" ||
    priceBucket !== "all";

  const resetFilters = () => {
    setQuery("");
    setCategory("All");
    setDateBucket("all");
    setPriceBucket("all");
  };

  const stepFeatured = (delta: number) => {
    setFeaturedIndex(
      (idx) => (idx + delta + featuredEvents.length) % featuredEvents.length,
    );
  };

  const renderEventCard = (event: TorontoEvent) => {
    const isSaved = savedSet.has(event.id);
    const nextLabel = getNextOccurrenceLabel(event, todayIso);
    return (
      <article key={event.id} className="ev-card" data-event-card={event.id}>
        <div className="ev-card__media">
          <button
            type="button"
            className="ev-card__media-btn"
            aria-label={`Inspect ${event.title}`}
            id={`ev-inspect-${event.id}`}
            onClick={(e) => openDetail(event.id, e.currentTarget)}
          >
            <img
              src={createEventPosterUri(event.artworkId)}
              alt={event.artworkAlt}
              width={800}
              height={500}
            />
          </button>
          <button
            type="button"
            className="ev-card__save"
            data-save-toggle={event.id}
            aria-pressed={isSaved}
            aria-label={
              isSaved
                ? `Remove ${event.title} from saved events`
                : `Save ${event.title}`
            }
            onClick={() => toggleSave(event.id)}
          >
            <Heart
              size={18}
              fill={isSaved ? "currentColor" : "none"}
              aria-hidden="true"
            />
          </button>
        </div>

        <div className="ev-card__body">
          <div className="ev-badges">
            {event.isFree && (
              <span className="ev-badge ev-badge--free">Free</span>
            )}
            <span className="ev-badge">{event.category}</span>
            <span className="ev-badge">{event.neighbourhood}</span>
          </div>

          <h3 className="ev-card__title">{event.title}</h3>

          <div className="ev-card__meta">
            <span>{event.dateDisplay}</span>
            <span>
              {event.venue} · {event.organizer}
            </span>
            {nextLabel && <span>{nextLabel}</span>}
          </div>

          <p className="ev-card__summary">{event.summary}</p>

          <div className="ev-card__footer">
            <span className="ev-price">{event.priceDisplay}</span>
            <button
              type="button"
              className="ev-btn ev-btn--secondary"
              id={`ev-details-${event.id}`}
              onClick={(e) => openDetail(event.id, e.currentTarget)}
            >
              View details
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="ev-app">
      <header className="ev-header">
        <div className="ev-container ev-header__inner">
          <button
            type="button"
            className="ev-brand"
            onClick={() => navigate("home")}
          >
            <Mark size={34} color="currentColor" accent="var(--ev-accent)" />
            <span className="ev-brand__text">
              <strong className="ev-brand__name">{config.brandName}</strong>
              <span className="ev-brand__sub">{config.brandSub}</span>
            </span>
          </button>

          <nav className="ev-nav" aria-label="Toronto Events navigation">
            <button
              type="button"
              className="ev-nav__btn"
              aria-current={
                page === "home" || page === "detail" ? "page" : undefined
              }
              onClick={() => navigate("home")}
            >
              Discover
            </button>
            <button
              type="button"
              className="ev-nav__btn"
              aria-current={page === "saved" ? "page" : undefined}
              onClick={() => navigate("saved")}
            >
              Saved
              {savedIds.length > 0 && (
                <span className="ev-count-badge" data-saved-count>
                  {savedIds.length}
                </span>
              )}
            </button>
            <button
              type="button"
              className="ev-nav__btn"
              aria-current={page === "about" ? "page" : undefined}
              onClick={() => navigate("about")}
            >
              About
            </button>
          </nav>

          <button
            type="button"
            className="ev-menu-toggle"
            aria-label={
              menuOpen ? "Close navigation menu" : "Open navigation menu"
            }
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {menuOpen && (
          <nav className="ev-drawer" aria-label="Mobile navigation">
            <button
              type="button"
              className="ev-nav__btn"
              aria-current={page === "home" ? "page" : undefined}
              onClick={() => navigate("home")}
            >
              Discover
            </button>
            <button
              type="button"
              className="ev-nav__btn"
              aria-current={page === "saved" ? "page" : undefined}
              onClick={() => navigate("saved")}
            >
              <span>Saved</span>
              {savedIds.length > 0 && (
                <span className="ev-count-badge">{savedIds.length}</span>
              )}
            </button>
            <button
              type="button"
              className="ev-nav__btn"
              aria-current={page === "about" ? "page" : undefined}
              onClick={() => navigate("about")}
            >
              About
            </button>
          </nav>
        )}
      </header>

      <main id="main" className="ev-main">
        {page === "home" && (
          <div className="ev-container">
            <section className="ev-hero" aria-labelledby="ev-home-heading">
              <div className="ev-hero__top">
                <div>
                  <p className="ev-eyebrow">
                    <Sparkles size={14} aria-hidden="true" />
                    Curated · {config.cityLabel}
                  </p>
                  <h1 id="ev-home-heading" className="ev-h1">
                    {config.heroTitle}
                  </h1>
                  <p className="ev-lead">{config.heroLead}</p>
                </div>
                <div className="ev-tz-pill" data-toronto-clock>
                  <Clock size={14} aria-hidden="true" />
                  <span>
                    {TORONTO_TIMEZONE} · {todayLabel}
                  </span>
                </div>
              </div>

              {activeFeatured && (
                <section
                  className="ev-featured"
                  aria-label="Featured Toronto events"
                  onKeyDown={(e) => {
                    if (e.key === "ArrowRight") stepFeatured(1);
                    if (e.key === "ArrowLeft") stepFeatured(-1);
                  }}
                >
                  <div className="ev-featured__media">
                    <img
                      src={createEventPosterUri(activeFeatured.artworkId)}
                      alt={activeFeatured.artworkAlt}
                      width={800}
                      height={500}
                    />
                  </div>
                  <div className="ev-featured__body">
                    <div>
                      <div className="ev-featured__header">
                        <div className="ev-badges">
                          <span className="ev-badge ev-badge--accent">
                            Featured ·{" "}
                            {String(featuredIndex + 1).padStart(2, "0")} /{" "}
                            {String(featuredEvents.length).padStart(2, "0")}
                          </span>
                          <span className="ev-badge">
                            {activeFeatured.category}
                          </span>
                        </div>
                        <div className="ev-featured__controls">
                          <button
                            type="button"
                            className="ev-icon-btn"
                            aria-label="Previous featured event"
                            onClick={() => stepFeatured(-1)}
                          >
                            <ArrowLeft size={18} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="ev-icon-btn"
                            aria-label="Next featured event"
                            onClick={() => stepFeatured(1)}
                          >
                            <ArrowRight size={18} aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <h2
                        className="ev-featured__title"
                        data-featured-title
                      >
                        {activeFeatured.title}
                      </h2>
                      <p className="ev-featured__desc">
                        {activeFeatured.summary}
                      </p>
                    </div>

                    <div className="ev-facts">
                      <div className="ev-fact">
                        <Calendar size={16} aria-hidden="true" />
                        <span>
                          {activeFeatured.dateDisplay} ·{" "}
                          {activeFeatured.timeDisplay}
                        </span>
                      </div>
                      <div className="ev-fact">
                        <MapPin size={16} aria-hidden="true" />
                        <span>
                          {activeFeatured.venue} · {activeFeatured.neighbourhood}
                        </span>
                      </div>
                      <div className="ev-fact">
                        <Ticket size={16} aria-hidden="true" />
                        <span>{activeFeatured.priceDisplay}</span>
                      </div>
                    </div>

                    <div className="ev-featured__actions">
                      <button
                        type="button"
                        className="ev-btn ev-btn--primary"
                        id={`ev-featured-${activeFeatured.id}`}
                        onClick={(e) => openDetail(activeFeatured.id, e.currentTarget)}
                      >
                        View details &amp; tickets
                      </button>
                      <button
                        type="button"
                        className={
                          savedSet.has(activeFeatured.id)
                            ? "ev-btn ev-btn--saved"
                            : "ev-btn ev-btn--secondary"
                        }
                        aria-pressed={savedSet.has(activeFeatured.id)}
                        onClick={() => toggleSave(activeFeatured.id)}
                      >
                        <Heart
                          size={16}
                          fill={
                            savedSet.has(activeFeatured.id)
                              ? "currentColor"
                              : "none"
                          }
                          aria-hidden="true"
                        />
                        {savedSet.has(activeFeatured.id)
                          ? "Saved"
                          : "Save event"}
                      </button>
                    </div>
                  </div>
                </section>
              )}
            </section>

            <section aria-label="Search and filter Toronto events">
              <div className="ev-toolbar">
                <div className="ev-toolbar__row">
                  <div className="ev-field">
                    <label className="ev-field__label" htmlFor="ev-search">
                      Search Toronto events
                    </label>
                    <div className="ev-search-wrap">
                      <Search
                        size={17}
                        className="ev-search-icon"
                        aria-hidden="true"
                      />
                      <input
                        id="ev-search"
                        className="ev-input ev-input--search"
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search by title, venue, organizer, or neighbourhood..."
                      />
                      {query.length > 0 && (
                        <button
                          type="button"
                          className="ev-search-clear"
                          aria-label="Clear search query"
                          onClick={() => setQuery("")}
                        >
                          <X size={16} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="ev-field">
                    <label className="ev-field__label" htmlFor="ev-date-filter">
                      Date (America/Toronto)
                    </label>
                    <select
                      id="ev-date-filter"
                      className="ev-select"
                      value={dateBucket}
                      onChange={(e) =>
                        setDateBucket(e.target.value as DateFilterBucket)
                      }
                    >
                      {DATE_BUCKETS.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="ev-field">
                    <label
                      className="ev-field__label"
                      htmlFor="ev-price-filter"
                    >
                      Price (CAD)
                    </label>
                    <select
                      id="ev-price-filter"
                      className="ev-select"
                      value={priceBucket}
                      onChange={(e) =>
                        setPriceBucket(e.target.value as PriceFilterBucket)
                      }
                    >
                      {PRICE_BUCKETS.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div
                  className="ev-pills"
                  role="group"
                  aria-label="Event categories"
                >
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className="ev-pill"
                      aria-pressed={category === cat}
                      onClick={() => setCategory(cat)}
                    >
                      <span>{cat}</span>
                      <span className="ev-pill__count">
                        {categoryCounts[cat]}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="ev-results-bar">
                <p className="ev-results-count" aria-live="polite">
                  Showing {visibleEvents.length} of {catalog.length} verified
                  Toronto events
                </p>
                {hasActiveFilters && visibleEvents.length > 0 && (
                  <button
                    type="button"
                    className="ev-btn ev-btn--secondary"
                    onClick={resetFilters}
                  >
                    Clear all filters
                  </button>
                )}
              </div>

              {visibleEvents.length > 0 ? (
                <div className="ev-grid">
                  {visibleEvents.map(renderEventCard)}
                </div>
              ) : (
                <div className="ev-empty" role="status" aria-live="polite">
                  <h2 className="ev-h2">
                    No Toronto events match those filters.
                  </h2>
                  <p className="ev-lead">
                    Try broadening your keyword, date window, or CAD price
                    range, or clear filters to explore all {catalog.length}{" "}
                    curated listings.
                  </p>
                  <button
                    type="button"
                    className="ev-btn ev-btn--primary"
                    onClick={resetFilters}
                  >
                    Clear all filters
                  </button>
                </div>
              )}
            </section>
          </div>
        )}

        {page === "detail" && selectedEvent && (
          <div className="ev-container">
            <div className="ev-back-row">
              <button
                type="button"
                className="ev-btn ev-btn--secondary"
                onClick={() => navigate(opener.current?.page ?? "home")}
              >
                <ArrowLeft size={16} aria-hidden="true" />
                Back to Toronto events
              </button>
            </div>

            <div className="ev-detail-layout">
              <article>
                <div className="ev-detail-hero">
                  <img
                    src={createEventPosterUri(selectedEvent.artworkId)}
                    alt={selectedEvent.artworkAlt}
                    width={800}
                    height={500}
                  />
                </div>

                <div className="ev-badges" style={{ marginBottom: 14 }}>
                  {selectedEvent.isFree && (
                    <span className="ev-badge ev-badge--free">Free</span>
                  )}
                  <span className="ev-badge ev-badge--accent">
                    {selectedEvent.category}
                  </span>
                  <span className="ev-badge">
                    {selectedEvent.neighbourhood}
                  </span>
                  <span className="ev-badge">
                    Verified {selectedEvent.verifiedDate}
                  </span>
                </div>

                <h1 className="ev-h1">{selectedEvent.title}</h1>
                <p className="ev-lead">{selectedEvent.description}</p>

                <div className="ev-detail-section">
                  <h2 className="ev-h2">Highlights</h2>
                  <ul className="ev-highlights">
                    {selectedEvent.highlights.map((item) => (
                      <li key={item}>
                        <CheckCircle2 size={18} aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {selectedEvent.occurrenceDates &&
                  selectedEvent.occurrenceDates.length > 0 && (
                    <div className="ev-detail-section">
                      <h2 className="ev-h2">
                        Scheduled dates ({TORONTO_TIMEZONE})
                      </h2>
                      <div className="ev-occurrences">
                        {selectedEvent.occurrenceDates.map((iso) => (
                          <span key={iso} className="ev-badge">
                            {formatIsoDateToronto(iso)}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
              </article>

              <aside className="ev-panel" aria-label="Organizer and booking details">
                <div className="ev-facts">
                  <div className="ev-fact">
                    <Sparkles size={16} aria-hidden="true" />
                    <span>
                      <strong>Organizer:</strong> {selectedEvent.organizer}
                    </span>
                  </div>
                  <div className="ev-fact">
                    <MapPin size={16} aria-hidden="true" />
                    <span>
                      <strong>Venue:</strong> {selectedEvent.venue},{" "}
                      {selectedEvent.address}
                    </span>
                  </div>
                  <div className="ev-fact">
                    <Calendar size={16} aria-hidden="true" />
                    <span>
                      <strong>Dates ({TORONTO_TIMEZONE}):</strong>{" "}
                      {selectedEvent.dateDisplay} · {selectedEvent.timeDisplay}
                    </span>
                  </div>
                  <div className="ev-fact">
                    <Ticket size={16} aria-hidden="true" />
                    <span>
                      <strong>Pricing:</strong> {selectedEvent.priceDisplay}
                    </span>
                  </div>
                </div>

                {isSafeExternalBookingUrl(selectedEvent.bookingUrl) ? (
                  <a
                    className="ev-btn ev-btn--primary"
                    href={selectedEvent.bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-booking-link
                  >
                    <span>{selectedEvent.bookingLabel}</span>
                    <ExternalLink size={16} aria-hidden="true" />
                  </a>
                ) : (
                  <div className="ev-notice" role="status">
                    Official external booking URL unavailable for this entry.
                  </div>
                )}

                <button
                  type="button"
                  className={
                    savedSet.has(selectedEvent.id)
                      ? "ev-btn ev-btn--saved"
                      : "ev-btn ev-btn--secondary"
                  }
                  data-save-toggle={selectedEvent.id}
                  aria-pressed={savedSet.has(selectedEvent.id)}
                  onClick={() => toggleSave(selectedEvent.id)}
                >
                  <Heart
                    size={16}
                    fill={
                      savedSet.has(selectedEvent.id) ? "currentColor" : "none"
                    }
                    aria-hidden="true"
                  />
                  {savedSet.has(selectedEvent.id)
                    ? "Saved to your list"
                    : "Save event"}
                </button>

                <p className="ev-notice">
                  Tickets and reservations are handled directly on the
                  organizer&apos;s official HTTPS website. {config.brandName}{" "}
                  does not process checkout or add service fees.
                </p>
              </aside>
            </div>
          </div>
        )}

        {page === "saved" && (
          <div className="ev-container">
            <section className="ev-hero">
              <div className="ev-hero__top">
                <div>
                  <p className="ev-eyebrow">Your shortlist · Saved locally</p>
                  <h1 className="ev-h1">Saved Toronto events.</h1>
                  <p className="ev-lead">
                    Compare dates in {TORONTO_TIMEZONE} time and head straight
                    to each official box office when you are ready.
                  </p>
                </div>
                {savedEvents.length > 0 && (
                  <button
                    type="button"
                    className="ev-btn ev-btn--secondary"
                    onClick={clearSaved}
                  >
                    Clear all saved
                  </button>
                )}
              </div>

              {!storageAvailable && (
                <p className="ev-notice" role="status" style={{ marginBottom: 20 }}>
                  Browser localStorage is unavailable in this session; saved
                  events are kept in memory until you close this tab.
                </p>
              )}

              {savedEvents.length > 0 ? (
                <div className="ev-grid">
                  {savedEvents.map(renderEventCard)}
                </div>
              ) : (
                <div className="ev-empty" role="status">
                  <h2 className="ev-h2">No saved events yet.</h2>
                  <p className="ev-lead">
                    Tap the heart icon on any Toronto concert, exhibition, or
                    festival to build your shortlist.
                  </p>
                  <button
                    type="button"
                    className="ev-btn ev-btn--primary"
                    onClick={() => navigate("home")}
                  >
                    Explore Toronto events
                  </button>
                </div>
              )}
            </section>
          </div>
        )}

        {page === "about" && (
          <div className="ev-container">
            <section className="ev-hero">
              <div className="ev-about-banner">
                <img
                  src={TORONTO_SKYLINE_IMAGE.src960}
                  srcSet={`${TORONTO_SKYLINE_IMAGE.src400} 400w, ${TORONTO_SKYLINE_IMAGE.src960} 960w`}
                  sizes="100vw"
                  alt={TORONTO_SKYLINE_IMAGE.alt}
                  width={960}
                  height={411}
                />
              </div>

              <p className="ev-eyebrow">Editorial guide · {config.cityLabel}</p>
              <h1 className="ev-h1">
                Curated for Toronto, booked directly with organizers.
              </h1>
              <p className="ev-lead">
                {config.brandName} is a static, privacy-first Toronto cultural
                guide designed under the Quinntyne system. Every listing links
                directly to the organizer&apos;s verified HTTPS public website
                with zero middleman checkout and zero background network calls.
              </p>

              <div className="ev-about-grid">
                <article className="ev-panel">
                  <h2 className="ev-h2">America/Toronto scheduling</h2>
                  <p className="ev-card__summary">
                    All displayed dates and filter windows (Today, This week,
                    This weekend, This month, Upcoming) calculate calendar dates
                    explicitly in the <strong>{TORONTO_TIMEZONE}</strong>{" "}
                    timezone so late-evening EST/EDT events never drift onto the
                    wrong day.
                  </p>
                </article>

                <article className="ev-panel">
                  <h2 className="ev-h2">Verification &amp; sample contact</h2>
                  <p className="ev-card__summary">
                    Every seed listing is verified against official venue pages
                    with transparent CAD box-office pricing and a recorded
                    verification date. For sample editorial inquiries, write to{" "}
                    <a
                      className="ev-link"
                      href={`mailto:${config.contactEmail}?subject=Toronto%20Events%20listing`}
                    >
                      {config.contactEmail}
                    </a>
                    .
                  </p>
                </article>
              </div>
            </section>
          </div>
        )}
      </main>

      <footer className="ev-footer">
        <div className="ev-container ev-footer__inner">
          <span>
            © Quinntyne · {config.brandName} ({config.cityLabel})
          </span>
          <span>
            Timezone: {TORONTO_TIMEZONE} · Direct organizer links ·{" "}
            {config.contactEmail}
          </span>
        </div>
      </footer>
    </div>
  );
}
