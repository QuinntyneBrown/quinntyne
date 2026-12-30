import { button, editor, element, link, panel } from "./forms.js";
import { paged } from "./forms.js";
import { notify } from "./feedback.js";
import { request } from "./records.js";
export function work(content, page) {
  const kind = {
    automations: "schedules",
    review: "review",
    "work-queue": "jobs",
  }[page];
  panel(content, async (card, reload) => {
    const [rows, bots, { readOnly }] = await Promise.all([
      request(kind),
      request("bots"),
      request("access"),
    ]);
    const active = bots.filter((b) => !b.paused);
    card.replaceChildren(link("View action log", "/activity"));
    if (kind === "schedules") {
      card.append(
        link("Inspect jobs", "/work-queue"),
        element(
          "p",
          "Start instructions with “Search: ” for local search. Other requests need owner review.",
        ),
      );
      if (!active.length) card.append(link("Configure an active bot", "/bots"));
      else if (!readOnly)
        card.append(
          button("New schedule", () =>
            editor(
              "New schedule",
              [
                ["purpose", "Purpose and instructions"],
                ["name", "Bot", active[0].name, active.map((b) => b.name)],
                ["repeat", "Repeat", "Weekly", ["Weekly", "Daily", "Monthly"]],
                ["time", "Toronto time", "", "time"],
              ],
              async (data) => {
                await request(kind, "POST", {
                  ...data,
                  bot: active.find((b) => b.name === data.name).id,
                });
                await reload();
                notify("Schedule saved", "success");
              },
            ),
          ),
        );
    }
    if (kind === "jobs")
      card.append(
        link("Manage schedules", "/automations"),
        link("Approvals", "/review"),
      );
    if (!rows.length) card.append("No items yet.");
    paged(card, rows, (row, card) => {
      const line = element("article", "", "card stack");
      const bot = bots.find((b) => b.id === row.bot);
      const title = row.purpose || row.title;
      line.append(
        element("h2", title),
        element(
          "p",
          row.author ||
            bot?.name ||
            (row.href ? "Local workspace" : "Removed bot"),
        ),
      );
      card.append(line);
      async function run(action, message) {
        await request(kind + "/" + row.id + "/" + action, "POST", {
          confirm: action === "approve",
        });
        await reload();
        notify(message, "success");
      }
      const action = (label, key, message) =>
        button(label, () =>
          run(key, message).catch(() =>
            notify("Operation unavailable. Try again.", "danger"),
          ),
        );
      if (kind === "schedules") {
        line.append(
          row.repeat +
            " · " +
            row.time +
            " Toronto · " +
            (row.paused || bot?.paused ? "Paused" : "Active"),
        );
        if (!readOnly) {
          line.append(
            action(
              row.paused ? "Resume" : "Pause",
              "toggle",
              "Schedule updated",
            ),
          );
          if (!row.paused && !bot?.paused)
            line.append(action("Run once", "run", "Job queued"));
        }
      } else if (kind === "review") {
        if (row.body) line.append(element("p", row.body));
        line.append(element("p", row.status));
        if (row.status === "pending" && !readOnly)
          line.append(
            button("Approve once", () =>
              editor(
                "Approve this change? Nothing will be sent.",
                [],
                () => run("approve", "Approved · " + title),
                "Confirm approval",
              ),
            ),
            action("Decline", "decline", "Declined · " + title),
          );
      } else {
        line.append(
          element(
            "p",
            row.status === "review" ? "Awaiting review" : row.status,
          ),
          row.result || "",
        );
        if (!readOnly && ["queued", "running"].includes(row.status))
          line.append(
            action(
              "Cancel",
              "cancel",
              "Cancelled · No external effects confirmed",
            ),
          );
        if (row.href && !["running", "queued"].includes(row.status))
          line.append(link("Review and retry", row.href));
        else if (
          !readOnly &&
          ["cancelled", "failed", "completed"].includes(row.status)
        )
          line.append(action("Queue again", "run", "Job queued"));
      }
    });
    card.cleanup?.();
    if (
      card.isConnected &&
      kind === "jobs" &&
      rows.some((r) => ["queued", "running"].includes(r.status))
    ) {
      const timer = setInterval(async () => {
        try {
          const next = await request(kind);
          if (JSON.stringify(rows) !== JSON.stringify(next)) {
            clearInterval(timer);
            await reload();
          }
        } catch {
          clearInterval(timer);
          card.append("Telemetry unavailable.", button("Retry", reload));
        }
      }, 800);
      card.cleanup = () => clearInterval(timer);
    }
  });
}
