import { paged } from "./forms.js";
import { request } from "./records.js";
import { notify } from "./feedback.js";
import { element, button, editor, panel } from "./forms.js";

const areas = [
  "Health",
  "Nutrition",
  "Shopping",
  "Finance",
  "Outings",
  "Consulting",
  "People",
];
export function life(content) {
  const tabs = element("div", "", "actions");
  const body = element("div");
  content.append(tabs, body);
  function show(area) {
    for (const tab of tabs.children)
      tab.setAttribute("aria-pressed", String(tab.textContent === area));
    body.replaceChildren();
    const path = "life/" + area;
    panel(body, async (card, reload) => {
      const entries = await request(path);
      const add = "Add to " + area;
      function edit(row) {
        editor(
          row ? "Edit record" : add,
          [["entry", "Entry", row?.entry, "textarea"]],
          async (data) => {
            await request(
              row ? path + "/" + row.id : path,
              row ? "PATCH" : "POST",
              data,
            );
            notify("Entry saved", "success");
            await reload();
          },
        );
      }
      card.replaceChildren(
        element("h2", area),
        button(add, () => edit()),
      );
      if (!entries.length) card.append("No entries yet.");
      const filter = element("input", "", "input");
      filter.type = "search";
      filter.setAttribute("aria-label", "Filter entries");
      const results = element("div", "", "stack");
      card.append(filter, results);
      filter.oninput = () => {
        results.replaceChildren();
        const query = filter.value.toLowerCase();
        paged(
          results,
          entries.filter((r) => r.entry.toLowerCase().includes(query)),
          (row, card) => {
            const line = element("article", "", "page-header");
            line.append(
              element("p", row.entry),
              button("Edit", () => edit(row)),
            );
            card.append(line);
          },
        );
      };
      filter.oninput();
    });
  }
  for (const area of areas) tabs.append(button(area, () => show(area)));
  show(areas[0]);
}
