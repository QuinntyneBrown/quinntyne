import React, { useState } from "react";
import type { Page, Go } from "./PhotoPortfolio";
import SelectedWork from "./SelectedWork";
import Collections from "./Collections";
import Gallery from "./Gallery";
import Lightbox from "./Lightbox";
import About from "./About";
import Inquiry from "./Inquiry";
export const viewport = "web";
export const folders = [
  {
    id: "work",
    name: "Portfolio",
    screens: [
      "pSQ9a5c1yD5CZacvXx9bPr",
      "jDB4Hvi22F8RUSDra3Ypkf",
      "ntWDt4v9TbvaAuzB3gmyym",
      "gTSjtgz1bnfuQafoEqDVdt",
    ],
  },
  {
    id: "contact",
    name: "Studio",
    screens: ["rADG892UwcW13GL8iLnVFz", "xcq9paTZXXRP9R1G1AGQs2"],
  },
];
export const pages: Partial<Record<Page, string>> = {
  home: "pSQ9a5c1yD5CZacvXx9bPr",
  collections: "jDB4Hvi22F8RUSDra3Ypkf",
  gallery: "ntWDt4v9TbvaAuzB3gmyym",
  lightbox: "gTSjtgz1bnfuQafoEqDVdt",
  about: "rADG892UwcW13GL8iLnVFz",
  inquiry: "xcq9paTZXXRP9R1G1AGQs2",
};
export default function QuinntynePhotography({ start }: { start?: string }) {
  const [page, setPage] = useState(start ?? pages.home);
  const [series, setSeries] = useState<number | undefined>(undefined);
  const [slide, setSlide] = useState<number | undefined>(undefined);
  const go: Go = (target, g, i) => {
    setSeries((old) => g ?? old);
    setSlide(i ?? 0);
    setPage(pages[target] ?? pages.home);
    window.scrollTo(0, 0);
  };
  const props = { go, series, slide };

  if (page === pages.collections) return <Collections {...props} />;
  if (page === pages.gallery) return <Gallery {...props} />;
  if (page === pages.lightbox) return <Lightbox {...props} />;
  if (page === pages.about) return <About {...props} />;
  if (page === pages.inquiry) return <Inquiry {...props} />;
  return <SelectedWork {...props} />;
}
