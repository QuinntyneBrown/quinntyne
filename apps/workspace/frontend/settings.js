import { element, button, editor, panel, link } from "./forms.js";
import { notify } from "./feedback.js";
import { request } from "./records.js";

export function settings(content) {
  const body = element("div");
  function storage() {
    body.replaceChildren();
    panel(body, async (card, reload) => {
      const [{ readOnly }, roots] = await Promise.all([
        request("access"),
        request("roots"),
      ]);
      card.replaceChildren(element("h2", "Trusted folders"));
      if (!readOnly)
        card.append(
          button("Choose folder", () =>
            editor(
              "Add a trusted folder",
              [["path", "Local root"]],
              async (data) => {
                await request("roots", "POST", data);
                await reload();
                notify("Folder staged for validation", "success");
              },
            ),
          ),
        );
      for (const root of roots) {
        const row = element("div", "", "stack");
        row.append(
          element("strong", root.path),
          element("span", root.approved ? "Approved" : "Pending validation"),
        );
        if (!root.approved && !readOnly)
          row.append(
            button("Validate folder", async () => {
              try {
                await request("roots/" + root.id, "POST", {});
                await reload();
              } catch {
                notify(
                  "Folder unavailable. Check the path and try again.",
                  "danger",
                );
              }
            }),
          );
        card.append(row);
      }
    });
  }
  function show(name) {
    body.replaceChildren();
    if (name === "Storage") storage();
    panel(body, async (card, reload) => {
      const [{ readOnly }, config] = await Promise.all([
        request("access"),
        request("preferences"),
      ]);
      card.replaceChildren(element("h2", name));
      if (readOnly)
        card.append("Read only · Only the owner can edit settings.");
      if (["Channels", "Providers"].includes(name)) {
        const path = "credential/" + name;
        const { configured } = await request(path);
        card.append(
          configured ? "Credential stored · ••••••••" : "No stored credential",
        );
        if (!readOnly)
          card.append(
            button("Set credential", () =>
              editor(
                "Save in the operating system keyring",
                [["secret", "Credential", "", "password"]],
                async (data) => {
                  await request(path, "POST", data);
                  await reload();
                },
              ),
            ),
          );
        return;
      }
      if (name === "Workspace") {
        const field = element("label", "Display name", "field");
        const input = element("input", "", "input");
        input.value = config.name;
        input.maxLength = 100;
        input.oninput = () => (config.name = input.value);
        field.append(input);
        const theme = element("select", "", "select");
        theme.setAttribute("aria-label", "Theme");
        for (const value of ["Automatic", "Light", "Dark"])
          theme.add(new Option(value, value));
        theme.value = config.theme;
        theme.onchange = () => (config.theme = theme.value);
        input.disabled = theme.disabled = readOnly;
        card.append(field, theme);
      } else {
        const items =
          name === "Policy"
            ? {
                review: "Require approval before external actions",
                private: "Keep private records out of prompts",
              }
            : {
                scheduled: "Enable scheduled backups",
                watch: "Watch approved roots",
              };
        for (const [key, label] of Object.entries(items)) {
          const field = element("label", label, "task");
          const box = element("input");
          box.type = "checkbox";
          box.checked = config[key];
          box.disabled = readOnly;
          box.onchange = () => (config[key] = box.checked);
          field.prepend(box);
          card.append(field);
        }
        if (name === "Policy")
          card.append("Mandatory privacy and approval checks always apply.");
      }
      if (!readOnly)
        card.append(
          button("Save preferences", async () => {
            try {
              await request("preferences", "POST", config);
              if (config.theme === "Automatic")
                localStorage.removeItem("theme");
              else localStorage.theme = config.theme.toLowerCase();
              const dark = localStorage.theme
                ? localStorage.theme === "dark"
                : matchMedia("(prefers-color-scheme:dark)").matches;
              document.documentElement.dataset.theme = dark ? "dark" : "light";
              document.querySelector("#theme").textContent = dark
                ? "Light theme"
                : "Dark theme";
              notify("Preferences saved", "success");
            } catch {
              notify("Check preferences and try again.", "danger");
            }
          }),
        );
    });
    if (name === "Storage") recovery(body, true);
  }
  const tabs = element("div", "", "actions");
  for (const name of [
    "Workspace",
    "Policy",
    "Providers",
    "Channels",
    "Storage",
  ])
    tabs.append(button(name, () => show(name)));
  content.append(
    tabs,
    link("Service health", "/health"),
    link("Review decisions", "/review"),
    body,
  );
  show(location.hash === "#storage" ? "Storage" : "Workspace");
}

function recovery(content, edit) {
  panel(content, async (card, reload) => {
    const [files, { readOnly }] = await Promise.all([
      request("backups"),
      request("access"),
    ]);
    card.replaceChildren(
      element("h2", "Recovery"),
      "Test backups in a separate folder before replacing local data.",
    );
    if (!edit) {
      card.append(link("Backup settings", "/settings#storage"));
      return;
    }
    if (!readOnly)
      card.append(
        button("Create encrypted backup", async (e) => {
          const action = e.currentTarget;
          action.disabled = true;
          try {
            await request("backups", "POST", {});
            await reload();
            notify("Backup created", "success");
          } catch {
            notify("Could not create a backup. Check local storage.", "danger");
            action.disabled = false;
          }
        }),
      );
    for (const id of files) {
      const date = new Date(Number(id.slice(0, 13))).toLocaleString();
      card.append(element("strong", date));
      if (!readOnly)
        card.append(
          button("Restore backup", () =>
            editor(
              "Replace current records with the backup from " +
                date +
                "? Folders will need validation.",
              [],
              async () => {
                try {
                  await request("restore", "POST", { id, confirm: true });
                  location.href = "/health";
                } catch {
                  notify(
                    "Backup checksum or restore failed. Current records are unchanged.",
                    "danger",
                  );
                  throw Error();
                }
              },
              "Confirm restore",
            ),
          ),
        );
    }
  });
}
export function health(content) {
  panel(content, async (card, reload) => {
    const result = await request("health");
    card.replaceChildren(
      element("h2", "Service health"),
      new Date(result.checked).toLocaleString(),
    );
    for (const [label, value] of Object.entries(result.services)) {
      const line = element("div", "", "page-header");
      line.append(element("strong", label), value);
      const status = result.checks[label].status;
      if (value.toLowerCase() !== status) line.append(element("span", status));
      if (status !== "healthy")
        line.append(
          link(
            "Recover " + label,
            label === "Work queue" ? "/work-queue" : "/settings",
          ),
        );
      card.append(line);
    }
    card.append(
      button("Refresh", async () => {
        await reload();
        if (card.querySelector("h2"))
          notify("Service status refreshed", "success");
      }),
      link("Inspect jobs", "/work-queue"),
      link("Open Settings", "/settings"),
    );
  });
  recovery(content, false);
}
