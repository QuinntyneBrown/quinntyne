import React, { useState, useEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  MapPin,
  Calendar,
  Tag,
  Banknote,
  Mail,
  Ban,
} from "lucide-react";
import type { CatalogItem } from "./CatalogView";
import { formatCad, PAYMENT_METHODS } from "./marketplace.js";
import { resolveArtwork } from "./artwork.js";

type ItemDetailViewProps = {
  item: CatalogItem | null;
  onBack: () => void;
  onContactSeller: (itemId: string) => void;
};

export default function ItemDetailView({
  item,
  onBack,
  onContactSeller,
}: ItemDetailViewProps) {
  const [imageIndex, setImageIndex] = useState(0);

  useEffect(() => {
    setImageIndex(0);
  }, [item?.id]);

  if (!item) {
    return (
      <div className="mp-container mp-stack-lg">
        <button type="button" className="mp-back-link" onClick={onBack}>
          <ChevronLeft size={18} aria-hidden="true" />
          Back to catalog
        </button>
        <section className="mp-empty-state">
          <h1>Item not found</h1>
          <p>
            That listing is not in the current catalog. Browse available local
            items instead.
          </p>
          <button
            type="button"
            className="mp-btn mp-btn--primary"
            onClick={onBack}
          >
            Back to catalog
          </button>
        </section>
      </div>
    );
  }

  const isSold = item.status === "sold";
  const images = item.images;
  const activeImage = images[imageIndex] || images[0];

  const stepImage = (delta: number) => {
    setImageIndex((prev) => (prev + delta + images.length) % images.length);
  };

  return (
    <div className="mp-container mp-stack-lg">
      <div className="mp-detail-top">
        <button type="button" className="mp-back-link" onClick={onBack}>
          <ChevronLeft size={18} aria-hidden="true" />
          Back to catalog
        </button>
        <span className="mp-mono-meta">Listing ID: {item.id}</span>
      </div>

      {isSold && (
        <div
          className="mp-alert mp-alert--sold"
          role="status"
          data-sold-banner=""
        >
          <span className="mp-badge mp-badge--sold">Sold</span>
          <span>
            This item has already been sold and is no longer accepting buyer
            inquiries.
          </span>
        </div>
      )}

      <div className="mp-detail-grid">
        <section className="mp-gallery" aria-label="Item images">
          <div
            className={`mp-gallery__stage${isSold ? " mp-gallery__stage--sold" : ""}`}
            tabIndex={0}
            role="region"
            aria-label={`Item photograph ${imageIndex + 1} of ${images.length}. Use left and right arrow keys to switch views.`}
            data-gallery-stage=""
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") {
                e.preventDefault();
                stepImage(1);
              } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                stepImage(-1);
              }
            }}
          >
            <img
              src={resolveArtwork(activeImage.ref)}
              alt={activeImage.alt}
              width={800}
              height={600}
            />
            {isSold && (
              <span className="mp-badge mp-badge--sold mp-badge--overlay">
                Sold
              </span>
            )}
          </div>

          <div className="mp-gallery__bar">
            <div
              className="mp-gallery__thumbs"
              role="group"
              aria-label="Choose item view"
            >
              {images.map((img, idx) => (
                <button
                  key={img.ref + idx}
                  type="button"
                  className="mp-gallery__thumb"
                  data-gallery-thumb=""
                  aria-current={idx === imageIndex ? "true" : undefined}
                  aria-label={`View image ${idx + 1} of ${images.length}: ${img.alt}`}
                  onClick={() => setImageIndex(idx)}
                >
                  <img
                    src={resolveArtwork(img.ref)}
                    alt={img.alt}
                    width={800}
                    height={600}
                  />
                </button>
              ))}
            </div>

            {images.length > 1 && (
              <div className="mp-gallery__arrows">
                <button
                  type="button"
                  className="mp-icon-btn"
                  aria-label="Previous image"
                  onClick={() => stepImage(-1)}
                >
                  <ArrowLeft size={18} />
                </button>
                <span className="mp-mono-meta" aria-live="polite">
                  {imageIndex + 1} / {images.length}
                </span>
                <button
                  type="button"
                  className="mp-icon-btn"
                  aria-label="Next image"
                  onClick={() => stepImage(1)}
                >
                  <ArrowRight size={18} />
                </button>
              </div>
            )}
          </div>
        </section>

        <section className="mp-detail-card">
          <div className="mp-detail-card__badges">
            <span
              className={
                isSold
                  ? "mp-badge mp-badge--sold"
                  : "mp-badge mp-badge--available"
              }
            >
              {isSold ? "Sold" : "Available"}
            </span>
            <span className="mp-badge mp-badge--condition">
              {item.condition}
            </span>
            <span className="mp-badge mp-badge--subtle">
              <Tag size={12} aria-hidden="true" />
              {item.category}
            </span>
          </div>

          <h1 className="mp-detail-title">{item.title}</h1>
          <div className="mp-price mp-price--lg">
            {formatCad(item.priceCad)}
          </div>

          <p className="mp-detail-desc">{item.description}</p>

          <dl className="mp-meta-list">
            <div>
              <dt>
                <MapPin size={15} aria-hidden="true" /> Pickup neighbourhood
              </dt>
              <dd>{item.pickupArea}</dd>
            </div>
            <div>
              <dt>
                <Calendar size={15} aria-hidden="true" /> Listed
              </dt>
              <dd className="mp-mono-meta">{item.listedDate}</dd>
            </div>
          </dl>

          <div className="mp-payment-box">
            <div className="mp-payment-box__head">
              <Banknote size={17} aria-hidden="true" />
              <h2>Accepted in-person CAD payment</h2>
            </div>
            <ul className="mp-payment-pills">
              {PAYMENT_METHODS.map((method) => (
                <li key={method} className="mp-payment-pill">
                  {method}
                </li>
              ))}
            </ul>
            <p className="mp-payment-box__note">
              Inspect the item in person at pickup before paying. Strictly no
              online checkout, shopping cart, or card processing.
            </p>
          </div>

          <div className="mp-detail-actions">
            {isSold ? (
              <>
                <button
                  type="button"
                  className="mp-btn mp-btn--blocked mp-btn--lg"
                  disabled
                  aria-disabled="true"
                  data-contact-seller=""
                >
                  <Ban size={18} aria-hidden="true" />
                  Contact seller (Sold)
                </button>
                <p className="mp-helper-text">
                  This listing is sold. Inquiries are disabled.
                </p>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="mp-btn mp-btn--primary mp-btn--lg"
                  data-contact-seller=""
                  onClick={() => onContactSeller(item.id)}
                >
                  <Mail size={18} aria-hidden="true" />
                  Contact seller
                </button>
                <p className="mp-helper-text">
                  Prepares a prefilled email draft bound to this item for
                  confirming payment and local pickup.
                </p>
              </>
            )}
          </div>

          <div className="mp-specs">
            <h2>Specifications</h2>
            <ul className="mp-specs__list" data-specs-list="">
              {item.specs.map((spec) => (
                <li key={spec}>{spec}</li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
