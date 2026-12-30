import { request } from "./records.js";
import { notify } from "./feedback.js";
import { paged, element, button, link, editor, panel } from "./forms.js";

export function family(content, profile) {
  panel(content, async (card, refresh) => {
    const members = await request("members");
    const id = new URLSearchParams(location.search).get("id");
    const selected = id ? members.find((m) => String(m.id) === id) : members[0];
    const links = element("div", "", "actions");
    paged(links, members, (member, links) => {
      const a = link(member.name, "/member?id=" + member.id);
      if (profile && selected === member)
        a.setAttribute("aria-current", "page");
      links.append(a);
    });
    if (profile) {
      card.replaceChildren(link("All members", "/family"), links);
      if (card.isConnected)
        document.querySelector("h1").textContent =
          selected?.name || "Choose a family member";
      if (!selected) return;
      await panel(card, async (section, reload) => {
        const path = "members/" + selected.id + "/routines";
        const routines = await request(path);
        section.replaceChildren(element("h2", "Daily routines"));
        for (const routine of routines) {
          const label = element("label", routine.title, "task");
          const check = element("input");
          check.type = "checkbox";
          check.checked = !!routine.done;
          check.onchange = async () => {
            check.disabled = true;
            try {
              await request(path + "/" + routine.id, "PATCH", {
                done: check.checked,
              });
            } catch {
              check.checked = !check.checked;
              notify("Could not save routine. Try again.", "danger");
            } finally {
              check.disabled = false;
            }
          };
          label.prepend(check);
          section.append(label);
        }
        section.append(
          button("New routine", () =>
            editor("New routine", [["title", "Routine"]], async (data) => {
              await request(path, "POST", data);
              await reload();
              notify("Routine added", "success");
            }),
          ),
        );
      });
    } else {
      const add = button("New family member", () =>
        editor("New family member", [["name", "Name"]], async (data) => {
          await request("members", "POST", data);
          await refresh();
        }),
      );
      card.replaceChildren(
        element(
          "h2",
          members.length + (members.length === 1 ? " member" : " members"),
        ),
        links,
        add,
      );
    }
    await panel(card, async (section) => {
      const now = new Date();
      const zone = { timeZone: "America/Toronto" };
      const today = now.toLocaleDateString("en-CA", zone);
      const time = now.toLocaleTimeString("en-GB", {
        ...zone,
        hour: "2-digit",
        minute: "2-digit",
      });
      const events = (await request("events")).filter(
        (e) =>
          e.member &&
          (!profile || e.member === selected.id) &&
          (e.day > today || (e.day === today && e.time >= time)),
      );
      section.replaceChildren(element("h2", "Shared events"));
      for (const e of events)
        section.append(
          link(
            e.day + " · " + e.time + " " + e.title,
            "/calendar?day=" + e.day + "#event-" + e.id,
          ),
        );
      if (!events.length) section.append("No shared events.");
      section.append(link("Open calendar", "/calendar"));
    });
  });
}
