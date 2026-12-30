const stack = document.createElement("section");
stack.className = "toast-region";
stack.setAttribute("aria-label", "Notifications");
document.body.append(stack);

export function notify(message, kind = "info", action, persistent = false) {
  if (!action && !persistent) {
    for (const old of stack.children) {
      if (
        old.dataset.summary === message &&
        old.classList.contains("toast--" + kind)
      )
        old.remove();
    }
  }
  const toast = document.createElement("div");
  if (!action && !persistent) toast.dataset.summary = message;
  toast.className = "toast toast--" + kind;
  toast.setAttribute(
    "role",
    ["warning", "danger"].includes(kind) ? "alert" : "status",
  );
  toast.setAttribute(
    "aria-live",
    ["warning", "danger"].includes(kind) ? "assertive" : "polite",
  );
  const text = document.createElement("div");
  text.className = "toast__body";
  const title = document.createElement("span");
  title.className = "toast__title";
  title.textContent = message;
  text.append(title);
  if (action) {
    const link = document.createElement("a");
    link.href = action.href;
    link.textContent = action.label;
    text.append(link);
  }
  const close = document.createElement("button");
  close.className = "toast__close";
  close.setAttribute("aria-label", "Dismiss");
  close.textContent = "×";
  close.onclick = () => toast.remove();
  toast.append(text, close);
  stack.prepend(toast);
  if (!persistent && !action && ["info", "success"].includes(kind))
    setTimeout(() => {
      if (!toast.matches(":focus-within,:hover")) toast.remove();
    }, 7000);
}
