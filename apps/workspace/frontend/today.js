import { panel, element, link } from "./forms.js";
import { request, taskList } from "./records.js";
import { calendar } from "./calendar.js";
import { image } from "./photos.js";

export function dashboard(content, readOnly) {
  content.className = "dashboard";
  const planning = element("div", "", "stack");
  const side = element("div", "", "stack");
  content.append(planning, side);
  taskList(planning, readOnly);
  calendar(planning, false, readOnly);
  const zone = { timeZone: "America/Toronto" };
  const now = new Date();
  const hour = Number(
    now.toLocaleTimeString("en-GB", { ...zone, hour: "2-digit" }),
  );
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const day = element(
    "p",
    now.toLocaleDateString("en-CA", { ...zone, dateStyle: "full" }),
    "date",
  );
  const heading = document.querySelector("h1");
  heading.before(day);
  content.cleanup = () => day.remove();
  request("preferences")
    .then((settings) => {
      if (content.isConnected)
        heading.textContent = greeting + ", " + settings.name + ".";
    })
    .catch(() => {});
  panel(side, async (card) => {
    const photos = await request("photos");
    const photo = photos.at(-1);
    card.replaceChildren(element("h2", "Collection of the day"));
    if (!photo) {
      card.append(link("Add photographs", "/photography"));
      return;
    }
    const open = link(
      photo.collection,
      "/collection?collection=" + encodeURIComponent(photo.collection),
    );
    open.prepend(image(photo));
    card.append(open);
  });
  panel(side, async (card) => {
    const items = (await request("review")).filter(
      (item) => item.status === "pending",
    );
    card.replaceChildren(
      element("h2", "Pending approvals"),
      link("Review decisions · " + items.length, "/review"),
    );
    for (const item of items.slice(0, 3)) card.append(element("p", item.title));
  });
  panel(side, async (card) => {
    const { services } = await request("health");
    card.replaceChildren(
      element("h2", "Service health"),
      link("Local database · " + services["Local database"], "/health"),
    );
  });
}
