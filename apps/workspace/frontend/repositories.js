import { paged } from "./forms.js";
import { element, button, link, editor, panel, inspect } from "./forms.js";
import { request } from "./records.js";
import { notify } from "./feedback.js";

const visibility = ["Local only", "Private", "Public"];
export async function github(id, resource) {
  const result = await fetch("/api/github/" + id + "/" + resource, {
    headers: { "X-Owner-Request": "load" },
  });
  if (!result.ok) throw Error("GitHub unavailable");
  return result.json();
}
export function repositories(content, project) {
  let mode = "All",
    alphabetical = false;
  panel(content, async (card, reload) => {
    const rows = await request("repositories");
    if (project) {
      const id = new URLSearchParams(location.search).get("id");
      const row = id ? rows.find((r) => String(r.id) === id) : rows[0];
      card.replaceChildren(link("All repositories", "/repositories"));
      if (!row) return;
      card.append(
        element("h2", row.name),
        element("p", row.path),
        button("Local folder", () =>
          editor(
            "Local folder",
            [["path", "Working directory", row.path]],
            async (data) => {
              await request("repositories/" + row.id, "PATCH", data);
              await reload();
              notify("Folder updated", "success");
            },
          ),
        ),
        link("Issues", "/issues?id=" + row.id),
      );
      const tabs = element("div", "", "actions");
      const feed = element("div");
      function show(resource) {
        const heading =
          resource === "pulls" ? "Pull requests" : "Recent commits";
        feed.replaceChildren(element("h2", heading));
        if (!row.url) {
          feed.append("Local only · No linked repository.");
          return;
        }
        const load = button("Load from GitHub", () => {
          load.remove();
          panel(feed, async (section) => {
            const items = await github(row.id, resource);
            section.replaceChildren();
            if (!items.length) section.append("No results.");
            for (const item of items) {
              const name = "#" + item.number + " " + item.title;
              section.append(button(name, () => inspect(name, item.body)));
            }
          });
        });
        feed.append(element("p", row.url), load);
      }
      tabs.append(
        button("Overview", () => show("commits")),
        button("Pull requests", () => show("pulls")),
      );
      card.append(tabs, feed);
      show("commits");
      return;
    }
    const controls = element("div", "", "actions");
    const list = element("div", "", "stack");
    function show(value) {
      mode = value;
      list.replaceChildren();
      for (const b of controls.children)
        b.setAttribute("aria-pressed", String(mode === b.textContent));
      const items = rows.filter(
        (r) =>
          mode === "All" ||
          mode === r.visibility ||
          (mode === "Starred" && r.starred),
      );
      if (alphabetical) items.sort((a, b) => a.name.localeCompare(b.name));
      paged(list, items, (r, list) => {
        const item = element("div", "", "page-header");
        item.append(
          link(r.name, "/project?id=" + r.id),
          element("span", r.visibility),
          button(r.starred ? "Unstar" : "Star", async () => {
            try {
              await request("repositories/" + r.id, "PATCH", {
                starred: !r.starred,
              });
              await reload();
            } catch {
              notify("Could not save. Try again.", "danger");
            }
          }),
        );
        list.append(item);
      });
      if (!items.length)
        list.append(
          "No matches",
          button("Clear filter", () => show("All")),
        );
    }
    for (const value of ["Starred", "All", ...visibility])
      controls.append(button(value, () => show(value)));
    const sort = element("label", "Alphabetical", "task");
    const box = element("input");
    box.type = "checkbox";
    box.checked = alphabetical;
    box.onchange = () => {
      alphabetical = box.checked;
      show(mode);
    };
    sort.prepend(box);
    const add = button("Add repository", () => {
      const dialog = editor(
        "Add repository",
        [
          ["name", "Repository name"],
          ["path", "Local folder"],
          ["visibility", "Repository visibility", "Local only", visibility],
          ["url", "GitHub URL", "", "url"],
        ],
        async (data) => {
          await request("repositories", "POST", data);
          mode = "All";
          await reload();
          notify("Repository added", "success");
        },
      );
      const select = dialog.querySelector("select");
      const url = dialog.querySelector("input[type=url]");
      select.onchange = () => {
        url.disabled = url.parentElement.hidden = select.value === "Local only";
      };
      select.onchange();
    });
    card.replaceChildren(
      controls,
      sort,
      add,
      link("Manage trusted folders", "/settings"),
      list,
      link("All issues", "/issues"),
    );
    show(mode);
  });
}
