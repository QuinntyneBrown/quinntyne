export async function importPhotos(p) {
  await p.goto("/photography");
  await p.getByText("Add photos").click();
  await p.getByLabel("Collection", { exact: true }).fill("Northern light");
  await p
    .locator("input[type=file]")
    .setInputFiles([
      "apps/workspace/docs/mocks/assets/1500648767791-00dcc994a43e.jpg",
      "apps/workspace/docs/mocks/assets/1519501025264-65ba15a82390.jpg",
    ]);
  await p.getByText("Import", { exact: true }).click();
  await p.getByText("Added 2 photographs to Northern light").waitFor();
  return p.evaluate(async () => (await fetch("/api/photos")).json());
}
