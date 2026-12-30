import React from "react";
import { ArrowUpRight } from "lucide-react";
import { Shell, Photo, ScreenProps } from "./PhotoPortfolio";
export const args = {
  region: "Toronto, Canada",
  buttonText: "Inquire about a session",
};
export const argTypes = {
  region: { control: "text" },
  buttonText: { control: "text" },
};
export default function About(props: ScreenProps & Partial<typeof args>) {
  const { go, region, buttonText } = { ...args, ...props };
  return (
    <Shell go={go} active="about">
      <main id="main" tabIndex={-1} className="studio-layout">
        <div className="studio-photo">
          <Photo
            photo={{
              id: "1516035069371-29a1b244cc32",
              alt: "A close view of a camera and lens",
              mono: true,
            }}
          />
        </div>
        <article className="bio-copy">
          <div className="subtle">Photographer · {region}</div>
          <h1 className="folio-title">
            I’m <em>Quinntyne.</em>
          </h1>
          <p>
            I photograph people in Toronto and across the GTA. I’m drawn to the
            small things that make a portrait feel familiar, like the way
            someone holds their hands or looks over at a friend.
          </p>
          <p>
            For a portrait, we can start with a place you know well. For a
            wedding, tell me about the people you want close by. We’ll plan the
            pictures from there.
          </p>
          <button className="inline-action" onClick={() => go?.("inquiry")}>
            {buttonText}
            <ArrowUpRight size={18} />
          </button>
        </article>
      </main>
    </Shell>
  );
}
