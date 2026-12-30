import React from "react";
import { ArrowUpRight } from "lucide-react";
import { Shell, projects, Photo, number, ScreenProps } from "./PhotoPortfolio";

export const args = { heading: "Collections", showCounts: true };
export const argTypes = {
  heading: { control: "text" },
  showCounts: { control: "boolean" },
};
export default function Collections(props: ScreenProps & Partial<typeof args>) {
  const { go, heading, showCounts } = { ...args, ...props };
  return (
    <Shell go={go} active="collections">
      <main id="main" tabIndex={-1}>
        <div className="collection-head">
          <h1 className="folio-title">{heading}</h1>
          {showCounts && (
            <div className="subtle">
              {number(projects.length)} Series ·{" "}
              {projects.reduce((n, item) => n + item.photos.length, 0)}{" "}
              photographs
            </div>
          )}
        </div>
        <div className="project-row">
          {projects.map((project, i) => (
            <button
              className="project-link"
              key={project.name}
              onClick={() => go?.("gallery", i, 0)}
            >
              <div className="img-holder">
                <Photo photo={project.photos[0]} width={960} />
              </div>
              <div className="caption-row">
                <div>
                  <span className="subtle">
                    {number(i + 1)} / {project.tag} · {project.photos.length}{" "}
                    photographs
                  </span>
                  <h2>{project.name}</h2>
                </div>
                <ArrowUpRight size={25} strokeWidth={1.4} />
              </div>
            </button>
          ))}
        </div>
      </main>
    </Shell>
  );
}
