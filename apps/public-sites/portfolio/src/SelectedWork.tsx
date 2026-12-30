import React, { useState, useEffect } from "react";
import { ArrowUpRight } from "lucide-react";
import {
  Shell,
  Photo,
  source,
  projects,
  number,
  Arrows,
  ScreenProps,
} from "./PhotoPortfolio";

export const args = { collection: 0, linkText: "View collection" };
export const argTypes = {
  collection: { control: { type: "range", min: 0, max: 2, step: 1 } },
  linkText: { control: "text" },
};

export default function SelectedWork(
  props: ScreenProps & Partial<typeof args>,
) {
  const { go, collection, series, linkText } = { ...args, ...props };
  const [index, setIndex] = useState(series ?? collection);
  useEffect(() => setIndex(series ?? collection), [series, collection]);
  const current = projects[index];
  const move = (n: number) =>
    setIndex((x) => (x + projects.length + n) % projects.length);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") move(1);
      if (e.key === "ArrowLeft") move(-1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return (
    <Shell active="home" go={go}>
      <main id="main" tabIndex={-1}>
        <div className="hero-photos" key={current.name}>
          {current.photos.slice(0, 2).map((photo, i) => (
            <button
              key={photo.id}
              aria-label={
                "Open " + current.tag.toLowerCase() + " photograph " + (i + 1)
              }
              onClick={() => go?.("lightbox", index, i)}
            >
              <picture>
                <source media="(min-width: 1200px)" srcSet={source(photo, 2000)} />
                <Photo photo={photo} />
              </picture>
            </button>
          ))}
        </div>
        <div className="hero-bottom">
          <div className="folio-label" aria-live="polite">
            <div className="photo-count">
              {number(index + 1)}
              <span />
              {number(projects.length)}
            </div>
            <h1>
              {current.name.split(" ").slice(0, -1).join(" ")}{" "}
              <em>{current.name.split(" ").pop()}</em>
            </h1>
          </div>
          <button
            className="inline-action"
            onClick={() => go?.("gallery", index, 0)}
          >
            {linkText}
            <ArrowUpRight size={17} />
          </button>
          <Arrows move={move} />
        </div>
      </main>
    </Shell>
  );
}
