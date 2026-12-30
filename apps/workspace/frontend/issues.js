import { paged } from "./forms.js";
import { element, button, link, panel, inspect } from "./forms.js";
import { request } from "./records.js";
import { github } from "./repositories.js";
import { notify } from "./feedback.js";

export function issues(content) {
  panel(content, async (card, reload) => {
    const repos = await request("repositories");
    const controls = element("div", "", "actions");
    const list = element("div", "", "stack");
    function select(name, values) {
      const field = element("select", "", "select");
      field.setAttribute("aria-label", name);
      for (const [value, label] of values) field.add(new Option(label, value));
      field.onchange = render;
      controls.append(field);
      return field;
    }
    const source = select(
      "Source",
      ["All sources", "GitHub", "docs/issues"].map((v) => [v, v]),
    );
    const repo = select("Repository", [
      ["", "All repositories"],
      ...repos.map((r) => [r.id, r.name]),
    ]);
    const status = select("Status", [
      ["open", "Open"],
      ["closed", "Closed"],
      ["any", "Any status"],
    ]);
    repo.value = new URLSearchParams(location.search).get("id") || "";
    const entries = [];
    const feeds = element("div", "", "stack");
    function render() {
      list.replaceChildren();
      paged(
        list,
        entries.filter(
          (row) =>
            (!repo.value || Number(repo.value) === row.id) &&
            (!source.selectedIndex || source.value === row.source) &&
            (status.value === "any" || status.value === row.state),
        ),
        (row, list) => {
          const line = element("div", "", "page-header");
          line.append(
            button(row.title, () => {
              const dialog = inspect(row.title, row.body);
              if (row.state === "open")
                dialog.append(
                  button("Add to my tasks", async (e) => {
                    const action = e.currentTarget;
                    action.disabled = true;
                    try {
                      const task = await request("tasks", "POST", {
                        title: row.title.slice(0, 300),
                      });
                      dialog.close();
                      notify("Added to my tasks", "success", {
                        label: "View task",
                        href: "/today#task-" + task.id,
                      });
                    } catch {
                      action.disabled = false;
                      action.textContent = "Try again";
                    }
                  }),
                );
            }),
            element("span", row.name + " · " + row.source),
          );
          list.append(line);
        },
      );
      if (!list.childElementCount)
        list.append(
          "No matches",
          button("Clear filters", () => {
            for (const field of controls.children) field.selectedIndex = 0;
            render();
          }),
        );
    }
    card.replaceChildren(
      controls,
      feeds,
      list,
      link("Repositories", "/repositories"),
    );
    for (const r of repos) {
      function feed(label, read, manual) {
        const container = element("div");
        feeds.append(container);
        const load = async () => {
          container.replaceChildren("Loading…");
          try {
            const items = await read();
            entries.push(
              ...items.map((item) => ({
                ...item,
                id: r.id,
                name: r.name,
                source: label,
              })),
            );
            container.remove();
            render();
          } catch {
            container.replaceChildren(
              r.name + " · " + label + " unavailable. ",
              button("Try again", load),
            );
          }
        };
        if (manual)
          container.append(button("Load GitHub issues for " + r.name, load));
        else load();
      }
      feed("docs/issues", () => request("issues/" + r.id), false);
      if (r.url) feed("GitHub", () => github(r.id, "issues"), true);
    }
    render();
  });
}
