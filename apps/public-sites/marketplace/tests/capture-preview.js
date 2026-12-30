// Playwright's caret override can repaint unfocused inputs between captures.
// Use only for states without an active text caret.
export function capturePreview(page, options = {}) {
  return page.screenshot({ ...options, caret: "initial" });
}
