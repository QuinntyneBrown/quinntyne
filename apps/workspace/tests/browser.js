import { chromium } from "playwright";
import { start } from "../server/host.js";
export async function browser(t, launchOptions = {}) {
  const host = await start(0);

  const instance = await chromium.launch(launchOptions);
  t.after(async () => {
    await instance.close();
    await host.close();
  });
  const page = await instance.newPage({
    baseURL: "http://127.0.0.1:" + host.port,
  });
  page.setDefaultTimeout(8000);
  await page.goto("/today");
  return page;
}
