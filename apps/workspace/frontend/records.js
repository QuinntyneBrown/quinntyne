import { invalid } from "./focus.js";
import { notify } from "./feedback.js";
import { connectionError, offline } from "./connection.js";

export async function request(path, method = "GET", data) {
  if (method !== "GET" && offline()) throw Error("Offline");
  let response;
  try {
    response = await fetch("/api/" + path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(
        /^(backups|restore)$|\/(build|prepare)$/.test(path) ? 300000 : 30000,
      ),
    });
  } catch (error) {
    connectionError();
    throw error;
  }
  if (!response.ok) {
    const error = Error("Request failed");
    error.unverified = (await response.json().catch(() => null))?.unverified;
    throw error;
  }
  return response.json();
}

export function taskList(content, readOnly, actionBar) {
  const card = document.createElement("section");
  card.className = "card";
  card.innerHTML = `<div class="page-header"><h2>My tasks</h2>
    <button class="btn btn--primary">Add task</button></div>
    <div class="tasks">Loading…</div>
    <dialog class="task-dialog" aria-label="Add a task">
      <form class="stack">
        <h2>Add a task</h2>
        <label class="field">Task<input class="input" autofocus placeholder="What needs doing?" maxlength="300"></label>
        <div role="alert"></div>
        <div><button type="button" class="btn">Cancel</button>
        <button type="submit" class="btn btn--primary">Add task</button></div>
      </form>
    </dialog>`;
  content.append(card);
  const dialog = card.querySelector("dialog");
  const error = dialog.querySelector("[role=alert]");
  const input = dialog.querySelector("input");
  const list = card.querySelector(".tasks");
  const add = card.querySelector("button");
  const count = document.createElement("span");
  if (actionBar) {
    add.classList.add("today-add");
    card.querySelector(".page-header").append(count);
    actionBar.append(add);
  }
  function updateCount() {
    if (!actionBar) return;
    const boxes = list.querySelectorAll("input");
    count.textContent = list.querySelectorAll(":checked").length + " of " + boxes.length + " done";
  }
  add.onclick = () => dialog.showModal();
  dialog.querySelector("button").onclick = () => dialog.close();
  function row(task) {
    const label = document.createElement("label");
    label.className = "task";
    label.id = "task-" + task.id;
    const box = document.createElement("input");
    box.type = "checkbox";
    box.disabled = readOnly;
    box.checked = !!task.done;
    box.onchange = async () => {
      box.disabled = true;
      try {
        await request("tasks/" + task.id, "PATCH", { done: box.checked });
      } catch {
        box.checked = !box.checked;
        notify("Could not save task. Try again.", "danger");
      } finally {
        box.disabled = false;
        updateCount();
      }
    };
    label.append(box, task.title);
    return label;
  }
  async function load() {
    add.disabled = true;
    try {
      const tasks = await request("tasks");
      list.replaceChildren(...tasks.map(row));
      if (!tasks.length) list.textContent = "No tasks yet.";
      updateCount();
      if (location.hash && document.getElementById(location.hash.slice(1)))
        location.replace(location.hash);
    } catch {
      const retry = document.createElement("button");
      retry.textContent = "Try again";
      retry.onclick = load;
      list.replaceChildren(
        "Tasks unavailable. Saved work remains on this device. ",
        retry,
      );
    } finally {
      add.disabled = readOnly;
    }
  }
  dialog.querySelector("form").onsubmit = async (event) => {
    event.preventDefault();
    const title = input.value.trim();
    if (!title) {
      invalid(input, error, "Enter a value for task.");
      return;
    }
    const submit = event.submitter;
    submit.disabled = true;
    error.textContent = "";
    try {
      const task = await request("tasks", "POST", { title });
      input.value = "";
      dialog.close();
      if (!list.querySelector("label")) list.replaceChildren();
      list.prepend(row(task));
      updateCount();
      notify("Task added", "success", {
        label: "View task",
        href: "/today#task-" + task.id,
      });
    } catch {
      error.textContent = "Could not save. Try again.";
      submit.textContent = "Try again";
    } finally {
      submit.disabled = false;
    }
  };
  load();
}
