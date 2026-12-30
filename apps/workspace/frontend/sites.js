import { paged } from "./forms.js";
import { button, editor, element, link, panel } from "./forms.js";
import { templates, filename, render } from "./publish.js";
import { request } from "./records.js";
import { notify } from "./feedback.js";
import { image } from "./photos.js";

function check(label, container) {
  const field = element("label", label, "task");
  const box = element("input");
  box.type = "checkbox";
  field.prepend(box);
  container.append(field);
  return box;
}
export function websites(content, page) {
  const params = new URLSearchParams(location.search);
  panel(content, async (card, reload) => {
    const [rows, { readOnly }] = await Promise.all([
      request("sites"),
      request("access"),
    ]);
    const error = element("p");
    error.setAttribute("role", "alert");
    card.replaceChildren();
    if (page === "new-site") {
      const host = element("input", "", "input");
      host.setAttribute("aria-label", "Hostname");
      host.placeholder = "Hostname";
      const options = element("div", "", "actions");
      const preview = element("div", "", "card");
      let template;
      function select(value) {
        template = value;
        preview.replaceChildren(
          element("h2", value),
          element("p", templates[value].join(" · ")),
        );
        for (const b of options.children)
          b.setAttribute("aria-pressed", String(b.textContent === value));
      }
      for (const name in templates)
        options.append(button(name, () => select(name)));
      select("Portfolio");
      const create = button("Create site", async () => {
        try {
          await request("sites", "POST", { host: host.value.trim(), template });
          location.href = "/sites";
        } catch {
          error.textContent =
            "Enter a unique hostname without a protocol or path.";
        }
      });
      create.disabled = host.disabled = readOnly;
      card.append(options, preview, host, error, create);
      return;
    }
    if (page === "sites" || !rows.length) {
      card.append(link("New site", "/new-site"));
      if (!rows.length) card.append("No local websites yet.");
      paged(card, rows, (row, card) => {
        const item = element("section", "", "card stack");
        item.append(
          element("h2", row.host),
          link("Edit pages", "/page-editor?id=" + row.id),
          link("Build history", "/history?id=" + row.id),
        );
        card.append(item);
        panel(item, async (summary) => {
          const builds = await request("sites/" + row.id + "/history");
          summary.textContent = builds[0]?.version || "Draft";
        });
      });
      return;
    }
    const site = rows.find((r) => r.id === Number(params.get("id"))) || rows[0];
    const target = (path) => "/" + path + "?id=" + site.id;
    const command = (action, data) =>
      request("sites/" + site.id + "/" + action, "POST", {
        ...data,
        revision: site.revision,
      });
    const nav = element("div", "", "actions");
    for (const row of rows)
      nav.append(link(row.host, "/" + page + "?id=" + row.id));
    card.append(nav, link("All sites", "/sites"));
    if (page === "history") {
      const builds = await request("sites/" + site.id + "/history");
      card.append(link("New build", target("release")));
      paged(card, builds, (build, card) => {
        const line = element("div", "", "actions");
        line.append(
          element("strong", build.version),
          button("Export static folder", async () => {
            try {
              const response = await fetch("/api/export/" + build.id);
              if (!response.ok) {
                const reason = await response.json().catch(() => null);
                if (reason?.unverified)
                  return notify(
                    "Verify rights for frames " + reason.unverified.join(", "),
                    "danger",
                  );
                throw Error();
              }
              const url = URL.createObjectURL(await response.blob());
              const download = link("Download", url);
              download.download = site.host + "-" + build.version + ".zip";
              download.click();
              setTimeout(() => URL.revokeObjectURL(url), 60000);
              notify("Static folder prepared · Nothing uploaded", "success");
            } catch {
              notify("Export blocked. Check permissions.", "danger");
            }
          }),
        );
        if (!readOnly)
          line.append(
            button("Restore draft", () =>
              editor(
                "Restore this draft? Any public copy stays unchanged.",
                [],
                async () => {
                  await command("restore", { confirm: true, build: build.id });
                  await reload();
                  notify("Draft restored", "success");
                },
                "Confirm restore",
              ),
            ),
          );
        card.append(line);
      });
      return;
    }
    if (page === "release") {
      card.append(
        element("h2", site.host),
        link("Back to preview", target("preview")),
      );
      site.pages.forEach((p, i) =>
        card.append(element("span", filename(i) + " · " + p.title)),
      );
      card.append(
        element(
          "p",
          "Excluded by default: Chat, private notes, source files, GPS, customer information and the local API",
        ),
        element("h2", "Owner review"),
      );
      const review = check("I reviewed the public copy.", card);
      const permissions = check(
        "I verified usage rights for every image.",
        card,
      );
      const build = button("Approve & build locally", async () => {
        if (!review.checked || !permissions.checked) {
          error.textContent = "Complete this check before building.";
          return;
        }
        build.disabled = true;
        try {
          const result = await command("build", {
            review: true,
            permissions: true,
          });
          sessionStorage.buildMessage =
            "Built " + site.host + " " + result.version;
          location.href = target("history");
        } catch (e) {
          error.textContent =
            "Could not build. Verify public portfolio permissions." +
            (e.unverified ? " Frames " + e.unverified.join(", ") : "");
          build.disabled = false;
        }
      });
      build.disabled = readOnly;
      card.append(error, build);
      return;
    }
    const tabs = element("div", "", "actions");
    const body = element("div", "", "stack");
    card.append(tabs, body);
    const photos = page === "page-editor" ? await request("photos") : [];
    function show(index) {
      const selected = site.pages[index];
      for (const b of tabs.children)
        b.setAttribute("aria-pressed", String(b.textContent === selected.name));
      body.replaceChildren();
      const suffix = "&page=" + index;
      if (page === "preview") {
        const frame = element("iframe");
        frame.title = "Site preview";
        frame.setAttribute("sandbox", "");
        frame.srcdoc = render(site, index, true);
        const tools = element("div", "", "actions");
        tools.append(
          button("Desktop", () => (frame.width = "1200")),
          button("Mobile", () => (frame.width = "375")),
          link("Back to editor", target("page-editor") + suffix),
          link("Review release", target("release")),
        );
        frame.width = "1200";
        frame.height = "680";
        const viewport = element("div", "", "viewport");
        viewport.append(frame);
        body.append(tools, viewport);
        return;
      }
      const title = element("input", "", "input");
      title.setAttribute("aria-label", "Public title");
      title.value = selected.title;
      const copy = element("textarea", "", "textarea");
      copy.setAttribute("aria-label", "Page copy");
      copy.value = selected.copy;
      const grid = element("div", "", "frames");
      const boxes = photos.map((r) => {
        const item = element("article");
        item.append(image(r));
        const box = check(r.name, item);
        box.checked = selected.frames.includes(r.id);
        box.disabled = readOnly;
        grid.append(item);
        return box;
      });
      error.textContent = "";
      const save = button("Save draft", async () => {
        if (!title.value.trim()) {
          error.textContent = "Enter a value for public title.";
          return;
        }
        save.disabled = true;
        const data = {
          index,
          title: title.value.trim(),
          copy: copy.value,
          frames: photos.filter((_, i) => boxes[i].checked).map((p) => p.id),
        };
        try {
          const result = await command("edit", data);
          site.revision = result.revision;
          Object.assign(selected, data);
          error.textContent = "";
          notify("Draft saved on this device", "success");
        } catch {
          error.textContent =
            "Could not save. Check for changes and try again.";
        } finally {
          save.disabled = false;
        }
      });
      title.disabled = copy.disabled = save.disabled = readOnly;
      body.append(
        element("h2", selected.name),
        title,
        copy,
        "Verify public usage rights before building.",
        grid,
        error,
        save,
        link("Preview site", target("preview") + suffix),
      );
    }
    site.pages.forEach((p, i) => tabs.append(button(p.name, () => show(i))));
    show(
      site.pages[Number(params.get("page"))] ? Number(params.get("page")) : 0,
    );
  });
  if (page === "history" && sessionStorage.buildMessage) {
    notify(sessionStorage.buildMessage, "success");
    sessionStorage.removeItem("buildMessage");
  }
}
