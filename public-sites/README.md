# Public sites

Run `npm ci` and `npm run build` with Node.js 22.13 or later. Open the generated `index.html` in each of the six site folders below. For local Bluetooth testing, serve the build using `npx --no-install esbuild --servedir=dist --serve=127.0.0.1:4281` and open [Spin](http://127.0.0.1:4281/spin/). Use HTTPS in production.

| Output | Purpose | Before publishing |
|---|---|---|
| `dist/personal` | Biography and consulting | Verify contact information |
| `dist/portfolio` | Photography collections | Check rights and replace example images |
| `dist/coaching` | Tracks, sessions and email drafts | Set the email in `coaching/inquiry.js` and confirm sample rates in `coaching/content.ts` |
| `dist/marketplace` | CAD inventory and pickup requests | Edit `marketplace/catalog.json` to set the address, inventory and availability |
| `dist/spin` | One 20-minute guided ride | Test the target bike and browser. Use the simulator without equipment |
| `dist/events` | Toronto discovery and saved events | Maintain dates, prices, organizer links and the contact in `events/data.ts` |

Email drafts open in the visitor’s mail client. The marketplace does not reserve inventory or process payments. Event bookings happen on organizer sites. Spin uses a local file selected by the rider for optional video or audio. The built-in interval guide and Ibiza route work without a file. The reference is [ride-one](https://github.com/QuinntyneBrown/ride-one). The app includes its MIT notice.

Keep the sibling images and fonts directories together. No workspace service is used.

The original personal and photography screen components and copy come from the [Life OS Magic Patterns project](https://www.magicpatterns.com/os/uwT8UHtBcehYdA5D3TC411). The local assets reproduce the design references. Photo filenames are the original Unsplash image IDs, except avatar.jpg from the linked GitHub profile. The contact address and sample photographs are design content. Verify the address, portfolio ownership and publication rights before publishing.

Font sources include DM Sans from the workspace design system and Instrument Serif and DM Mono from Fontsource. The font licenses are in docs/design-system/assets and the installed @fontsource packages. The app bundles React and Lucide. No deployment is performed.
