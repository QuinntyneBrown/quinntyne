// Acceptance Test
// Traces to: L2-014, L2-015, L2-016, L2-017, L2-059, L2-063
import test from "node:test";
import assert from "node:assert/strict";
import { browser } from "./browser.js";
import { submit } from "./assignment.js";

test("create, configure, pause and confirm deletion of a local bot", async (t) => {
  const p = await browser(t);
  await p.goto("/bots");
  await p.getByText("Create bot").click();
  for (let i = 0; i < 2; i++) {
    await p.getByLabel("Bot name").fill("Shutter");
    await p
      .getByLabel("Purpose", { exact: true })
      .fill("Help organize photographs");
    await p.getByText("Create bot").click();
    if (!i) {
      await p.getByText("Shutter", { exact: true }).waitFor();
      await p.getByText("Create bot").click();
    }
  }
  await p.getByText("Choose a unique name.").waitFor();
  await p.goto("/bots");
  await p.getByText("Shutter", { exact: true }).click();
  await p.getByText("Limits", { exact: true }).click();
  await submit(p, "Edit limits", { Limits: "No external access" });
  await p.getByText("Limits updated").waitFor();
  await p.getByText("Pause", { exact: true }).click();
  await p.getByText("Bot paused").waitFor();
  await p.getByText("Message", { exact: true }).click();
  await p.getByText("Paused", { exact: true }).waitFor();
  assert.ok(await p.getByText("Send", { exact: true }).isDisabled());
  await p.getByText("Profile", { exact: true }).click();
  await p.getByText("Resume").click();
  await p.getByText("Bot resumed").waitFor();
  await p.getByText("Delete bot").click();
  await p.getByLabel("Type Shutter to confirm").fill("wrong");
  await p.getByText("Continue").click();
  await p.getByText("The name must match exactly.").waitFor();
  await p.getByLabel("Type Shutter to confirm").fill("Shutter");
  await p.getByText("Continue").click();
  await p.getByText("Confirm deletion").click();
  await p.getByText("No configured bots.").waitFor();
});

test("local chat answers from an attached document and persists the thread", async (t) => {
  const p = await browser(t);
  await p.evaluate(async () => {
    const { request } = await import("/records.js");
    await request("bots", "POST", { name: "Helper", purpose: "Find notes" });
    await request("documents", "POST", { title: "Trip" });
    await request("documents/1", "PATCH", {
      text: "The camera is in the green bag.",
      revision: 0,
    });
  });
  await p.goto("/chat?documents=1");
  await p.getByText("Send", { exact: true }).click();
  await p.getByText("Enter a value for message.").waitFor();
  await p.getByLabel("Message", { exact: true }).fill("Where is the camera?");
  await p.getByText("Send", { exact: true }).click();
  await p.getByText(/The camera is in the green bag/).waitFor();
  await p.reload();
  await p.getByText(/The camera is in the green bag/).waitFor();
});
test("video reference notes and independent conversations", async (t) => {
  const p = await browser(t);
  await p.evaluate(async () => {
    const { request } = await import("/records.js");
    await request("bots", "POST", { name: "Shutter", purpose: "Photography" });
    await request("videos", "POST", { title: "Lighting" });
  });
  await p.goto("/videos");
  await submit(p, "Add transcript", {
    Transcript: "Set the key light to fifty percent.",
  });
  await p.getByText("Transcript saved").waitFor();
  await p.getByText("Discuss in Chat").click();
  await p
    .getByLabel("Message", { exact: true })
    .fill("Where to set the key light?");
  await p.getByText("Send", { exact: true }).click();
  await p.getByText(/Set the key light/).waitFor();
  await p.getByText("New message").click();
  await p.getByText("Start conversation").click();
  await p.getByLabel("Message", { exact: true }).waitFor();
  assert.equal(await p.getByText(/Set the key light/).count(), 0);
});
