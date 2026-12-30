import { paged } from "./forms.js";
import { request } from "./records.js";
import { element, button, link, editor, panel } from "./forms.js";
import { notify } from "./feedback.js";
import { image } from "./photos.js";

const clientFields = [
  ["client", "Client or studio"],
  ["contact", "Contact"],
  ["email", "Email", "", "email"],
  ["assignment", "Assignment"],
  ["brief", "Brief", "", "textarea"],
];

export function studio(content, page) {
  let stage = "All work";
  panel(content, async (card, refresh) => {
    const rows = await request("studio");
    if (page === "studio") {
      const tabs = element("div", "", "actions");
      const list = element("div", "", "stack");
      const add = button("New enquiry", () =>
        editor("New enquiry", clientFields, async (data) => {
          await request("studio", "POST", data);
          stage = "All work";
          await refresh();
        }),
      );
      function show(value) {
        stage = value;
        list.replaceChildren();
        for (const tab of tabs.children)
          tab.setAttribute("aria-pressed", String(tab.textContent === stage));
        paged(
          list,
          rows.filter((row) => stage === "All work" || row.stage === stage),
          (row, list) => {
            const target =
              { Estimate: "estimates", Proofing: "delivery" }[row.stage] ||
              "shoot";
            const item = link(
              row.client + " · " + row.assignment + " · " + row.stage,
              "/" + target + "?id=" + row.id,
            );
            item.className = "card";
            list.append(item);
          },
        );
        if (!list.childElementCount)
          list.append(
            element("p", "No matches"),
            button("Clear filter", () => show("All work")),
          );
      }
      for (const value of [
        "All work",
        "Enquiry",
        "Estimate",
        "Booked",
        "Proofing",
      ])
        tabs.append(button(value, () => show(value)));
      card.replaceChildren(tabs, add, list);
      show(stage);
      return;
    }
    const id = new URLSearchParams(location.search).get("id");
    const row = id ? rows.find((r) => String(r.id) === id) : rows[0];
    const nav = element("div", "", "actions");
    nav.append(link("Open Studio", "/studio"));
    for (const r of rows)
      nav.append(link(r.client, "/" + page + "?id=" + r.id));
    card.replaceChildren(nav);
    if (!row) return;
    const actions = element("div", "", "actions");
    for (const path of ["clients", "shoot", "estimates"])
      if (page !== path)
        actions.append(
          link(
            path[0].toUpperCase() + path.slice(1),
            "/" + path + "?id=" + row.id,
          ),
        );
    card.append(
      element("h2", row.assignment),
      element("p", row.client + " · " + row.stage),
      actions,
    );
    async function apply(command, data, message) {
      await request("studio/" + row.id + "/" + command, "POST", {
        ...data,
        revision: row.revision,
      });
      await refresh();
      if (message) notify(message, "success");
    }
    function form(label, fields, command, message) {
      return button(label, () =>
        editor(label, fields, (data) => apply(command, data, message)),
      );
    }
    if (page === "rights" || page === "delivery") {
      const [{ readOnly }, photos] = await Promise.all([
        request("access"),
        request("photos"),
      ]);
      const collections = [...new Set(photos.map((p) => p.collection))];
      if (collections.length && !readOnly)
        card.append(
          form(
            "Choose a collection",
            [
              [
                "collection",
                "Collection",
                row.collection || collections[0],
                collections,
              ],
            ],
            "collection",
            "Collection linked · Verify rights again",
          ),
        );
      else card.append(link("Photography", "/photography"));
      if (!row.collection) return;
      card.append(element("h2", row.collection));
      if (page === "rights") {
        card.append(link("Private delivery", "/delivery?id=" + row.id));
        const scopes = [
          "Private proofs",
          "Public portfolio",
          "Marketing email",
        ];
        if (!readOnly)
          card.append(
            form(
              "Record permission",
              [
                ["scope", "Usage", "Private proofs", scopes],
                ["evidence", "Agreement reference and date"],
              ],
              "consent",
              "Permission recorded",
            ),
          );
        for (const scope of scopes) {
          const evidence = row.rights[scope];
          card.append(
            element("p", scope + " · " + (evidence?.evidence || "No evidence")),
          );
          if (evidence && !readOnly)
            card.append(
              button("Revoke permission", () => {
                editor(
                  "Block future use? Previously delivered copies remain with the client.",
                  [],
                  () =>
                    apply(
                      "revoke",
                      { scope, confirm: true },
                      "Permission revoked",
                    ),
                  "Confirm revocation",
                );
              }),
            );
        }
        for (const record of row.history || [])
          card.append(
            element(
              "p",
              record.at + " · " + record.scope + " · " + record.evidence,
            ),
          );
        return;
      }
      card.append(link("Verify rights", "/rights?id=" + row.id));
      const grid = element("div", "", "frames");
      for (const photo of photos.filter((p) => row.proofs.includes(p.id))) {
        const tile = element("article");
        const preview = button("Preview proof", () => {
          const dialog = editor("Proof preview", [], async () => {}, "Done");
          const frame = image(photo);
          frame.className = "proof";
          dialog.querySelector("h2").after(frame);
        });
        tile.append(image(photo), preview);
        if (!readOnly)
          tile.append(
            button("Remove proof", () =>
              apply("remove", { frame: photo.id }, "Proof removed").catch(() =>
                notify("Could not remove proof.", "danger"),
              ),
            ),
          );
        grid.append(tile);
      }
      card.append(grid);
      if (!row.rights["Private proofs"]) {
        card.append(
          "Private proofing blocked. Verify rights. Frames " +
            row.proofs.join(", "),
        );
        return;
      }
      card.append("Private proofing allowed");
      if (!readOnly && row.proofs.length)
        card.append(
          button("Review package", () =>
            editor(
              "Prepare " + row.proofs.length + " private proofs locally?",
              [],
              () => apply("prepare", {}, "Package prepared locally"),
              "Prepare locally",
            ),
          ),
        );
      if (row.ready) {
        card.append(
          element("h2", "Local package ready"),
          link("Download private proofs", "/api/package/" + row.id),
        );
        if (!readOnly)
          card.append(
            form(
              "Record handoff",
              [["reference", "Protected transfer or handoff reference"]],
              "handoff",
              "Client handoff recorded",
            ),
          );
      }
      for (const h of row.handoffs || [])
        card.append(element("p", h.at + " · " + h.reference));
    }
    if (page === "clients") {
      const filter = element("input", "", "input");
      filter.type = "search";
      filter.setAttribute("aria-label", "Find client");
      filter.placeholder = "Find client";
      const results = element("div", "", "actions");
      const details = element("div", "", "stack");
      card.replaceChildren(filter, results, details);
      function search() {
        const matches = rows.filter((r) =>
          (r.client + " " + r.contact + " " + r.email)
            .toLowerCase()
            .includes(filter.value.toLowerCase()),
        );
        results.replaceChildren();
        paged(results, matches, (r, node) =>
          node.append(link(r.client, "/clients?id=" + r.id)),
        );
        details.hidden = !matches.includes(row);
        if (!matches.length)
          results.append(
            element("span", "No matches"),
            button("Clear filter", () => {
              filter.value = "";
              search();
            }),
          );
      }
      filter.oninput = search;
      search();
      const queued = "Queued for review · Nothing sent";
      const body = element("div", "", "stack");
      function messages(outbox) {
        body.replaceChildren();
        if (!outbox)
          body.append(
            element("p", row.contact + " · " + row.email),
            element("p", row.notes || ""),
            form(
              "Edit contact",
              [
                ["contact", "Contact name", row.contact],
                ["client", "Client or studio", row.client],
                ["email", "Email", row.email, "email"],
                ["notes", "Notes", row.notes, "textarea"],
              ],
              "contact",
              "Contact updated",
            ),
            button("Draft email", () =>
              editor(
                "Draft email",
                [
                  ["to", "To", row.email, "email"],
                  ["subject", "Subject"],
                  ["message", "Message", "", "textarea"],
                ],
                (data, queue) =>
                  apply(
                    "draft",
                    { ...data, queue },
                    queue ? queued : "Draft saved locally",
                  ),
                "Save draft",
                "Queue for review",
              ),
            ),
          );
        row.messages.forEach((m, index) => {
          if (m.queued !== outbox) return;
          const item = element("article", "", "card");
          item.append(
            element("strong", m.subject),
            element("p", m.to),
            element("p", m.message),
          );
          if (outbox)
            item.append(
              (m.decision || "Pending review") + " · Nothing sent",
              link("View decisions", "/review"),
            );
          else
            item.append(
              button("Queue for review", () =>
                apply("queue", { index }, queued).catch(() =>
                  notify("Queue unavailable. Reload and try again.", "danger"),
                ),
              ),
            );
          body.append(item);
        });
        if (!body.childElementCount) body.append("No queued messages.");
      }
      actions.prepend(
        button("Contacts", () => messages(false)),
        button("Outbox", () => messages(true)),
      );
      details.append(element("h2", row.client), actions, body);
      messages(false);
    }
    if (page === "shoot") {
      const { readOnly } = await request("access");
      const locked = readOnly || row.stage === "Proofing";
      if (readOnly)
        card.append(
          element("p", "Read only · Only the owner can edit this shoot."),
        );
      const sheet = [
        ["assignment", "Assignment", row.assignment],
        ["date", "Date", row.date, "date"],
        ["time", "Time in Toronto", row.time, "time"],
        ["location", "Location", row.location],
        ["brief", "Brief", row.brief, "textarea"],
      ];
      card.append(
        element(
          "p",
          [row.date, row.time, row.location, row.brief]
            .filter(Boolean)
            .join(" · "),
        ),
      );
      if (!locked)
        card.append(
          form("Edit call sheet", sheet, "sheet", "Call sheet saved"),
        );
      card.append(
        element(
          "h2",
          "Preparation · " +
            row.tasks.filter((t) => t.done).length +
            "/" +
            row.tasks.length,
        ),
      );
      row.tasks.forEach((task, index) => {
        const label = element("label", task.title, "task");
        const box = element("input");
        box.type = "checkbox";
        box.checked = task.done;
        box.disabled = locked;
        box.onchange = async () => {
          box.disabled = true;
          try {
            await apply("check", { index, done: box.checked });
          } catch {
            box.checked = task.done;
            box.disabled = false;
            notify("Could not save. Reload and try again.", "danger");
          }
        };
        label.prepend(box);
        card.append(label);
      });
      if (locked) return;
      card.append(form("Add task", [["task", "Task"]], "prep", "Task added"));
      if (row.stage === "Estimate" && row.acceptance)
        card.append(
          form("Confirm booking", sheet, "book", "Booking confirmed"),
        );
      if (row.stage === "Booked")
        card.append(
          button("Complete shoot", () =>
            apply("complete", {}, "Shoot moved to proofing").catch(() =>
              notify("Could not save. Reload and try again.", "danger"),
            ),
          ),
        );
    }
    if (page === "estimates") {
      const cad = (n) =>
        (n / 100).toLocaleString("en-CA", {
          style: "currency",
          currency: "CAD",
        });
      const quote = row.versions.at(-1);
      if (!row.acceptance)
        card.append(
          form(
            quote ? "Revise estimate" : "New estimate",
            [
              [
                "fee",
                "Photography fee · CAD",
                quote ? (quote.fee / 100).toFixed(2) : "",
              ],
              [
                "editing",
                "Editing & licence · CAD",
                quote ? (quote.editing / 100).toFixed(2) : "",
              ],
              ["terms", "Terms", quote?.terms, "textarea"],
            ],
            "estimate",
            "Estimate saved",
          ),
        );
      if (!quote) return;
      const versions = element("details");
      versions.append(element("summary", "Versions"));
      row.versions.forEach((v, i) =>
        versions.append(
          element(
            "p",
            "Version " + (i + 1) + " · " + cad(v.total) + " · " + v.terms,
          ),
        ),
      );
      card.append(
        element(
          "p",
          "Photography " +
            cad(quote.fee) +
            " · Editing & licence " +
            cad(quote.editing),
        ),
        element("h2", "Total " + cad(quote.total)),
        element("p", quote.terms),
        versions,
      );
      if (!row.acceptance) {
        card.append(
          form(
            "Record acceptance",
            [["reference", "Signed copy or confirmation reference"]],
            "accept",
            "Acceptance recorded",
          ),
        );
        return;
      }
      const balance =
        quote.total - row.payments.reduce((sum, p) => sum + p.amount, 0);
      card.append(
        element("p", "Accepted · " + row.acceptance),
        element("h2", "Payment ledger"),
        element("p", "Outstanding · " + cad(balance)),
        element("p", "Recording a payment never charges a card."),
      );
      for (const p of row.payments)
        card.append(
          element(
            "p",
            p.recorded.slice(0, 10) + " · " + p.receipt + " · " + cad(p.amount),
          ),
        );
      if (balance)
        card.append(
          form(
            "Record payment",
            [
              ["amount", "Amount received in CAD"],
              ["receipt", "Receipt reference"],
            ],
            "payment",
            "Payment recorded",
          ),
        );
    }
  });
}
