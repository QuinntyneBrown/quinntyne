import React, { useState, useRef, useEffect } from "react";
import { ChevronLeft, Copy, Check, Mail, ArrowUpRight } from "lucide-react";
import type { CatalogItem } from "./CatalogView";
import {
  PAYMENT_METHODS,
  formatCad,
  buildSellerInquiry,
} from "./marketplace.js";
import { resolveArtwork } from "./artwork.js";

type InquiryViewProps = {
  item: CatalogItem | null;
  allItems: CatalogItem[];
  contactEmail: string;
  onBackToItem: () => void;
  onBackToCatalog: () => void;
};

type DraftResult = {
  href: string;
  subject: string;
  body: string;
  to: string;
};

export default function InquiryView({
  item,
  allItems,
  contactEmail,
  onBackToItem,
  onBackToCatalog,
}: InquiryViewProps) {
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_METHODS[0]);
  const [pickupWindow, setPickupWindow] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState<DraftResult | null>(null);
  const [copyState, setCopyState] = useState<"Copy" | "Copied" | "Selected">(
    "Copy",
  );
  const [draftCopyState, setDraftCopyState] = useState<
    "Copy draft text" | "Draft copied"
  >("Copy draft text");

  const copyTimer = useRef<number>();
  const draftTimer = useRef<number>();

  useEffect(() => {
    return () => {
      clearTimeout(copyTimer.current);
      clearTimeout(draftTimer.current);
    };
  }, []);

  useEffect(() => {
    setErrors({});
    setDraft(null);
  }, [item?.id]);

  // Defense-in-depth UI guard when item is missing or sold
  if (!item || item.status === "sold") {
    const isSold = item?.status === "sold";
    return (
      <div className="mp-container mp-stack-lg">
        <button type="button" className="mp-back-link" onClick={onBackToCatalog}>
          <ChevronLeft size={18} aria-hidden="true" />
          Back to catalog
        </button>
        <h1>{isSold ? "Inquiries closed for this item" : "Item unavailable"}</h1>
        <div
          className="mp-alert mp-alert--sold"
          role="alert"
          data-sold-banner=""
        >
          <span className="mp-badge mp-badge--sold">
            {isSold ? "Sold" : "Unavailable"}
          </span>
          <span>
            {isSold
              ? `${item.title} (${formatCad(item.priceCad)}) has already been sold and is no longer accepting inquiries.`
              : "The requested listing could not be found in the catalog."}
          </span>
        </div>
        <div>
          <button
            type="button"
            className="mp-btn mp-btn--primary"
            onClick={onBackToCatalog}
          >
            Browse available items
          </button>
        </div>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const result = buildSellerInquiry(
      {
        itemId: item.id,
        buyerName,
        buyerEmail,
        paymentMethod,
        pickupWindow,
        message,
      },
      allItems,
      contactEmail,
    );
    setErrors(result.errors);
    if (!result.href) {
      setDraft(null);
      return;
    }
    setDraft({
      href: result.href,
      subject: result.subject,
      body: result.body,
      to: result.to,
    });
    try {
      window.location.href = result.href;
    } catch {
      // Browser environment without mailto handler: fallback draft panel stays visible.
    }
  };

  const copyFallbackEmail = async () => {
    try {
      if (!navigator.clipboard || !navigator.clipboard.writeText) {
        throw new Error("Clipboard API unavailable");
      }
      await navigator.clipboard.writeText(contactEmail);
      setCopyState("Copied");
    } catch {
      const target = document.getElementById("mp-fallback-email");
      if (target) {
        const range = document.createRange();
        range.selectNodeContents(target);
        window.getSelection()?.removeAllRanges();
        window.getSelection()?.addRange(range);
      }
      setCopyState("Selected");
    }
    clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopyState("Copy"), 2500);
  };

  const copyDraftText = async () => {
    if (!draft) return;
    const text = `To: ${draft.to}\nSubject: ${draft.subject}\n\n${draft.body}`;
    try {
      await navigator.clipboard?.writeText(text);
      setDraftCopyState("Draft copied");
      clearTimeout(draftTimer.current);
      draftTimer.current = window.setTimeout(
        () => setDraftCopyState("Copy draft text"),
        2500,
      );
    } catch {
      // Visible pre block can be copied manually
    }
  };

  const fieldAria = (name: string) => ({
    "aria-invalid": errors[name] ? ("true" as const) : undefined,
    "aria-describedby": errors[name] ? `mp-${name}-error` : undefined,
  });

  const errorCount = Object.keys(errors).length;

  return (
    <div className="mp-container mp-stack-lg">
      <button type="button" className="mp-back-link" onClick={onBackToItem}>
        <ChevronLeft size={18} aria-hidden="true" />
        Back to {item.title}
      </button>

      <div className="mp-inquiry-header">
        <h1>Contact seller</h1>
        <p className="mp-hero__lead">
          Send an item-specific inquiry to confirm condition, preferred in-person
          CAD payment, and a local pickup window.
        </p>
      </div>

      <div className="mp-inquiry-grid">
        <div className="mp-stack-md">
          <form
            className="mp-form-card"
            noValidate
            onSubmit={handleSubmit}
            aria-label={`Inquiry for ${item.title}`}
          >
            {errorCount > 0 && (
              <div className="mp-alert mp-alert--danger" role="alert">
                Please fix {errorCount} highlighted{" "}
                {errorCount === 1 ? "field" : "fields"} before opening your
                email draft.
              </div>
            )}

            <div className="mp-field">
              <label className="mp-label" htmlFor="mp-buyerName">
                Your name
              </label>
              <input
                id="mp-buyerName"
                name="buyerName"
                type="text"
                className="mp-input"
                autoComplete="name"
                maxLength={70}
                required
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder="Full name"
                {...fieldAria("buyerName")}
              />
              {errors.buyerName && (
                <span
                  className="mp-field-error"
                  id="mp-buyerName-error"
                  role="alert"
                >
                  {errors.buyerName}
                </span>
              )}
            </div>

            <div className="mp-field">
              <label className="mp-label" htmlFor="mp-buyerEmail">
                Email address
              </label>
              <input
                id="mp-buyerEmail"
                name="buyerEmail"
                type="email"
                className="mp-input"
                autoComplete="email"
                maxLength={120}
                required
                value={buyerEmail}
                onChange={(e) => setBuyerEmail(e.target.value)}
                placeholder="you@example.org"
                {...fieldAria("buyerEmail")}
              />
              {errors.buyerEmail && (
                <span
                  className="mp-field-error"
                  id="mp-buyerEmail-error"
                  role="alert"
                >
                  {errors.buyerEmail}
                </span>
              )}
            </div>

            <fieldset className="mp-fieldset">
              <legend className="mp-label">
                Preferred in-person payment (CAD)
              </legend>
              <div className="mp-radio-grid">
                {PAYMENT_METHODS.map((method) => (
                  <label key={method} className="mp-radio-card">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={method}
                      checked={paymentMethod === method}
                      onChange={() => setPaymentMethod(method)}
                      {...fieldAria("paymentMethod")}
                    />
                    <span>
                      <strong>{method}</strong>
                      <small>
                        {method === "Cash (CAD)"
                          ? "Exact Canadian cash upon inspection"
                          : "Sent in person when picking up"}
                      </small>
                    </span>
                  </label>
                ))}
              </div>
              {errors.paymentMethod && (
                <span
                  className="mp-field-error"
                  id="mp-paymentMethod-error"
                  role="alert"
                >
                  {errors.paymentMethod}
                </span>
              )}
            </fieldset>

            <div className="mp-field">
              <label className="mp-label" htmlFor="mp-pickupWindow">
                Preferred pickup window
              </label>
              <input
                id="mp-pickupWindow"
                name="pickupWindow"
                type="text"
                className="mp-input"
                maxLength={120}
                required
                value={pickupWindow}
                onChange={(e) => setPickupWindow(e.target.value)}
                placeholder={`e.g. Saturday 11:00–14:00 near ${item.pickupArea}`}
                {...fieldAria("pickupWindow")}
              />
              {errors.pickupWindow && (
                <span
                  className="mp-field-error"
                  id="mp-pickupWindow-error"
                  role="alert"
                >
                  {errors.pickupWindow}
                </span>
              )}
            </div>

            <div className="mp-field">
              <div className="mp-field__head">
                <label className="mp-label" htmlFor="mp-message">
                  Message to seller
                </label>
                <span className="mp-mono-meta" aria-live="polite">
                  {message.trim().length} / 380
                </span>
              </div>
              <textarea
                id="mp-message"
                name="message"
                className="mp-textarea"
                rows={4}
                maxLength={380}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ask about condition or confirm pickup timing…"
                {...fieldAria("message")}
              />
              {errors.message && (
                <span
                  className="mp-field-error"
                  id="mp-message-error"
                  role="alert"
                >
                  {errors.message}
                </span>
              )}
            </div>

            <button
              type="submit"
              className="mp-btn mp-btn--primary mp-btn--lg"
            >
              <Mail size={18} aria-hidden="true" />
              Open email draft
            </button>

            <p className="mp-helper-text">
              Opens your local email app with a prefilled draft. Review and send
              from your email client. This site saves no form data, cookies, or
              browser storage.
            </p>
          </form>

          {draft && (
            <section
              className="mp-draft-preview"
              role="status"
              aria-live="polite"
            >
              <div className="mp-draft-preview__head">
                <span className="mp-badge mp-badge--available">
                  Email draft ready
                </span>
                <h2>Review or copy your inquiry</h2>
              </div>
              <pre className="mp-draft-code">
                <code>{`To: ${draft.to}\nSubject: ${draft.subject}\n\n${draft.body}`}</code>
              </pre>
              <div className="mp-draft-actions">
                <a
                  className="mp-btn mp-btn--primary"
                  href={draft.href}
                  data-draft-mailto=""
                >
                  Open in email app
                  <ArrowUpRight size={16} aria-hidden="true" />
                </a>
                <button
                  type="button"
                  className="mp-btn mp-btn--secondary"
                  onClick={copyDraftText}
                >
                  <Copy size={15} aria-hidden="true" />
                  {draftCopyState}
                </button>
              </div>
            </section>
          )}
        </div>

        <aside className="mp-sidebar-card" aria-label="Selected item summary">
          <div className="mp-bound-item">
            <img
              className="mp-bound-item__thumb"
              src={resolveArtwork(item.images[0].ref)}
              alt={item.images[0].alt}
              width={800}
              height={600}
            />
            <div>
              <h2>{item.title}</h2>
              <div className="mp-price">{formatCad(item.priceCad)}</div>
              <p className="mp-bound-item__meta">
                {item.condition} · {item.pickupArea}
              </p>
            </div>
          </div>

          <div className="mp-payment-box">
            <div className="mp-payment-box__head">
              <h3>In-person CAD pickup</h3>
            </div>
            <p className="mp-payment-box__note">
              Accepted in person: Cash (CAD) or Interac e-Transfer (CAD). No
              online payment processing or deposits.
            </p>
          </div>

          <div className="mp-fallback-box">
            <div>
              <div className="mp-fallback-box__label">
                {contactEmail.endsWith("@example.org")
                  ? "Preview only · Placeholder seller email"
                  : "Direct seller email"}
              </div>
              <a
                className="mp-fallback-box__link"
                href={`mailto:${contactEmail}?subject=${encodeURIComponent(
                  `Marketplace inquiry · ${item.title} (${formatCad(item.priceCad)})`,
                )}`}
              >
                <span id="mp-fallback-email">{contactEmail}</span>
              </a>
            </div>
            <button
              type="button"
              className="mp-btn mp-btn--secondary mp-btn--sm"
              data-copy-email=""
              aria-live="polite"
              onClick={copyFallbackEmail}
            >
              {copyState === "Copied" ? (
                <Check size={15} aria-hidden="true" />
              ) : (
                <Copy size={15} aria-hidden="true" />
              )}
              {copyState}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
