# 134 - Verify archived render provenance

**Status:** Open

J61, L2-081. Follow-up to [audit 133](133-audit-replay.md).

Six recording stills have no individual source URL and eight renders lack immutable build identifiers. The 21 archived reference PNGs match their recorded hashes. Preserve the audit revision d074bdb7 and obtain missing source and renderer metadata before certifying the matrix.

The live design t4WWLeLP3GZjxgbgmtssxk at MagicOS project commit 7eaf1ead791180630293c39155340dbf7dd07607 now uses #111111 ink and a 1.5 body line height. The audited implementation uses #161a17 and 1.55. The project history lists a Marketplace redesign. A current export cannot establish the original recording identity. The archive lists the same preview root for the no-results still, drawer render and inquiry still.

### Header comparison on M5

Using SHA-256 verified references from audit 9192eb88, compare the first 80 rows of the 1280px light desktop catalog against the other light catalog states. Include sold is identical. No results differs at ten pixels. Hover and search focus each differ at 5,725 pixels across x=114–1197 and y=18–57, above the controls being exercised. The archived previews and same-browser renders disagree even in a shared header. Obtain the original font and browser environment and recording identities before treating these as a single baseline. Avoid changing header typography during card hover or keyboard focus.

At MagicOS commit 36d4b49b the live Marketplace index.css SHA-256 was 43761c1311377394af34fe678657f6ff15ef781ee7ff167f341306c72b649da7. The audited stylesheet was 8cf1ecdc14ace837dbfeb9540ce4b1293098428b3a5a823700d03568c5269a0f. The current frame cannot authenticate the archived renders. The corrected replay in issue 133 leaves 640,884 differing pixels across seven previews, 277,663 across six recording stills and 177,495 across eight same-browser renders.

After the issue 133 buyer field change, the seven previews still differ by 640,884 pixels. The six recording stills differ by 275,732 and the eight same-browser renders by 170,944. The original handoff matrix contains the design revision and PNG hashes. Its reference archive contains PNGs and embedded CSS, with no independent recording or build manifest. Retain the outstanding source request.

### M5 renderer check at 572e1f7

All 21 PNG digests matched the matrix in the original handoff. The references.zip SHA-256 is 8116a58be2ea7af83da1eba1a43cdcb8599161e329c3ca70236afcc0ea97291a. On Chromium 161.0.8219.4 at 1280 × 900, DPR 1, light, en-CA and America/Toronto, both repeated captures agreed per launch configuration. Disabling LCD text increased the catalog difference from 114,348 to 115,503 RGB pixels and the detail difference from 61,099 to 61,692. Both page heights matched. Keep the default renderer. These two previews cannot certify the separate recordings or builds.

### M5 comparison of Chromium settings

At f61268c two full-page captures per setting on port 4285 agreed at 1280 × 900 light, en-CA, America/Toronto. Against the matrix-verified mp-catalog-desktop-default-light.png, full-tile rendering gave the same 114,348 unequal RGB pixels as default rendering. Disabling font hinting and LCD text together gave 115,503. Keep the default settings for this catalog. The recording and original build identifiers are still missing.

### M5 verification at 1ee263b

Of the 34 PNGs in the retained 9192eb88 archive, 21 have digests in the comparison matrix. The HTML, CSS and JavaScript on 4285 matched the build. The file matches do not identify the original recordings or renderer builds.

The SHA-256 checked 9192eb88 desktop light previews disagree on the second card even though the pointer only enters the first card. Available breaks after "Keychron Q1 Pro" and the hover image breaks after "Mechanical". Obtain a matching pair from one renderer before changing the catalog layout for hover.

The 9192eb88 reference crops from x=870 to 1269 and y=0 to 75 agree for Available and Include sold. The hover and search-focus crops each differ from Available at 2,831 RGB pixels. The Catalog link moves and the inventory type changes in those exports. Obtain a consistent set from one renderer before signing off the header.
