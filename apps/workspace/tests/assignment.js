export async function assignment(p) {
  await p.evaluate(async () => {
    const { request } = await import("/records.js");
    await request("studio", "POST", {
      client: "Oak Studio",
      contact: "Mira",
      email: "mira@example.org",
      assignment: "Portrait",
      brief: "Team photos",
    });
  });
}
export async function submit(p, action, values) {
  await p.getByRole("button", { name: action, exact: true }).click();
  for (const [name, value] of Object.entries(values))
    await p.getByLabel(name, { exact: true }).fill(value);
  await p.getByRole("button", { name: "Save", exact: true }).click();
}
