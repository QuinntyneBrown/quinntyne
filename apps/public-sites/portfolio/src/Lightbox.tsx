import React, { useEffect, useState, useRef } from "react";
import { Grid2x2, X } from "lucide-react";
import { projects, Photo, number, Arrows, ScreenProps } from "./PhotoPortfolio";

export const args = { collection: 0, photo: 0, showStrip: true };
export const argTypes = {
  collection: { control: { type: "range", min: 0, max: 2, step: 1 } },
  photo: { control: { type: "range", min: 0, max: 5, step: 1 } },
  showStrip: { control: "boolean" },
};
export default function Lightbox(props: ScreenProps & Partial<typeof args>) {
  const { go, series, slide, collection, photo, showStrip } = {
    ...args,
    ...props,
  };
  const index = series ?? collection,
    current = projects[index];
  const [active, setActive] = useState(slide ?? photo),
    [zoom, setZoom] = useState(false);
  const count = current.photos.length,
    touch = useRef<number | null>(null);
  const close = () => go?.("gallery", index, active);
  const select = (i: number) => {
    setActive((i + count) % count);
    setZoom(false);
  };
  const move = (n: number) => select(active + n);
  useEffect(() => {
    setActive(slide ?? photo);
    setZoom(false);
  }, [slide, photo, collection]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") move(1);
      if (e.key === "ArrowLeft") move(-1);
      if (e.key === "Escape") {
        if (zoom) setZoom(false);
        else close();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <main id="main" tabIndex={-1} className="viewer" aria-label={current.name + " photo viewer"}>
      <div className="view-top">
        <button className="view-back" onClick={close}>
          <Grid2x2 size={18} />
          <h1>{current.name}</h1>
        </button>
        <button className="round" aria-label="Close viewer" onClick={close}>
          <X size={20} />
        </button>
      </div>
      <button
        className={"view-body" + (zoom ? " zoomed" : "")}
        onClick={() => setZoom(!zoom)}
        aria-label={
          (zoom ? "Zoom out. " : "Zoom in. ") + current.photos[active].alt
        }
        onTouchStart={(e) => {
          touch.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (!zoom && touch.current !== null) {
            const delta = e.changedTouches[0].clientX - touch.current;
            if (Math.abs(delta) > 48) move(delta < 0 ? 1 : -1);
          }
          touch.current = null;
        }}
      >
        <Photo
          photo={current.photos[active]}
          width={zoom ? 1850 : 980}
          fit="contain"
        />
      </button>
      <div className="view-bottom">
        <div className="photo-count" aria-live="polite">
          {number(active + 1)}
          <span />
          {number(count)}
        </div>
        <div className="view-strip">
          {showStrip &&
            current.photos.map((p, i) => (
              <button
                key={p.id}
                aria-current={active === i ? "true" : undefined}
                aria-label={"Photograph " + (i + 1)}
                onClick={() => select(i)}
              >
                <Photo photo={p} width={140} />
              </button>
            ))}
        </div>
        <Arrows move={move} unit="photograph" />
      </div>
    </main>
  );
}
