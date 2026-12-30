import React, { useState } from "react";
import { ArrowUpRight, ArrowLeft, ArrowRight, Menu, X } from "lucide-react";
import { Mark } from "../shared/Brand";
export type Page =
  "home" | "collections" | "gallery" | "lightbox" | "about" | "inquiry";
export type Go = (screen: Page, collection?: number, image?: number) => void;
export type ScreenProps = { go?: Go; series?: number; slide?: number };
export const number = (n: number) => String(n).padStart(2, "0");
export const contact = "hello@quinton.com";
export type Picture = {
  id: string;
  alt: string;
  focus?: string;
  mono?: boolean;
};
export const projects: {
  name: string;
  tag: string;
  note: string;
  photos: Picture[];
}[] = [
  {
    name: "In good light",
    tag: "Portraits",
    note: "An open window, late afternoon sun, a few moments to settle in. The best part of a portrait session is seeing what happens once the camera feels familiar.",
    photos: [
      {
        id: "1531123897727-8f129e1688ce",
        alt: "Woman in a patterned blouse against a red backdrop",
        focus: "50% 42%",
      },
      {
        id: "1529139574466-a303027c1d8b",
        alt: "Woman in sunglasses tilting her face toward the sun with a daisy between her lips",
        focus: "50% 38%",
        mono: true,
      },
      {
        id: "1506794778202-cad84cf45f1d",
        alt: "Man in a textured sweater facing the camera",
        focus: "50% 36%",
        mono: true,
      },
      {
        id: "1524504388940-b1c1722653e1",
        alt: "Woman turning to look back over her shoulder",
      },
      {
        id: "1534528741775-53994a69daeb",
        alt: "Portrait in violet and blue studio light",
      },
      {
        id: "1531384441138-2736e62e0919",
        alt: "Smiling man in glasses and a beret holding a film camera",
        focus: "50% 37%",
        mono: true,
      },
    ],
  },
  {
    name: "Two of us",
    tag: "Weddings",
    note: "Before the aisle and after the last dance, there are all those unplanned moments in between. A collection of wedding photographs about being together.",
    photos: [
      {
        id: "1519741497674-611481863552",
        alt: "A newly married couple standing together outdoors",
      },
      {
        id: "1511285560929-80b456fea0bc",
        alt: "Newlyweds releasing balloons with their guests",
        mono: true,
      },
      {
        id: "1519225421980-715cb0215aed",
        alt: "Wedding table with flowers and place settings",
      },
      {
        id: "1511795409834-ef04bbd61622",
        alt: "Orange flowers and glassware on a wooden banquet table",
      },
      {
        id: "1515934751635-c81c6bc9a2d8",
        alt: "Two wedding bands resting on white roses",
        mono: true,
      },
      {
        id: "1469371670807-013ccf25f16a",
        alt: "Flower arrangements lining an outdoor wedding aisle",
      },
    ],
  },
  {
    name: "After hours",
    tag: "Street",
    note: "A walk through the city as day gives way to night. Pedestrians head home, the windows light up, and familiar blocks take on a different shape.",
    photos: [
      {
        id: "1517935706615-2717063c2225",
        alt: "Toronto city skyline under an evening sky",
        focus: "50% 16%",
      },
      {
        id: "1519501025264-65ba15a82390",
        alt: "City buildings rising over busy streets",
        mono: true,
      },
      {
        id: "1480714378408-67cf0d13bc1b",
        alt: "City skyline in the last light of the day",
      },
      {
        id: "1477959858617-67f85cf4f1df",
        alt: "Skyscrapers in the city centre",
        mono: true,
      },
      {
        id: "1496442226666-8d4d0e62e6e9",
        alt: "Billboards and pedestrians in Times Square",
      },
      {
        id: "1486406146926-c627a92ad1ab",
        alt: "Looking up between glass office towers",
      },
    ],
  },
];
export const source = (photo: Picture, width: number) =>
  "../images/" +
  photo.id +
  (width <= 400 ? "-400" : width <= 1200 ? "-960" : "-2000") +
  ".webp";
export function Photo({
  photo,
  width = 1200,
  fit = "cover",
}: {
  photo: Picture;
  width?: number;
  fit?: "cover" | "contain";
}) {
  return (
    <img
      className="pf-img"
      srcSet={
        width > 400 && width <= 1200
          ? source(photo, 400) + " 400w, " + source(photo, 960) + " 960w"
          : undefined
      }
      sizes="100vw"
      src={source(photo, width)}
      alt={photo.alt}
      style={{
        background:
          fit === "contain"
            ? 'center / contain no-repeat url("' + source(photo, 140) + '")'
            : undefined,
        objectPosition: fit === "contain" ? "center" : photo.focus,
        filter: photo.mono ? "grayscale(1)" : undefined,
        objectFit: fit,
      }}
    />
  );
}
export function Arrows({
  move,
  unit = "collection",
}: {
  move: (n: number) => void;
  unit?: string;
}) {
  return (
    <div className="slide-actions">
      <button
        className="round"
        aria-label={"Previous " + unit}
        onClick={() => move(-1)}
      >
        <ArrowLeft size={20} strokeWidth={1.5} />
      </button>
      <button
        className="round"
        aria-label={"Next " + unit}
        onClick={() => move(1)}
      >
        <ArrowRight size={20} strokeWidth={1.5} />
      </button>
    </div>
  );
}
export function Shell({
  go,
  active,
  children,
}: {
  go?: Go;
  active: Page;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const items = [
    ["home", "Selected work"],
    ["collections", "Collections"],
    ["about", "About"],
  ] as const;
  const select = (page: Page) => {
    setOpen(false);
    go?.(page);
  };
  return (
    <div
      className="photo-page"
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <header className="photonav">
        <button className="brand" onClick={() => select("home")}>
          <Mark size={38} color="currentColor" />
          <span>
            <strong>Quinntyne Brown</strong>
            <small>Photography</small>
          </span>
        </button>
        <nav className="photolinks" aria-label="Portfolio">
          {items.map(([key, label]) => (
            <button
              key={key}
              aria-current={
                key === active ||
                (active === "gallery" && key === "collections")
                  ? "page"
                  : undefined
              }
              onClick={() => select(key)}
            >
              {label}
            </button>
          ))}
        </nav>
        <button className="inline-action" onClick={() => select("inquiry")}>
          Inquire <ArrowUpRight size={17} />
        </button>
        <button
          className="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu size={24} />}
        </button>
        {open && (
          <nav className="menu-drawer mobile-only">
            {items.map(([key, label]) => (
              <button key={key} onClick={() => select(key)}>
                {label}
                <ArrowUpRight size={16} />
              </button>
            ))}
            <button onClick={() => select("inquiry")}>
              Inquire <ArrowUpRight size={16} />
            </button>
          </nav>
        )}
      </header>
      {children}
      <footer className="pf-foot">
        <span>© Quinntyne Brown</span>
        <span>Toronto, Canada</span>
      </footer>
    </div>
  );
}
