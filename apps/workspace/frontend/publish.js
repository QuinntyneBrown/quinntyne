export const templates = {
  Portfolio: ["Selected work", "Collections", "Gallery", "About", "Inquiry"],
  Catalog: ["Catalog", "Products", "About", "Contact"],
  Personal: [
    "Home",
    "About",
    "Open source",
    "Consulting",
    "Photography",
    "Contact",
  ],
};
export const filename = (i) => (i ? "page-" + i + ".html" : "index.html");
const escape = (s) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export function render(site, index, preview = false) {
  const page = site.pages[index];
  const nav = site.pages
    .map(
      (p, i) =>
        '<a href="' +
        (preview ? "#" : filename(i)) +
        '">' +
        escape(p.name) +
        "</a>",
    )
    .join(" ");
  const images = page.frames
    .map(
      (id) =>
        '<img alt="' +
        escape(page.title) +
        '" src="' +
        (preview ? "/api/photo/" + id + "/preview" : "frame-" + id + ".jpg") +
        '">',
    )
    .join("");
  return (
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
    escape(page.title) +
    '</title><link rel="stylesheet" href="' +
    (preview ? "/published.css" : "site.css") +
    '"><body class="' +
    site.template +
    '"><nav>' +
    nav +
    "</nav><main><h1>" +
    escape(page.title) +
    "</h1><p>" +
    escape(page.copy) +
    "</p><section>" +
    images +
    "</section></main></body></html>"
  );
}
