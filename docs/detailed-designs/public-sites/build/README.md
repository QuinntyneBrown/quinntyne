# Static delivery for the four public sites

[Epic 120](../../../issues/120-additional-public-web-sites.md) covers coaching, marketplace, Spin and Toronto events. The same build serves journeys J60–J63. See [L2-077, L2-081, L2-085 and L2-089](../../../specs/L2.md).

## Build and first visit

1. Run the existing esbuild server bundle for each site. Render each page to HTML with React 18 using the same initial view as the browser bundle.
2. Emit an index with a descriptive title, description, main landmark and readable page content. This lets readers and crawlers see the initial view before JavaScript loads.
3. Hydrate locally. Read browser preferences and saved data after mounting. A denied storage request must leave the current session usable.
4. Keep styles and scripts in each site folder, with common fonts and images in sibling folders. Deploy these assets together. A host must apply the emitted header policy.

## Boundaries

No workspace database, account keys or service calls enter a public build. A visitor explicitly chooses whether to open an email draft or an external organizer page. Spin alone needs local media object URLs. Do not allow remote media or upload rider files.

## Verification

Check the generated HTML with JavaScript disabled, then verify hydration, local requests, page width and navigation in Chromium. Exercise phone and desktop layouts in both themes. Test each site's behavior separately, including invalid input and unavailable browser features.
