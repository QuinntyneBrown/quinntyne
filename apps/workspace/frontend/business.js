import { paged, element, button, link, editor, panel } from "./forms.js";
import { request } from "./records.js";

export function business(content) {
  panel(content, async (card, reload) => {
    const rows = await request("engagements");
    const add = button("New engagement", () =>
      editor("New engagement", [["name", "Name"]], async (data) => {
        await request("engagements", "POST", data);
        await reload();
      }),
    );
    card.replaceChildren(element("h2", "Consulting"), add);
    paged(card, rows, (row, node) => node.append(element("p", row.name)));
    if (!rows.length) card.append("No engagements yet.");
  });
  panel(content, async (card) => {
    const rows = await request("studio");
    const quotes = rows.filter((r) => r.versions.length).length;
    card.replaceChildren(
      element("h2", "Photography"),
      element(
        "p",
        rows.length + (rows.length === 1 ? " assignment" : " assignments"),
      ),
      element(
        "p",
        rows.filter((r) => r.stage === "Booked").length +
          " booked · " +
          quotes +
          " with estimates",
      ),
      link("Open Studio", "/studio"),
      link("Review estimates", "/estimates"),
    );
  });
  content.append(link("Weekly planning", "/meeting-room"));
}
