import { paged } from "./forms.js";
import { element, button, panel } from "./forms.js";
import { request } from "./records.js";
export function activity(content) {
  panel(content, async (card) => {
    const rows = await request("activity");
    const filter = element("input", "", "input");
    filter.setAttribute("aria-label", "Filter activity");
    filter.placeholder = "Filter activity";
    const list = element("div", "", "stack");
    card.replaceChildren(filter, list);
    function render() {
      list.replaceChildren();
      paged(
        list,
        rows.filter((row) =>
          row.operation.toLowerCase().includes(filter.value.toLowerCase()),
        ),
        (row, list) => {
          const item = element("div", "", "page-header");
          item.append(
            button(row.operation, () => {
              const detail = element("dialog");
              detail.setAttribute("aria-label", "Event details");
              detail.append(
                element("h2", "Event details"),
                element("p", "#" + row.id + " · " + row.operation),
                element("p", row.at),
                element("p", "Digest · " + row.digest),
                button("Close", () => detail.close()),
              );
              detail.onclose = () => detail.remove();
              document.body.append(detail);
              detail.showModal();
            }),
            element("time", new Date(row.at).toLocaleString()),
          );
          list.append(item);
        },
      );
      if (!list.childElementCount)
        list.append(
          "No matches",
          button("Clear filter", () => {
            filter.value = "";
            render();
          }),
        );
    }
    filter.oninput = render;
    render();
  });
}
