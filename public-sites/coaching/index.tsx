import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Menu,
  ShieldCheck,
  X,
} from "lucide-react";
import { Mark } from "../shared/Brand";
import {
  defaultCoachingContent,
  type CoachingContent,
} from "./content";
import {
  buildCoachingInquiry,
  DEFAULT_CONTACT_EMAIL,
} from "./inquiry.js";

export type CoachingPage = "home" | "sessions" | "inquiry";

export const viewport = "web";

export const pages: Record<CoachingPage, CoachingPage> = {
  home: "home",
  sessions: "sessions",
  inquiry: "inquiry",
};

export const args = {
  contactEmail: DEFAULT_CONTACT_EMAIL,
};

export const argTypes = {
  contactEmail: { control: "text" },
};

export type CoachingAppProps = Partial<typeof args> & {
  start?: string;
  content?: CoachingContent;
};

function resolveStartPage(start?: string): CoachingPage {
  if (start === "sessions") return "sessions";
  if (start === "inquiry") return "inquiry";
  return "home";
}

function CoachingBlueprintVisual() {
  return (
    <figure className="coach-figure">
      <svg
        viewBox="0 0 460 270"
        role="img"
        aria-label="Diagram showing three structured coaching tracks moving from framing through 1:1 review to verified deliverables"
      >
        <rect
          x="10"
          y="12"
          width="440"
          height="246"
          rx="12"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.22"
          strokeWidth="1.5"
        />
        <line
          x1="158"
          y1="12"
          x2="158"
          y2="258"
          stroke="currentColor"
          strokeOpacity="0.14"
          strokeDasharray="4 4"
        />
        <line
          x1="306"
          y1="12"
          x2="306"
          y2="258"
          stroke="currentColor"
          strokeOpacity="0.14"
          strokeDasharray="4 4"
        />

        <text
          x="28"
          y="38"
          fontSize="10"
          fontFamily="DM Mono, monospace"
          fill="currentColor"
          fillOpacity="0.72"
        >
          01 FRAMING
        </text>
        <text
          x="174"
          y="38"
          fontSize="10"
          fontFamily="DM Mono, monospace"
          fill="currentColor"
          fillOpacity="0.72"
        >
          02 1:1 PAIRING
        </text>
        <text
          x="322"
          y="38"
          fontSize="10"
          fontFamily="DM Mono, monospace"
          fill="currentColor"
          fillOpacity="0.72"
        >
          03 ARTIFACT
        </text>

        {/* Track 01 */}
        <circle cx="38" cy="84" r="8" fill="var(--ember)" />
        <rect
          x="56"
          y="68"
          width="86"
          height="32"
          rx="6"
          fill="var(--sunken)"
          stroke="currentColor"
          strokeOpacity="0.25"
        />
        <text
          x="66"
          y="88"
          fontSize="11"
          fontFamily="DM Sans, sans-serif"
          fill="currentColor"
        >
          Foundations
        </text>
        <path d="M142 84 H178" stroke="var(--ember)" strokeWidth="2" />
        <rect
          x="178"
          y="68"
          width="108"
          height="32"
          rx="6"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.45"
        />
        <text
          x="190"
          y="88"
          fontSize="11"
          fontFamily="DM Sans, sans-serif"
          fill="currentColor"
        >
          Code &amp; tests
        </text>
        <path
          d="M286 84 H322"
          stroke="currentColor"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        <rect
          x="322"
          y="68"
          width="112"
          height="32"
          rx="6"
          fill="var(--accent-soft)"
          stroke="var(--ember)"
          strokeWidth="1.5"
        />
        <text
          x="334"
          y="88"
          fontSize="11"
          fontFamily="DM Sans, sans-serif"
          fill="var(--accent-text)"
        >
          Tested repo
        </text>

        {/* Track 02 */}
        <circle cx="38" cy="146" r="8" fill="var(--forest)" />
        <rect
          x="56"
          y="130"
          width="86"
          height="32"
          rx="6"
          fill="var(--sunken)"
          stroke="currentColor"
          strokeOpacity="0.25"
        />
        <text
          x="66"
          y="150"
          fontSize="11"
          fontFamily="DM Sans, sans-serif"
          fill="currentColor"
        >
          Architecture
        </text>
        <path d="M142 146 H178" stroke="var(--forest)" strokeWidth="2" />
        <rect
          x="178"
          y="130"
          width="108"
          height="32"
          rx="6"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.45"
        />
        <text
          x="190"
          y="150"
          fontSize="11"
          fontFamily="DM Sans, sans-serif"
          fill="currentColor"
        >
          System slices
        </text>
        <path
          d="M286 146 H322"
          stroke="currentColor"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        <rect
          x="322"
          y="130"
          width="112"
          height="32"
          rx="6"
          fill="var(--forest-soft)"
          stroke="var(--forest)"
          strokeWidth="1.5"
        />
        <text
          x="334"
          y="150"
          fontSize="11"
          fontFamily="DM Sans, sans-serif"
          fill="var(--forest)"
        >
          Design + ADR
        </text>

        {/* Track 03 */}
        <circle cx="38" cy="208" r="8" fill="currentColor" fillOpacity="0.72" />
        <rect
          x="56"
          y="192"
          width="86"
          height="32"
          rx="6"
          fill="var(--sunken)"
          stroke="currentColor"
          strokeOpacity="0.25"
        />
        <text
          x="66"
          y="212"
          fontSize="11"
          fontFamily="DM Sans, sans-serif"
          fill="currentColor"
        >
          Career Prep
        </text>
        <path
          d="M142 208 H178"
          stroke="currentColor"
          strokeOpacity="0.72"
          strokeWidth="2"
        />
        <rect
          x="178"
          y="192"
          width="108"
          height="32"
          rx="6"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.45"
        />
        <text
          x="190"
          y="212"
          fontSize="11"
          fontFamily="DM Sans, sans-serif"
          fill="currentColor"
        >
          Mock reviews
        </text>
        <path
          d="M286 208 H322"
          stroke="currentColor"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        <rect
          x="322"
          y="192"
          width="112"
          height="32"
          rx="6"
          fill="var(--sunken)"
          stroke="currentColor"
          strokeOpacity="0.55"
          strokeWidth="1.5"
        />
        <text
          x="334"
          y="212"
          fontSize="11"
          fontFamily="DM Sans, sans-serif"
          fill="currentColor"
        >
          Walkthrough
        </text>
      </svg>
      <figcaption>
        <span>Real repositories · Written feedback</span>
        <span>Practical next steps</span>
      </figcaption>
    </figure>
  );
}

function SessionCadenceVisual() {
  return (
    <svg
      viewBox="0 0 460 110"
      role="img"
      aria-label="Four-step coaching session cadence: prepare context, pair 1:1, receive written notes, ship next increment"
      style={{ width: "100%", height: "auto" }}
    >
      {[
        ["01", "Prep (24–48h)", 12],
        ["02", "1:1 Session", 124],
        ["03", "Action Notes", 236],
        ["04", "Ship & Review", 348],
      ].map(([num, label, x], idx) => (
        <g key={String(num)}>
          <rect
            x={Number(x)}
            y="18"
            width="98"
            height="72"
            rx="10"
            fill={idx === 1 ? "var(--accent-soft)" : "var(--sunken)"}
            stroke={idx === 1 ? "var(--ember)" : "currentColor"}
            strokeOpacity={idx === 1 ? 1 : 0.28}
            strokeWidth="1.5"
          />
          <text
            x={Number(x) + 12}
            y="42"
            fontSize="10"
            fontFamily="DM Mono, monospace"
            fill={idx === 1 ? "var(--accent-text)" : "currentColor"}
            fillOpacity={idx === 1 ? 1 : 0.7}
          >
            {num}
          </text>
          <text
            x={Number(x) + 12}
            y="68"
            fontSize="11.5"
            fontFamily="DM Sans, sans-serif"
            fill="currentColor"
          >
            {label}
          </text>
          {idx < 3 && (
            <path
              d={`M ${Number(x) + 98} 54 H ${Number(x) + 112}`}
              stroke="currentColor"
              strokeOpacity="0.45"
              strokeWidth="1.5"
            />
          )}
        </g>
      ))}
    </svg>
  );
}

export default function CoachingApp(props: CoachingAppProps) {
  const content = props.content ?? defaultCoachingContent;
  const contactEmail = props.contactEmail ?? content.contactEmail;

  const trackTitles = content.tracks.map((t) => t.title);
  const sessionTitles = content.sessions.map((s) => s.title);

  const [page, setPage] = useState<CoachingPage>(() =>
    resolveStartPage(props.start),
  );
  const [selectedTrack, setSelectedTrack] = useState<string>(trackTitles[0]);
  const [selectedSession, setSelectedSession] = useState<string>(
    sessionTitles[0],
  );
  const [menuOpen, setMenuOpen] = useState(false);

  // Inquiry form state (strictly transient in memory — zero browser storage)
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [experienceLevel, setExperienceLevel] = useState(
    content.experienceLevels[0],
  );
  const [availability, setAvailability] = useState("");
  const [goals, setGoals] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [draftHref, setDraftHref] = useState<string | undefined>(undefined);
  const [draftSummary, setDraftSummary] = useState<string | undefined>(
    undefined,
  );

  // Fallback email copy state & restarting 2500ms reset timer
  const [copyStatus, setCopyStatus] = useState<"Copy" | "Copied" | "Selected">(
    "Copy",
  );
  const copyTimer = useRef<number | undefined>(undefined);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimer.current !== undefined) {
        window.clearTimeout(copyTimer.current);
      }
    };
  }, []);

  const navigate = (target: CoachingPage) => {
    setMenuOpen(false);
    setPage(target);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0 });
    }
  };

  const inquireWithTrack = (trackTitle: string) => {
    setSelectedTrack(trackTitle);
    setDraftHref(undefined);
    setErrors({});
    navigate("inquiry");
  };

  const viewSessionsWithTrack = (trackTitle: string) => {
    setSelectedTrack(trackTitle);
    navigate("sessions");
  };

  const inquireWithSession = (sessionTitle: string) => {
    setSelectedSession(sessionTitle);
    setDraftHref(undefined);
    setErrors({});
    navigate("inquiry");
  };

  const handleCopyEmail = async () => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(contactEmail);
        setCopyStatus("Copied");
      } else {
        throw new Error("Clipboard API unavailable");
      }
    } catch {
      const target = document.getElementById("coaching-email");
      if (target) {
        const range = document.createRange();
        range.selectNodeContents(target);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
      setCopyStatus("Selected");
    }

    if (copyTimer.current !== undefined) {
      window.clearTimeout(copyTimer.current);
    }
    copyTimer.current = window.setTimeout(() => {
      setCopyStatus("Copy");
      copyTimer.current = undefined;
    }, 2500);
  };

  const handleInquirySubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = buildCoachingInquiry(
      {
        name,
        email,
        track: selectedTrack,
        session: selectedSession,
        experienceLevel,
        goals,
        availability,
      },
      contactEmail,
      {
        tracks: trackTitles,
        sessions: sessionTitles,
        experienceLevels: content.experienceLevels,
      },
    );

    setErrors(result.errors);
    if (!result.href) {
      setDraftHref(undefined);
      setDraftSummary(undefined);
      return;
    }

    setDraftHref(result.href);
    setDraftSummary(
      `Track: ${selectedTrack} · Session: ${selectedSession} · Availability: ${result.normalizedAvailability}`,
    );

    try {
      window.location.href = result.href;
    } catch {
      // Fallback link remains rendered in the draft-ready status panel.
    }
  };

  const navItems: [CoachingPage, string][] = [
    ["home", "Overview & Tracks"],
    ["sessions", "Sessions"],
    ["inquiry", "Tailored Inquiry"],
  ];

  const errorCount = Object.keys(errors).length;

  return (
    <div
      className="coach-shell"
      onKeyDown={(e) => {
        if (e.key === "Escape" && menuOpen) {
          setMenuOpen(false);
          menuButtonRef.current?.focus();
        }
      }}
    >
      <header className="coach-topbar">
        <div className="coach-container coach-topbar-inner">
          <button
            type="button"
            className="coach-brand"
            onClick={() => navigate("home")}
          >
            <Mark size={34} color="currentColor" accent="var(--ember)" />
            <span>
              <strong>{content.brandName}</strong>
              <small>{content.brandSubtitle}</small>
            </span>
          </button>

          <nav className="coach-nav" aria-label="Coaching navigation">
            {navItems.map(([key, label]) => (
              <button
                type="button"
                key={key}
                aria-current={page === key ? "page" : undefined}
                onClick={() => navigate(key)}
              >
                {label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            className="coach-cta-link"
            onClick={() => navigate("inquiry")}
          >
            Start inquiry <ArrowUpRight size={16} aria-hidden="true" />
          </button>

          <button
            ref={menuButtonRef}
            type="button"
            className="coach-menu-btn"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? (
              <X size={20} aria-hidden="true" />
            ) : (
              <Menu size={20} aria-hidden="true" />
            )}
          </button>
        </div>

        {menuOpen && (
          <nav className="coach-drawer" aria-label="Mobile coaching navigation">
            {navItems.map(([key, label]) => (
              <button
                type="button"
                key={key}
                aria-current={page === key ? "page" : undefined}
                onClick={() => navigate(key)}
              >
                <span>{label}</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </button>
            ))}
          </nav>
        )}
      </header>

      <main id="main" tabIndex={-1} className="coach-container">
        {page === "home" && (
          <>
            <section className="coach-hero">
              <div>
                <div className="coach-kicker">{content.heroKicker}</div>
                <h1>
                  {content.heroTitleStart}
                  <em>{content.heroTitleEmphasis}</em>
                </h1>
                <p className="coach-lead">{content.heroLead}</p>
                <div className="coach-hero-actions">
                  <button
                    type="button"
                    className="coach-btn coach-btn-primary"
                    onClick={() => navigate("inquiry")}
                  >
                    Start a tailored inquiry{" "}
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="coach-btn"
                    onClick={() => navigate("sessions")}
                  >
                    Compare sessions &amp; CAD rates{" "}
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
              <CoachingBlueprintVisual />
            </section>

            <section
              className="coach-section"
              aria-labelledby="tracks-heading"
            >
              <div className="coach-section-head">
                <div>
                  <div className="coach-kicker">Structured tracks</div>
                  <h2 id="tracks-heading">{content.tracksHeading}</h2>
                </div>
                <p>{content.tracksLead}</p>
              </div>

              <div className="coach-grid-3">
                {content.tracks.map((track) => {
                  const isCurrent = selectedTrack === track.title;
                  return (
                    <article
                      key={track.id}
                      data-track-card={track.id}
                      className={
                        isCurrent ? "coach-card is-selected" : "coach-card"
                      }
                    >
                      <div className="coach-card-top">
                        <span className="coach-mono">
                          Track {track.number}
                        </span>
                        <span className="coach-mono">{track.tag}</span>
                      </div>

                      <h3>{track.title}</h3>

                      <p className="coach-fit">
                        <strong>Audience fit: </strong>
                        {track.audienceFit}
                      </p>

                      <div>
                        <div className="coach-subhead">Focus areas</div>
                        <ul className="coach-list">
                          {track.focusAreas.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <div className="coach-subhead">
                          Tangible deliverables
                        </div>
                        <ul className="coach-list">
                          {track.deliverables.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <div className="coach-subhead">Realistic outcomes</div>
                        <ul className="coach-list">
                          {track.outcomes.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="coach-guardrail">
                        {track.realismNote}
                      </div>

                      <div className="coach-card-actions">
                        <button
                          type="button"
                          data-track-inquire={track.id}
                          className="coach-btn coach-btn-primary coach-btn-block"
                          onClick={() => inquireWithTrack(track.title)}
                        >
                          <span>{track.ctaLabel}</span>
                          <ArrowUpRight size={16} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          data-track-sessions={track.id}
                          className="coach-btn coach-btn-block"
                          onClick={() => viewSessionsWithTrack(track.title)}
                        >
                          <span>View sessions for this track</span>
                          <ArrowRight size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            <section
              className="coach-section"
              aria-labelledby="outcomes-heading"
            >
              <div className="coach-section-head">
                <div>
                  <div className="coach-kicker">Coaching philosophy</div>
                  <h2 id="outcomes-heading">{content.outcomesHeading}</h2>
                </div>
                <p>{content.outcomesLead}</p>
              </div>

              <div className="coach-principles">
                {content.outcomesPrinciples.map((item) => (
                  <article key={item.number} className="coach-principle">
                    <span className="coach-mono">{item.number}</span>
                    <h3>{item.title}</h3>
                    <p>{item.detail}</p>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}

        {page === "sessions" && (
          <section
            className="coach-section"
            aria-labelledby="sessions-heading"
          >
            <div className="coach-section-head">
              <div>
                <div className="coach-kicker">
                  Sessions · CAD rates &amp; prep notes
                </div>
                <h1 id="sessions-heading">{content.sessionsHeading}</h1>
              </div>
              <p>{content.sessionsLead}</p>
            </div>

            <div
              className="coach-context-bar"
              role="region"
              aria-label="Selected track carried to inquiry"
            >
              <div data-active-track="">
                <div className="coach-mono">
                  Selected track preserved for inquiry
                </div>
                <div className="coach-context-title">{selectedTrack}</div>
              </div>
              <div
                className="coach-pill-row"
                role="group"
                aria-label="Switch active track"
              >
                {content.tracks.map((track) => (
                  <button
                    key={track.id}
                    type="button"
                    className="coach-btn coach-btn-sm"
                    aria-pressed={selectedTrack === track.title}
                    onClick={() => setSelectedTrack(track.title)}
                  >
                    {track.tag}
                  </button>
                ))}
              </div>
            </div>

            <div className="coach-grid-3">
              {content.sessions.map((session) => {
                const isSelected = selectedSession === session.title;
                return (
                  <article
                    key={session.id}
                    data-session-card={session.id}
                    className={
                      isSelected ? "coach-card is-selected" : "coach-card"
                    }
                  >
                    <div className="coach-card-top">
                      <span className="coach-mono">
                        Format {session.number}
                      </span>
                      <span className="coach-mono">{session.tag}</span>
                    </div>

                    <h2>{session.title}</h2>

                    <div className="coach-rate-badge">{session.rate}</div>

                    <p className="coach-fit">{session.summary}</p>

                    <dl className="coach-meta-dl">
                      <div>
                        <dt>Duration</dt>
                        <dd>{session.duration}</dd>
                      </div>
                      <div>
                        <dt>Cadence</dt>
                        <dd>{session.cadence}</dd>
                      </div>
                    </dl>

                    <div>
                      <div className="coach-subhead">Prep notes</div>
                      <p className="coach-fit">{session.prepNotes}</p>
                    </div>

                    <div>
                      <div className="coach-subhead">Included follow-up</div>
                      <p className="coach-fit">{session.deliverable}</p>
                    </div>

                    <div className="coach-guardrail">
                      {session.rateGuidance}
                    </div>

                    <div className="coach-card-actions">
                      <button
                        type="button"
                        data-session-inquire={session.id}
                        className="coach-btn coach-btn-primary coach-btn-block"
                        onClick={() => inquireWithSession(session.title)}
                      >
                        <span>{session.ctaLabel}</span>
                        <ArrowUpRight size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="coach-cadence-band">
              <div>
                <div className="coach-kicker">How every session runs</div>
                <h2>Structured prep before, concrete notes after.</h2>
                <p className="coach-fit" style={{ marginTop: 10 }}>
                  Every format begins with context shared ahead of time so live
                  minutes go straight into code, architecture, and clear next
                  steps—never setup overhead.
                </p>
                <div style={{ marginTop: 16 }}>
                  <button
                    type="button"
                    className="coach-btn"
                    onClick={() => navigate("home")}
                  >
                    <ArrowLeft size={16} aria-hidden="true" /> Back to Overview
                    &amp; Tracks
                  </button>
                </div>
              </div>
              <SessionCadenceVisual />
            </div>
          </section>
        )}

        {page === "inquiry" && (
          <div className="coach-inquiry-grid">
            <section className="coach-inquiry-aside">
              <div>
                <div className="coach-kicker">Get in touch</div>
                <h1>
                  {content.inquiryHeadingStart}
                  <em>{content.inquiryHeadingEmphasis}</em>
                </h1>
                <p className="coach-lead">{content.inquiryLead}</p>
              </div>

              <div className="coach-fallback-card">
                <div className="coach-subhead">Email me directly</div>
                <div className="coach-fallback-row">
                  <a
                    className="coach-email-link"
                    href={
                      "mailto:" +
                      contactEmail +
                      "?subject=" +
                      encodeURIComponent("Coaching inquiry")
                    }
                  >
                    <span id="coaching-email">{contactEmail}</span>
                  </a>
                  <button
                    type="button"
                    data-copy-email=""
                    className="coach-btn coach-btn-sm"
                    aria-live="polite"
                    aria-pressed={copyStatus !== "Copy"}
                    onClick={handleCopyEmail}
                  >
                    {copyStatus === "Copied" ? (
                      <Check size={15} aria-hidden="true" />
                    ) : (
                      <Copy size={15} aria-hidden="true" />
                    )}
                    <span>{copyStatus}</span>
                  </button>
                </div>
                <p className="coach-form-note">
                  {contactEmail.endsWith("@example.org")
                    ? "This is a preview address. Replace it before sending an inquiry."
                    : "Open your email app with the link above or copy the address."}
                </p>
              </div>

              <div className="coach-privacy-box">
                <ShieldCheck
                  size={20}
                  aria-hidden="true"
                  style={{ flexShrink: 0, marginTop: 2 }}
                />
                <div>
                  <strong>You decide when to send.</strong> Review the draft in
                  your email app. This site doesn’t save your answers or take payment.
                </div>
              </div>

              <div className="coach-hero-actions">
                <button
                  type="button"
                  className="coach-btn coach-btn-sm"
                  onClick={() => navigate("home")}
                >
                  <ArrowLeft size={15} aria-hidden="true" /> Review tracks
                </button>
                <button
                  type="button"
                  className="coach-btn coach-btn-sm"
                  onClick={() => navigate("sessions")}
                >
                  Review sessions &amp; CAD rates
                </button>
              </div>
            </section>

            <form
              className="coach-form"
              noValidate
              onSubmit={handleInquirySubmit}
              aria-label="Tailored coaching inquiry form"
            >
              {errorCount > 0 && (
                <div
                  className="coach-error-summary coach-field-full"
                  role="alert"
                >
                  Please fix {errorCount}{" "}
                  {errorCount === 1 ? "field" : "fields"} below before opening
                  your email draft.
                </div>
              )}

              {draftHref && (
                <div
                  className="coach-draft-ready coach-field-full"
                  role="status"
                >
                  <strong>Tailored email draft ready for {contactEmail}</strong>
                  {draftSummary && <span>{draftSummary}</span>}
                  <a
                    data-mailto-draft=""
                    className="coach-draft-link"
                    href={draftHref}
                  >
                    Open email draft in your mail app{" "}
                    <ArrowUpRight size={15} aria-hidden="true" />
                  </a>
                </div>
              )}

              <div className="coach-field coach-field-full">
                <label htmlFor="coaching-name">Your name (required)</label>
                <input
                  id="coaching-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  aria-invalid={!!errors.name}
                  aria-describedby={errors.name ? "name-error" : undefined}
                  placeholder="Full name (1–70 characters)"
                />
                {errors.name && (
                  <span className="coach-error" role="alert" id="name-error">
                    {errors.name}
                  </span>
                )}
              </div>

              <div className="coach-field coach-field-full">
                <label htmlFor="coaching-reply-email">
                  Email address (required)
                </label>
                <input
                  id="coaching-reply-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? "email-error" : undefined}
                  placeholder="you@example.org"
                />
                {errors.email && (
                  <span className="coach-error" role="alert" id="email-error">
                    {errors.email}
                  </span>
                )}
              </div>

              <div className="coach-field coach-field-full">
                <label htmlFor="coaching-track">
                  Coaching track (required)
                </label>
                <select
                  id="coaching-track"
                  name="track"
                  value={selectedTrack}
                  onChange={(e) => setSelectedTrack(e.target.value)}
                  aria-invalid={!!errors.track}
                  aria-describedby={errors.track ? "track-error" : undefined}
                >
                  {trackTitles.map((title) => (
                    <option key={title} value={title}>
                      {title}
                    </option>
                  ))}
                </select>
                {errors.track && (
                  <span className="coach-error" role="alert" id="track-error">
                    {errors.track}
                  </span>
                )}
              </div>

              <div className="coach-field coach-field-full">
                <label htmlFor="coaching-session">
                  Session format (required)
                </label>
                <select
                  id="coaching-session"
                  name="session"
                  value={selectedSession}
                  onChange={(e) => setSelectedSession(e.target.value)}
                  aria-invalid={!!errors.session}
                  aria-describedby={
                    errors.session ? "session-error" : undefined
                  }
                >
                  {sessionTitles.map((title) => (
                    <option key={title} value={title}>
                      {title}
                    </option>
                  ))}
                </select>
                {errors.session && (
                  <span className="coach-error" role="alert" id="session-error">
                    {errors.session}
                  </span>
                )}
              </div>

              <div className="coach-field">
                <label htmlFor="coaching-level">
                  Experience level (required)
                </label>
                <select
                  id="coaching-level"
                  name="experienceLevel"
                  value={experienceLevel}
                  onChange={(e) => setExperienceLevel(e.target.value)}
                  aria-invalid={!!errors.experienceLevel}
                  aria-describedby={
                    errors.experienceLevel ? "level-error" : undefined
                  }
                >
                  {content.experienceLevels.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
                {errors.experienceLevel && (
                  <span className="coach-error" role="alert" id="level-error">
                    {errors.experienceLevel}
                  </span>
                )}
              </div>

              <div className="coach-field">
                <label htmlFor="coaching-availability">
                  Availability (optional)
                </label>
                <input
                  id="coaching-availability"
                  name="availability"
                  type="text"
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value)}
                  placeholder="Flexible (default) or e.g. Tue/Thu evenings ET"
                />
              </div>

              <div className="coach-field coach-field-full">
                <div className="coach-label-row">
                  <label htmlFor="coaching-goals">
                    Goals &amp; context (required)
                  </label>
                  <span className="coach-mono" aria-live="polite">
                    {goals.trim().length} / 500
                  </span>
                </div>
                <textarea
                  id="coaching-goals"
                  name="goals"
                  rows={4}
                  required
                  value={goals}
                  onChange={(e) => setGoals(e.target.value)}
                  aria-invalid={!!errors.goals}
                  aria-describedby={errors.goals ? "goals-error" : undefined}
                  placeholder="Share what you are building, where you want feedback, and any upcoming milestones…"
                />
                {errors.goals && (
                  <span className="coach-error" role="alert" id="goals-error">
                    {errors.goals}
                  </span>
                )}
              </div>

              <button
                type="submit"
                className="coach-btn coach-btn-primary coach-btn-block coach-field-full"
              >
                <span>Open tailored email draft</span>
                <ArrowUpRight size={18} aria-hidden="true" />
              </button>

              <p className="coach-form-note coach-field-full">
                Opens your local email app with a prefilled subject and body so
                you can review and send it directly. Omitting availability
                defaults to <strong>Flexible</strong>.
              </p>
            </form>
          </div>
        )}
      </main>

      <footer className="coach-footer">
        <div className="coach-container coach-footer-inner">
          <span>
            © {content.brandName} · {content.locationNote}
          </span>
          <div className="coach-footer-links">
            <button type="button" onClick={() => navigate("home")}>
              Overview &amp; Tracks
            </button>
            <button type="button" onClick={() => navigate("sessions")}>
              Sessions
            </button>
            <button type="button" onClick={() => navigate("inquiry")}>
              Tailored Inquiry
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
