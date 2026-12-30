import React, { useEffect, useMemo, useRef, useState } from "react";
import defaultCatalogData from "./catalog.json";
import { validateCatalog, DEFAULT_CRITERIA } from "./marketplace.js";
import MarketplaceShell, { type MarketplacePage } from "./MarketplaceShell";
import CatalogView, { type CatalogItem, type Criteria } from "./CatalogView";
import ItemDetailView from "./ItemDetailView";
import InquiryView from "./InquiryView";

export const viewport = "web";

export const pages = {
  home: "home",
  detail: "detail",
  inquiry: "inquiry",
  sold: "sold",
} as const;

export type MarketplaceProps = {
  start?: string;
  catalog?: unknown;
  contactEmail?: string;
};

export default function Marketplace({
  start = pages.home,
  catalog = defaultCatalogData,
  contactEmail,
}: MarketplaceProps) {
  const validated = useMemo(() => validateCatalog(catalog), [catalog]);
  const items = validated.items as CatalogItem[];
  const seller = validated.seller;
  const resolvedEmail = contactEmail || seller.contactEmail;

  const firstAvailable = items.find((i) => i.status === "available") || null;
  const firstSold = items.find((i) => i.status === "sold") || null;

  const [view, setView] = useState<MarketplacePage>(() => {
    if (start === pages.detail || start === pages.sold) return "detail";
    if (start === pages.inquiry) return "inquiry";
    return "home";
  });

  const [selectedItemId, setSelectedItemId] = useState<string | null>(() => {
    if (start === pages.sold) return firstSold?.id ?? null;
    if (start === pages.detail || start === pages.inquiry)
      return firstAvailable?.id ?? items[0]?.id ?? null;
    return firstAvailable?.id ?? null;
  });

  const [criteria, setCriteria] = useState<Criteria>(
    () => ({ ...(DEFAULT_CRITERIA as Criteria) }),
  );

  const selectedItem =
    items.find((entry) => entry.id === selectedItemId) || null;
  const availableCount = items.filter((i) => i.status === "available").length;
  const soldCount = items.filter((i) => i.status === "sold").length;

  const previousView = useRef(view);
  useEffect(() => {
    const previous = previousView.current;
    previousView.current = view;
    if (view === "home" && previous !== "home" && selectedItemId) {
      document.querySelector<HTMLElement>(
        `[data-item-id="${CSS.escape(selectedItemId)}"] .mp-card__trigger`,
      )?.focus();
    } else if (view === "detail" && previous === "inquiry") {
      document.querySelector<HTMLElement>("[data-contact-seller]")?.focus();
    }
  }, [view, selectedItemId]);

  const scrollTop = () => {
    if (typeof window !== "undefined") window.scrollTo(0, 0);
  };

  const openHome = () => {
    setView("home");
    scrollTop();
  };

  const openDetail = (itemId: string) => {
    setSelectedItemId(itemId);
    setView("detail");
    scrollTop();
  };

  const openInquiry = (itemId: string) => {
    const target = items.find((entry) => entry.id === itemId);
    if (!target || target.status === "sold") return;
    setSelectedItemId(itemId);
    setView("inquiry");
    scrollTop();
  };

  return (
    <MarketplaceShell
      active={view}
      sellerName={seller.name}
      sellerCity={seller.city}
      availableCount={availableCount}
      soldCount={soldCount}
      onNavigateHome={openHome}
    >
      {view === "home" && (
        <CatalogView
          items={items}
          catalogErrors={validated.errors}
          criteria={criteria}
          sellerCity={seller.city}
          onChangeCriteria={setCriteria}
          onSelectItem={openDetail}
        />
      )}
      {view === "detail" && (
        <ItemDetailView
          item={selectedItem}
          onBack={openHome}
          onContactSeller={openInquiry}
        />
      )}
      {view === "inquiry" && (
        <InquiryView
          item={selectedItem}
          allItems={items}
          contactEmail={resolvedEmail}
          onBackToItem={() => {
            if (selectedItem) openDetail(selectedItem.id);
            else openHome();
          }}
          onBackToCatalog={openHome}
        />
      )}
    </MarketplaceShell>
  );
}
