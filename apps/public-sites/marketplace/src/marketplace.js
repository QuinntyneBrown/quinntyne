export const CONDITIONS = ["New", "Like New", "Good", "Fair"];
export const USED_CONDITIONS = ["Like New", "Good", "Fair"];
export const STATUSES = ["available", "sold"];
export const PAYMENT_METHODS = ["Cash (CAD)", "Interac e-Transfer (CAD)"];
export const PRICE_TIERS = [
  { id: "All", label: "All prices" },
  { id: "under-50", label: "Under $50 CAD" },
  { id: "50-200", label: "$50–$200 CAD" },
  { id: "200-plus", label: "$200+ CAD" },
];
export const SORT_OPTIONS = [
  { id: "featured", label: "Featured / Newest" },
  { id: "price-asc", label: "Price: Low to High" },
  { id: "price-desc", label: "Price: High to Low" },
];
export const DEFAULT_CRITERIA = {
  query: "",
  condition: "All",
  category: "All",
  priceTier: "All",
  includeSold: false,
  sort: "featured",
};

const EMAIL_RE = /^[^@\s\r\n]+@[^@\s\r\n]+\.[^@\s\r\n]+$/;
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidIsoDate(value) {
  if (typeof value !== "string") return false;
  const match = ISO_DATE_RE.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

export function isLocalImageRef(ref) {
  if (typeof ref !== "string") return false;
  const trimmed = ref.trim();
  if (!trimmed) return false;
  if (/^(https?:|\/\/|javascript:|vbscript:)/i.test(trimmed)) return false;
  return (
    trimmed.startsWith("local://") ||
    trimmed.startsWith("./") ||
    trimmed.startsWith("../")
  );
}

export function validateCatalogItem(item, index = 0) {
  const errors = [];
  const prefix = `Item[${index}]`;
  if (!item || typeof item !== "object" || Array.isArray(item)) {
    return { valid: false, errors: [`${prefix}: must be an object.`] };
  }

  if (typeof item.id !== "string" || !item.id.trim())
    errors.push(`${prefix}: id must be a non-empty string.`);
  if (typeof item.title !== "string" || !item.title.trim())
    errors.push(`${prefix}: title must be a non-empty string.`);
  if (
    typeof item.priceCad !== "number" ||
    !Number.isFinite(item.priceCad) ||
    item.priceCad < 0
  )
    errors.push(`${prefix}: priceCad must be a finite number >= 0.`);
  if (!CONDITIONS.includes(item.condition))
    errors.push(
      `${prefix}: condition must be one of ${CONDITIONS.join(", ")}.`,
    );
  if (typeof item.category !== "string" || !item.category.trim())
    errors.push(`${prefix}: category must be a non-empty string.`);
  if (!STATUSES.includes(item.status))
    errors.push(`${prefix}: status must be "available" or "sold".`);
  if (typeof item.pickupArea !== "string" || !item.pickupArea.trim())
    errors.push(`${prefix}: pickupArea must be a non-empty string.`);
  if (typeof item.description !== "string" || !item.description.trim())
    errors.push(`${prefix}: description must be a non-empty string.`);
  if (
    !Array.isArray(item.specs) ||
    item.specs.length === 0 ||
    !item.specs.every((s) => typeof s === "string" && s.trim().length > 0)
  )
    errors.push(`${prefix}: specs must be a non-empty list of strings.`);
  if (
    !Array.isArray(item.images) ||
    item.images.length === 0 ||
    !item.images.every(
      (img) =>
        img &&
        typeof img === "object" &&
        isLocalImageRef(img.ref) &&
        typeof img.alt === "string" &&
        img.alt.trim().length > 0,
    )
  )
    errors.push(
      `${prefix}: images must contain local refs with non-empty alt text.`,
    );
  if (!isValidIsoDate(item.listedDate))
    errors.push(`${prefix}: listedDate must be a valid ISO YYYY-MM-DD date.`);

  if (errors.length > 0) return { valid: false, errors };

  return {
    valid: true,
    errors: [],
    item: {
      id: item.id.trim(),
      title: item.title.trim(),
      priceCad: item.priceCad,
      condition: item.condition,
      category: item.category.trim(),
      status: item.status,
      pickupArea: item.pickupArea.trim(),
      description: item.description.trim(),
      specs: item.specs.map((s) => s.trim()),
      images: item.images.map((img) => ({
        ref: img.ref.trim(),
        alt: img.alt.trim(),
      })),
      listedDate: item.listedDate,
    },
  };
}

export function validateCatalog(raw) {
  const errors = [];
  const defaultSeller = {
    name: "Quinntyne Brown",
    city: "Toronto, ON",
    contactEmail: "marketplace@example.org",
    acceptedPayments: [...PAYMENT_METHODS],
  };

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      seller: defaultSeller,
      items: [],
      errors: ["Catalog root must be an object with an items array."],
    };
  }

  const sellerRaw = raw.seller && typeof raw.seller === "object" ? raw.seller : {};
  const contactEmail =
    typeof sellerRaw.contactEmail === "string" &&
    EMAIL_RE.test(sellerRaw.contactEmail.trim())
      ? sellerRaw.contactEmail.trim()
      : defaultSeller.contactEmail;
  const seller = {
    name:
      typeof sellerRaw.name === "string" && sellerRaw.name.trim()
        ? sellerRaw.name.trim()
        : defaultSeller.name,
    city:
      typeof sellerRaw.city === "string" && sellerRaw.city.trim()
        ? sellerRaw.city.trim()
        : defaultSeller.city,
    contactEmail,
    acceptedPayments: [...PAYMENT_METHODS],
  };

  if (!Array.isArray(raw.items)) {
    return {
      seller,
      items: [],
      errors: ["Catalog items must be an array."],
    };
  }

  const items = [];
  const seenIds = new Set();
  raw.items.forEach((entry, index) => {
    const check = validateCatalogItem(entry, index);
    if (!check.valid) {
      errors.push(...check.errors);
      return;
    }
    if (seenIds.has(check.item.id)) {
      errors.push(`Item[${index}]: duplicate id "${check.item.id}".`);
      return;
    }
    seenIds.add(check.item.id);
    items.push(check.item);
  });

  return { seller, items, errors };
}

export function formatCad(priceCad) {
  if (typeof priceCad !== "number" || !Number.isFinite(priceCad) || priceCad < 0)
    return "$0 CAD";
  const hasCents = !Number.isInteger(priceCad);
  const formatted = new Intl.NumberFormat("en-CA", {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  }).format(priceCad);
  return `$${formatted} CAD`;
}

export function getCategories(items) {
  return [...new Set(items.map((item) => item.category))].sort((a, b) =>
    a.localeCompare(b),
  );
}

export function matchesPriceTier(priceCad, tier) {
  if (!tier || tier === "All") return true;
  if (tier === "under-50") return priceCad < 50;
  if (tier === "50-200") return priceCad >= 50 && priceCad <= 200;
  if (tier === "200-plus") return priceCad > 200;
  return true;
}

export function filterAndSortItems(items, rawCriteria = {}) {
  const criteria = { ...DEFAULT_CRITERIA, ...rawCriteria };
  const q = String(criteria.query || "").trim().toLowerCase();

  const filtered = items.filter((item) => {
    if (!criteria.includeSold && item.status === "sold") return false;
    if (criteria.condition === "New" && item.condition !== "New") return false;
    if (
      criteria.condition === "Used" &&
      !USED_CONDITIONS.includes(item.condition)
    )
      return false;
    if (
      criteria.category &&
      criteria.category !== "All" &&
      item.category !== criteria.category
    )
      return false;
    if (!matchesPriceTier(item.priceCad, criteria.priceTier)) return false;

    if (q) {
      const haystack = [
        item.title,
        item.description,
        item.category,
        item.condition,
        item.pickupArea,
        ...(item.specs || []),
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  if (criteria.sort === "price-asc") {
    sorted.sort(
      (a, b) => a.priceCad - b.priceCad || b.listedDate.localeCompare(a.listedDate),
    );
  } else if (criteria.sort === "price-desc") {
    sorted.sort(
      (a, b) => b.priceCad - a.priceCad || b.listedDate.localeCompare(a.listedDate),
    );
  } else {
    sorted.sort((a, b) => {
      if (a.status !== b.status) return a.status === "available" ? -1 : 1;
      return b.listedDate.localeCompare(a.listedDate) || a.title.localeCompare(b.title);
    });
  }
  return sorted;
}

export function buildSellerInquiry(
  {
    itemId = "",
    buyerName = "",
    buyerEmail = "",
    paymentMethod = "",
    pickupWindow = "",
    message = "",
  } = {},
  catalogItems = [],
  sellerAddress = "marketplace@example.org",
) {
  const errors = {};
  const normalizedId = typeof itemId === "string" ? itemId.trim() : "";
  const item = Array.isArray(catalogItems)
    ? catalogItems.find((entry) => entry && entry.id === normalizedId)
    : undefined;

  // Defense-in-depth sold and unknown item guard
  if (!item) {
    errors.itemId = "This item could not be found in the catalog.";
  } else if (item.status === "sold") {
    errors.itemId =
      "This item has already been sold and is no longer accepting inquiries.";
  }

  const name = typeof buyerName === "string" ? buyerName.trim() : "";
  if (!name || name.length > 70 || /[\r\n]/.test(name)) {
    errors.buyerName = "Enter a name between 1 and 70 characters.";
  }

  const email = typeof buyerEmail === "string" ? buyerEmail.trim() : "";
  if (
    !email ||
    email.length > 120 ||
    /[\r\n]/.test(buyerEmail) ||
    !EMAIL_RE.test(email)
  ) {
    errors.buyerEmail = "Enter a valid email address up to 120 characters.";
  }

  if (!PAYMENT_METHODS.includes(paymentMethod)) {
    errors.paymentMethod =
      "Choose Cash (CAD) or Interac e-Transfer (CAD) for in-person payment.";
  }

  const windowText = typeof pickupWindow === "string" ? pickupWindow.trim() : "";
  if (
    !windowText ||
    windowText.length > 120 ||
    /[\r\n]/.test(pickupWindow)
  ) {
    errors.pickupWindow =
      "Enter a preferred pickup window between 1 and 120 characters.";
  }

  const msg = typeof message === "string" ? message.trim() : "";
  if (!msg || msg.length > 380) {
    errors.message = "Enter a message between 1 and 380 characters.";
  }

  const to =
    typeof sellerAddress === "string" && EMAIL_RE.test(sellerAddress.trim())
      ? sellerAddress.trim()
      : "marketplace@example.org";

  if (Object.keys(errors).length > 0) {
    return { errors, item: item || null };
  }

  const priceLabel = formatCad(item.priceCad);
  const subject = `Marketplace inquiry · ${item.title} (${priceLabel})`;
  const body = [
    "Hi Quinntyne,",
    "",
    msg,
    "",
    `Item: ${item.title} (${item.id})`,
    `Price: ${priceLabel} (${item.condition})`,
    `Pickup neighbourhood: ${item.pickupArea}`,
    `Preferred in-person payment: ${paymentMethod}`,
    `Preferred pickup window: ${windowText}`,
    "",
    "Thanks,",
    name,
    email,
  ].join("\n");

  const href =
    "mailto:" +
    to +
    "?subject=" +
    encodeURIComponent(subject) +
    "&body=" +
    encodeURIComponent(body);

  return {
    errors,
    href,
    subject,
    body,
    to,
    item,
  };
}
