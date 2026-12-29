import { chromium } from 'playwright'
import { start } from '../server/host.js'
export async function browser(t) {
  const host = await start(0)
  t.after(host.close)
  const instance = await chromium.launch()
  t.after(()=>instance.close())
  const page = await instance.newPage({baseURL:'http://127.0.0.1:'+host.port})
  page.setDefaultTimeout(2500)
  await page.goto('/today')
  return page
}
