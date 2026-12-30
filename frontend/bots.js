import { element, link, button, editor, panel } from "./forms.js";
import { paged } from "./forms.js";
import { notify } from "./feedback.js";
import { request } from "./records.js";

export function bots(content, page) {
  const params = new URLSearchParams(location.search);
  let tab = "Purpose";
  const refs = [];
  for (const kind of ["documents", "videos", "photos"]) {
    for (const id of (params.get(kind) || "")
      .split(",")
      .map(Number)
      .filter(Boolean))
      refs.push({ kind, id });
  }
  panel(content, async (card, reload) => {
    const [rows, { readOnly }] = await Promise.all([
      request("bots"),
      request("access"),
    ]);
    card.replaceChildren();
    if (readOnly) card.append("Read only · Only the owner can make changes.");
    if (page === "new-bot") {
      const name = element("input", "", "input");
      name.setAttribute("aria-label", "Bot name");
      name.placeholder = "Bot name";
      name.maxLength = 100;
      const purpose = element("textarea", "", "textarea");
      purpose.setAttribute("aria-label", "Purpose");
      purpose.placeholder = "Purpose";
      const error = element("div");
      error.setAttribute("role", "alert");
      const create = button("Create bot", async () => {
        const key = name.value.trim();
        if (!key || !purpose.value.trim()) {
          error.textContent = "Enter a bot name and purpose.";
          return;
        }
        if (rows.some((b) => b.name.toLowerCase() === key.toLowerCase())) {
          error.textContent = "Choose a unique name.";
          return;
        }
        try {
          await request("bots", "POST", { name: key, purpose: purpose.value });
          location.href = "/bots";
        } catch {
          error.textContent =
            "Could not create bot. Check the name and try again.";
        }
      });
      create.disabled = name.disabled = purpose.disabled = readOnly;
      card.append(
        name,
        purpose,
        "Local reference search only. No private records, other bots’ memories or external actions.",
        error,
        create,
      );
      return;
    }
    if (page === "bots" || !rows.length) {
      card.append(link("Create bot", "/new-bot"));
      if (!rows.length) card.append(element("p", "No configured bots."));
      paged(card, rows, (row, card) => {
        const line = element("article", "", "card stack");
        line.append(
          link(row.name, "/bot-profile?id=" + row.id),
          element("p", row.Purpose),
          row.paused ? "Paused" : "Active",
          link("Message", "/chat?id=" + row.id),
        );
        card.append(line);
      });
      return;
    }
    const bot =
      rows.find(
        (b) =>
          String(b.id) === params.get("id") || b.name === params.get("bot"),
      ) || rows[0];
    const path = "bots/" + bot.id + "/";
    const actions = element("div", "", "actions");
    actions.append(
      link("Manage bots", "/bots"),
      page === "chat"
        ? link("Profile", "/bot-profile?id=" + bot.id)
        : link("Message", "/chat?id=" + bot.id),
    );
    card.append(
      element("h2", bot.name),
      element("span", bot.paused ? "Paused" : "Active"),
      actions,
    );
    if (page === "chat") {
      const messages = await request(path + "chat");
      const thread = params.get("thread") || "default";
      if (!readOnly)
        actions.append(
          button("New message", () =>
            editor(
              "Start a conversation",
              [["name", "Bot", bot.name, rows.map((b) => b.name)]],
              async (data) => {
                const target = rows.find((b) => b.name === data.name);
                location.href =
                  "/chat?id=" + target.id + "&thread=" + crypto.randomUUID();
              },
              "Start conversation",
            ),
          ),
        );
      const threads = new Map();
      for (const m of messages) {
        const key = m.thread || "default";
        if (!threads.has(key)) threads.set(key, m.text.slice(0, 50));
      }
      for (const [key, text] of threads)
        if (key !== thread)
          actions.append(link(text, "/chat?id=" + bot.id + "&thread=" + key));
      for (const m of messages.filter(
        (m) => (m.thread || "default") === thread,
      )) {
        const article = element("article");
        article.append(element("strong", m.author), element("p", m.text));
        if (m.refs?.length) article.append(m.refs.join(", "));
        card.append(article);
      }
      const attached = element("p");
      const sources = [];
      for (const kind of ["documents", "videos", "photos"]) {
        for (const item of await request(kind))
          sources.push({ kind, id: item.id, label: item.title || item.name });
      }
      function summary() {
        attached.textContent = sources
          .filter((s) => refs.some((r) => r.id === s.id && r.kind === s.kind))
          .map((s) => s.label)
          .join(", ");
      }
      summary();
      const attach = button("Attachments", () => {
        const boxes = [];
        const dialog = editor(
          "Attachments",
          [],
          async () => {
            refs.splice(
              0,
              refs.length,
              ...boxes.filter((b) => b.input.checked).map((b) => b.ref),
            );
            summary();
          },
          "Attach",
        );
        for (const ref of sources) {
          const label = element("label", ref.kind + " · " + ref.label, "task");
          const input = element("input");
          input.type = "checkbox";
          input.checked = refs.some(
            (r) => r.kind === ref.kind && r.id === ref.id,
          );
          boxes.push({ input, ref });
          label.prepend(input);
          dialog.querySelector("h2").after(label);
        }
      });
      const message = element("textarea", "", "textarea");
      message.setAttribute("aria-label", "Message");
      message.placeholder = "Ask about an attached reference";
      const error = element("p");
      error.setAttribute("role", "alert");
      const send = button("Send", async () => {
        if (!message.value.trim()) {
          error.textContent = "Enter a value for message.";
          return;
        }
        send.disabled = true;
        try {
          await request(path + "chat", "POST", {
            message: message.value,
            refs,
            thread,
          });
          refs.length = 0;
          await reload();
        } catch {
          error.textContent = "Could not send. Try again.";
          send.disabled = false;
        }
      });
      attach.disabled =
        send.disabled =
        message.disabled =
          readOnly || bot.paused;
      card.append(
        "Local keyword search · Uses document text, video transcripts and photo descriptions.",
        attach,
        attached,
        message,
        error,
        send,
      );
      return;
    }
    const tabs = element("div", "", "actions");
    const details = element("div", "", "stack");
    function show(key) {
      tab = key;
      details.replaceChildren(element("p", bot[key] || "No entries"));
      if (!readOnly)
        details.append(
          button("Edit " + key.toLowerCase(), () =>
            editor(
              "Edit " + key.toLowerCase(),
              [["value", key, bot[key], "textarea"]],
              async (data) => {
                await request(path + "profile", "POST", { key, ...data });
                await reload();
                notify(key + " updated", "success");
              },
            ),
          ),
        );
    }
    for (const key of [
      "Purpose",
      "Goals",
      "Limits",
      "Memories",
      "Watchlist",
      "Capabilities",
    ])
      tabs.append(button(key, () => show(key)));
    show(tab);
    card.append(tabs, details);
    if (readOnly) return;
    const pause = button(bot.paused ? "Resume" : "Pause", async () => {
      try {
        await request(path + "pause", "POST", { paused: !bot.paused });
        await reload();
        notify(bot.paused ? "Bot resumed" : "Bot paused", "success");
      } catch {
        notify("Could not update bot.", "danger");
      }
    });
    const remove = button("Delete bot", () => {
      const dialog = editor(
        "Delete bot",
        [["name", "Type " + bot.name + " to confirm"]],
        async () => {
          setTimeout(
            () =>
              editor(
                "Cancel scheduled work and remove permissions?",
                [],
                async () => {
                  await request(path + "delete", "POST", {
                    name: bot.name,
                    confirm: true,
                  });
                  location.href = "/bots";
                },
                "Confirm deletion",
              ),
            0,
          );
        },
        "Continue",
      );
      dialog.querySelector("form").addEventListener(
        "submit",
        (e) => {
          if (dialog.querySelector("input").value !== bot.name) {
            e.preventDefault();
            e.stopImmediatePropagation();
            dialog.querySelector("[role=alert]").textContent =
              "The name must match exactly.";
          }
        },
        true,
      );
    });
    card.append(pause, remove);
  });
}
