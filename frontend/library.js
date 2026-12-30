import { paged, element, button, link, editor, panel } from "./forms.js";
import { request } from "./records.js";
import { notify } from "./feedback.js";

export function reference(content) {
  const params = new URLSearchParams(location.search);
  const kind = params.has("videos") ? "videos" : "documents";
  const id = params.get(kind);
  if (!id) return;
  panel(content, async (card) => {
    const row = (await request(kind)).find((r) => String(r.id) === id);
    card.replaceChildren(
      row
        ? link(
            (kind === "videos" ? "Video" : "Document") + " · " + row.title,
            "/" + kind + "?id=" + id,
          )
        : "Reference unavailable",
    );
  });
}
export function library(content, kind) {
  const label = kind === "videos" ? "video" : "document";
  let selected = new URLSearchParams(location.search).get("id");
  panel(content, async (card, reload) => {
    const [rows, { readOnly }] = await Promise.all([
      request(kind),
      request("access"),
    ]);
    const add = button("Add " + label, () =>
      editor("Add " + label, [["title", "Title"]], async (data) => {
        const result = await request(kind, "POST", data);
        selected = String(result.id);
        history.replaceState(null, "", "/" + kind + "?id=" + selected);
        await reload();
        notify("Added to library", "success");
      }),
    );
    add.disabled = readOnly;
    const links = element("div", "", "actions");
    paged(links, rows, (item, node) =>
      node.append(link(item.title, "/" + kind + "?id=" + item.id)),
    );
    card.replaceChildren(add, links);
    const row = selected
      ? rows.find((item) => String(item.id) === selected)
      : rows[0];
    if (!row) {
      card.append("No reference selected.");
      return;
    }
    card.append(
      element("h2", row.title),
      link("Discuss in Chat", "/chat?" + kind + "=" + row.id),
    );
    if (kind === "videos") {
      if (!readOnly)
        card.append(
          button(row.text ? "Edit transcript" : "Add transcript", () =>
            editor(
              "Reference text",
              [["text", "Transcript", row.text, "textarea"]],
              async (data) => {
                await request(kind + "/" + row.id, "PATCH", {
                  ...data,
                  revision: row.revision,
                });
                await reload();
                notify("Transcript saved", "success");
              },
            ),
          ),
        );
      if (row.text) card.append(element("p", row.text));
      if (!readOnly)
        card.append(
          link("Manage trusted folders", "/settings"),
          button("Attach video", () =>
            editor(
              "Attach MP4 or WebM",
              [["path", "Video path", row.path]],
              async (data) => {
                await request(kind + "/" + row.id, "PATCH", {
                  ...data,
                  revision: row.revision,
                });
                await reload();
              },
            ),
          ),
        );
      if (!row.path) return;
      const video = element("video");
      video.controls = true;
      video.preload = "metadata";
      const position = element("p", "Loading video…");
      const next = button("Next chapter", () => {
        video.currentTime = ((chapter() + 1) * video.duration) / 3;
        update();
      });
      next.disabled = true;
      function chapter() {
        return Math.min(
          2,
          Math.floor((video.currentTime * 3) / video.duration + 0.00001),
        );
      }
      function update() {
        position.textContent = "Chapter " + (chapter() + 1) + " of 3";
        next.disabled = chapter() >= 2;
      }
      video.onloadedmetadata = video.ontimeupdate = update;
      video.onerror = () => {
        position.textContent = "Video unavailable. Check the path and format.";
        next.disabled = true;
      };
      video.src = "/api/play/" + row.id;
      card.append(video, position, next);
      return;
    }
    const text = element("textarea", "", "textarea");
    text.rows = 12;
    text.maxLength = 100000;
    text.setAttribute("aria-label", "Document text");
    text.value = row.text;
    text.readOnly = readOnly;
    const status = element("div");
    status.setAttribute("aria-live", "polite");
    const save = button("Save changes", async () => {
      if (!text.value.trim()) {
        status.textContent = "Enter a value for document text.";
        return;
      }
      save.disabled = true;
      status.textContent = "Saving…";
      try {
        const result = await request(kind + "/" + row.id, "PATCH", {
          text: text.value,
          revision: row.revision,
        });
        row.revision = result.revision;
        status.textContent = "Changes saved";
      } catch {
        status.textContent =
          "Could not save. Keep a copy of your edits and check for changes.";
      } finally {
        save.disabled = false;
      }
    });
    save.disabled = readOnly;
    card.append(text, status, save);
  });
}
