import { paged } from "./forms.js";
import { button, element, editor, link, panel } from "./forms.js";
import { request } from "./records.js";
import { notify } from "./feedback.js";

export function image(row, kind = "preview") {
  const img = element("img");
  img.src = "/api/photo/" + row.id + "/" + kind;
  if (kind === "thumb") img.loading = "lazy";
  img.alt = row.description;
  return img;
}
function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve({ name: file.name, bytes: reader.result.split(",")[1] });
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
function importDialog(reload) {
  const dialog = editor(
    "Add photos",
    [["collection", "Collection"]],
    async (data) => {
      if (
        !input.files.length ||
        [...input.files].some(
          (f) => !["image/jpeg", "image/png", "image/webp"].includes(f.type),
        )
      ) {
        throw Error("Invalid images");
      }
      await request("photos", "POST", {
        ...data,
        files: await Promise.all([...input.files].map(readFile)),
      });
      await reload();
      notify(
        "Added " + input.files.length + " photographs to " + data.collection,
        "success",
      );
    },
    "Import",
  );
  const input = element("input");
  input.type = "file";
  input.accept = "image/jpeg,image/png,image/webp";
  input.multiple = input.required = true;
  const label = element("label", "Choose JPEG, PNG or WebP files", "field");
  label.append(input);
  dialog
    .querySelector("[role=alert]")
    .before(label, element("small", "Up to 24 files, 35 MB total per import."));
}
export function photography(content, page) {
  const params = new URLSearchParams(location.search);
  const selection = new Set();
  let filter = "All";
  panel(content, async (card, reload) => {
    const rows = await request("photos");
    const frame =
      rows.find((r) => r.id === Number(params.get("id"))) || rows[0];
    const collection = params.get("collection") || frame?.collection;
    const home = page === "photography";
    const group = home ? rows : rows.filter((r) => r.collection === collection);
    if (!home && !group.length) {
      card.replaceChildren(link("Open photography", "/photography"));
      return;
    }
    if (page === "photograph") return viewer(card, group, frame);
    const actions = element("div", "", "actions");
    const grid = element("div", "", "frames");
    const count = element("p");
    const ask = link("Ask Shutter", "/chat?bot=Shutter");
    const prepare = button("Prepare gallery", () => {
      const ids = selection.size
        ? [...selection]
        : group.filter((r) => r.picked).map((r) => r.id);
      if (!ids.length) {
        notify("Select photographs first.", "warning");
        return;
      }
      editor(
        "Prepare a gallery draft · " + ids.length + " frames",
        [],
        async () => {
          await request("gallery", "POST", { collection, ids });
          notify("Gallery draft saved", "success");
        },
        "Save draft",
      );
    });
    function render() {
      const filtered = group.filter(
        (r) =>
          filter === "All" ||
          (filter === "Picks" && r.picked) ||
          (filter === "All picked" && r.picked) ||
          filter === "Set " + r.batch,
      );
      count.textContent = filtered.length + " photographs";
      grid.replaceChildren();
      for (const b of actions.children)
        b.setAttribute("aria-pressed", String(filter === b.textContent));
      if (!filtered.length)
        grid.append(
          "No matches",
          button("Clear filter", () => {
            filter = "All";
            render();
          }),
        );
      const seen = new Set();
      paged(
        grid,
        home
          ? filtered.filter(
              (r) => !seen.has(r.collection) && seen.add(r.collection),
            )
          : filtered,
        (row, grid) => {
          const target = home
            ? "/collection?collection=" + encodeURIComponent(row.collection)
            : "/photograph?id=" + row.id;
          const tile = element("article", "", "stack");
          const open = link(home ? row.collection : row.name, target);
          open.prepend(image(row, "thumb"));
          const label = element("label", "Select " + row.name, "task");
          const checkbox = element("input");
          checkbox.type = "checkbox";
          checkbox.checked = selection.has(row.id);
          checkbox.onchange = () => {
            if (checkbox.checked) selection.add(row.id);
            else selection.delete(row.id);
            ask.href = "/chat?bot=Shutter&photos=" + [...selection].join(",");
          };
          label.prepend(checkbox);
          tile.append(open, label);
          grid.append(tile);
        },
      );
    }
    const filters = home
      ? ["All", "Picks"]
      : [
          "All",
          "Picks",
          ...new Set(group.map((r) => "Set " + r.batch)),
          "All picked",
        ];
    for (const name of filters)
      actions.append(
        button(name, () => {
          filter = name;
          render();
        }),
      );
    card.replaceChildren(
      home
        ? button("Add photos", () => importDialog(reload))
        : element("h2", collection),
      actions,
      count,
      grid,
      ask,
    );
    if (!home)
      card.append(
        prepare,
        link("Private delivery", "/delivery"),
        link("Usage rights", "/rights"),
      );
    render();
  });
}

function viewer(card, rows, first) {
  let index = Math.max(0, rows.indexOf(first));
  function show() {
    const row = rows[index];
    if (card.isConnected)
      history.replaceState(null, "", "/photograph?id=" + row.id);
    const update = (data) => request("photos/" + row.id, "PATCH", data);
    const pick = button(row.picked ? "Picked" : "Pick", async () => {
      pick.disabled = true;
      try {
        await update({ picked: !row.picked });
        row.picked = !row.picked;
        pick.textContent = row.picked ? "Picked" : "Pick";
      } catch {
        notify("Could not update pick.", "danger");
      } finally {
        pick.disabled = false;
      }
    });
    const group = element("div", "", "actions");
    const view = element("div", "", "frames");
    function mode(value) {
      view.replaceChildren();
      if (value !== "Edited copy") view.append(image(row));
      if (value !== "Original")
        view.append(image(row, row.saved ? "edited" : "preview"));
      if (value !== "Original" && !row.saved)
        view.lastChild.className = "monochrome";
    }
    const zoom = button("Zoom", () => {
      zoom.textContent = view.classList.toggle("zoomed") ? "Fit" : "Zoom";
    });
    for (const name of ["Original", "Compare", "Edited copy"])
      group.append(button(name, () => mode(name)));
    group.append(zoom, pick);
    mode("Original");
    const move = (n) => {
      index = (index + n + rows.length) % rows.length;
      show();
    };
    const description = element("p", row.description);
    card.replaceChildren(
      link(
        "Back to collection",
        "/collection?collection=" + encodeURIComponent(row.collection),
      ),
      element("h2", "Frame " + (index + 1) + " of " + rows.length),
      group,
      view,
      description,
      element("p", "The original stays untouched."),
      button("Keep copy", async () => {
        try {
          await update({ edit: true });
          row.saved = true;
          mode("Edited copy");
          notify("Saved an edited copy for review", "success");
        } catch {
          notify("Could not save a copy.", "danger");
        }
      }),
      button("Edit description", () =>
        editor(
          "Edit description",
          [["description", "Image description", row.description, "textarea"]],
          async (data) => {
            await update(data);
            row.description = description.textContent = data.description;
            notify("Description saved", "success");
          },
        ),
      ),
      button("Previous", () => move(-1)),
      button("Next", () => move(1)),
      link(
        "Ask Shutter about this photo",
        "/chat?bot=Shutter&photos=" + row.id,
      ),
    );
    if (!card.isConnected) return;
    document.onkeydown = (e) => {
      if (
        document.querySelector("dialog[open]") ||
        e.target.closest("input,textarea,select") ||
        e.ctrlKey ||
        e.metaKey
      )
        return;
      if (e.key === "ArrowLeft") move(-1);
      if (e.key === "ArrowRight") move(1);
      if (e.key.toLowerCase() === "p") pick.click();
    };
  }
  show();
}
