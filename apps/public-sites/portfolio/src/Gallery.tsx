import React from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Shell, projects, Photo, number, ScreenProps } from "./PhotoPortfolio";

export const args = { collection: 0, showNote: true };
export const argTypes = {
  collection: { control: { type: "range", min: 0, max: 2, step: 1 } },
  showNote: { control: "boolean" },
};
export default function Gallery(props: ScreenProps & Partial<typeof args>) {
  const { go, series, collection, showNote } = { ...args, ...props };
  const index = series ?? collection,
    current = projects[index],
    next = (index + 1) % projects.length;
  return (
    <Shell go={go} active="gallery">
      <main id="main" tabIndex={-1}>
        <div className="story-top">
          <button className="backpath" onClick={() => go?.("collections")}>
            <ArrowLeft size={17} /> All collections
          </button>
          <div className="story-details">
            <div>
              <div className="subtle">
                {current.tag} · {number(current.photos.length)} photographs
              </div>
              <h1 className="folio-title">{current.name}</h1>
            </div>
            {showNote && <p>{current.note}</p>}
          </div>
        </div>
        <div className={"wall" + (index > 0 ? " wide" : "")}>
          {current.photos.map((photo, i) => (
            <button
              key={photo.id}
              onClick={() => go?.("lightbox", index, i)}
              aria-label={
                "Enlarge photograph " + number(i + 1) + ". " + photo.alt
              }
            >
              <Photo photo={photo} width={980} />
              <span>{number(i + 1)}</span>
            </button>
          ))}
        </div>
        <div className="series-footer">
          <span className="mini">Next collection</span>
          <button onClick={() => go?.("gallery", next, 0)}>
            <h2>{projects[next].name}</h2>
            <ArrowRight size={27} strokeWidth={1.3} />
          </button>
        </div>
      </main>
    </Shell>
  );
}
