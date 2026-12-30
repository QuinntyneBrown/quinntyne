// Acceptance Test
// Traces to: L2-009
import test from "node:test";
import assert from "node:assert/strict";
import { browser } from "./browser.js";
import { submit } from "./assignment.js";

test("create and edit a local reference, then open it in chat", async (t) => {
  const p = await browser(t);
  await p.goto("/documents");
  await submit(p, "Add document", { Title: "Checklist" });
  await p.getByText("Added to library").waitFor();
  const save = p.getByText("Save changes");
  await save.click();
  await p.getByText("Enter a value for document text.").waitFor();
  const editor = p.getByLabel("Document text");
  await editor.fill("Bring the tripod");
  await save.click();
  await p.getByText("Changes saved").waitFor();
  await p.reload();
  assert.equal(await editor.inputValue(), "Bring the tripod");
  await p.getByText("Discuss in Chat").click();
  await p.getByText("Document · Checklist").waitFor();
});
