// Playwright's caret override can repaint unfocused inputs between captures.
// Use only for states without an active text caret.
export async function capturePreview(page, options = {}) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(Array.from(document.images, image => image.decode()));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  return page.screenshot({ ...options, caret: "initial" });
}
