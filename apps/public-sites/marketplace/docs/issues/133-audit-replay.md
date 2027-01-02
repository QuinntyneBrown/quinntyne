# 133 - Reconcile visual audit evidence

**Status:** Open

**Journey:** J61 | L1-021 | L2-081 AC1

Audit 9192eb88-b73f-4f74-86b8-dfdad8c6df04 found differences in 21 screens and seven crops with six unstable cases. Verify the render and recording sources before replay.

The dark mobile catalog is 4278px instead of 4189px. The dark and draft-ready desktop summaries should fit the selected title on one line. Issues 127, 129 and 130 applied light default measurements across states.

M5 repeated the affected comparisons against SHA-256 checked PNGs from screenshots.zip. Dark mobile catalog differences fell from 1,011,390 to 184,015, dark inquiry from 125,501 to 67,386 and prepared draft from 129,113 to 73,480. The light default inquiry still varied between 51,000 and 60,753 pixels. The layout assertions pass. Full pixel parity, capture stability and provenance remain open.

See [134](134-reference-provenance.md) and [135](135-capture-stability.md) for evidence and stability work.

### M5 desktop follow-up

The light introduction wrapped after "in" instead of "pickup". The keyboard, kettle and shelf titles also ran past the reference breaks. A browser test reproduced the lead failure. Limit the light desktop lead to 39.5em and product titles to 12em. The new test passes in both themes. At 1280px the default light difference fell from 115,543 to 114,380 pixels and Include sold from 135,145 to 133,806. Dark remained at 124,676. All three page dimensions match. Other pixel differences remain open.

### M5 detail follow-up

The first available listing measured 1754px at both 390px and 768px. The regression failed at 390px before the change. With consistent helper and footer line boxes the heights match the three SHA-256 verified references. Against cases 11, 10 and 9 respectively, phone RGB differences fell from 64520 to 57261, tablet from 59389 to 58578, and desktop stayed at 61199. Counts include unmatched rows. Full parity remains open.

### Mobile catalog and navigation on M5

Verified the 21 PNG hashes in the retained audit against the original matrix. The dark phone heading occupied one tall line and the introduction five lines. The open drawer kept the closed light layout, pushing search 67px too low. The new L2-081 test failed with 1/5/2 heading lines, introduction lines and highlight rows before the fix. All four mobile catalog checks passed after the change.

At 390x844, comparing native RGB without tolerance, the 4189px dark full page improved from 184,015 differing pixels to 107,844. The open light viewport improved from 116,818 to 33,253. Closed light stayed at 105,724 over 4278px. The remaining differences and issue 134 are open.

### Compact mobile typography and filters on M5

The archived d074bdb7 same-browser renders use the system fallbacks and 15px controls. The light closed catalog is a separate preview. Applying the compact stack to that preview increased the number of differing pixels, so the change is limited to compact catalog states.

The new browser checks failed on the font families, filter size, toggle spacing and native checkbox margins. After the repair both passed. With SHA-256 verified references, the 390×844 light drawer viewport went from 33,253 different pixels to zero. The 390×4189 dark full page went from 107,844 to zero. Closed light stayed at 105,724. No images were replaced and no tolerance was used. Full parity and [source provenance](134-reference-provenance.md) remain open.

### Dark desktop on M5

The 1280×900 dark catalog, first listing and inquiry renders have the same type stack as the dark phone render. Browser defaults added list bullets, legend padding and horizontal radio margins. The new test reproduced all three differences. After restoring the archived appearance, all three desktop layout tests passed. Against SHA-256 checked full pages the catalog improved from 124,676 different pixels to zero, detail from 71,749 to zero and inquiry from 67,386 to zero. The unchanged light preview and recording cases still require separate reconciliation.

### Light detail and inquiry on M5

The L2-081 light specifications test failed with browser bullets, legend padding and radio margins. Sharing the component reset with light mode kept the list indent and reduced differences in each SHA-256 checked default view. Native detail full pages at 1280, 768 and 390px went from 61,199 to 61,099, 58,578 to 58,478 and 57,261 to 57,161 differing pixels. In the controlled CSS comparison with the pointer stationary, inquiry viewports went from 51,136 to 49,779, 42,957 to 41,617 and 31,133 to 29,819.

Replayed all 21 cases against the M5 preview with the pointer moved off the page and focus cleared except for hover and focus checks. All repeated PNG pairs were identical. The five previously exact cases still matched. The other 16 cases and all seven component crops differed. Across the 21 screens 1,097,537 pixels differed, excluding duplicate crop counts. See [134](134-reference-provenance.md) for the header discrepancies. Keep this issue open.

### Include sold spacing on M5

The light phone test reproduced 10px padding, an 8px gap and native checkbox margins. All six size and theme combinations now use the compact layout. The 768px toggle stays on the filter row. All 21 SHA-256 checked cases repeated exactly. Seven light catalog states improved and no other case changed. Desktop, tablet and phone default differences fell from 114,380, 110,365 and 105,724 to 114,348, 110,306 and 105,542 respectively. Five cases match and 1,097,215 pixels still differ across the matrix. All seven crops remain open.

The archived hover viewport can be matched by changing the whole page to the dark catalog typography and layout in light mode. This worsens the default catalog and would shift unrelated content on hover. Preserve consistent typography across interactions pending [reference reconciliation](134-reference-provenance.md).

### M5 draft replay at f08f8d2

The archived success case selects Interac e-Transfer. The local title test used Cash, a different message and a different pickup window. It also opened the inquiry directly. The new draft content assertion failed on Cash. Entering through the first item and reproducing the recorded buyer inputs exercises the actual 1280×900 light workflow.

In two M5 matrix runs with the recorded text, correcting only the payment choice reduced the success discrepancy from 72,665 to 71,514 pixels. All other counts were unchanged between runs. All 21 corrected capture pairs repeated exactly against SHA-256 checked references, five screens matched and 1,096,042 pixels differed across the matrix. All seven crops remain open. This corrects the comparison, with no change to the product or its default payment.

### M5 inquiry typography

The desktop catalog width also constrained the inquiry introduction, separating CAD from payment. The new browser test failed at 1280px. A separate inquiry width keeps the phrase together on desktop and tablet. Buyer inputs and the message use the system sans face in light mode. The test now passes at 1280, 768 and 390px.

All 21 pairs repeated exactly against the original SHA-256 checked images. Differences fell from 1,096,042 to 1,087,560 pixels. The light desktop default, validation and prepared draft improved by 636, 636 and 6,551 pixels. Tablet improved by 445 and phone by 214. All other cases were unchanged. Five screens match. Sixteen screens and all seven crops remain open, including the conflicting header references in issue 134.

### M5 browser check on 34593b4

Two 1280 × 900 full-page captures from the rebuilt loopback site agreed for each default catalog and item detail page in both themes. Against the original 21 hash-verified images, the two corresponding dark pages matched. The light catalog differed by 114,348 RGB pixels and the light item by 61,099. Both heights matched (1,715 and 1,200 px). The shared header still differs between frozen states as documented in 134. This four-case check leaves the remaining matrix open.

### M5 deployed comparison, 2027-01-01

All 21 reference files matched the matrix hashes. Two Chromium desktop captures per theme on port 4285 agreed. Dark catalog and detail remain exact. Light catalog differs at 114,348 pixels with 19,075 in rows 900–999. Light detail differs at 61,099 pixels with 9,294 in rows 400–499. The top 80 rows account for only 3,779 and 3,711 differences respectively. Reconcile the body typography as well as the separate header provenance in 134. No reference substitution or tolerance was used.

### M5 desktop catalog filters, 2027-01-01

Verified all 21 archived SHA-256 values from the 9192eb88 matrix. The light preview puts Condition at x=1007 and Sort at x=437. The browser test first measured 1012 and 439. The new minimum width, price padding and system sans labels pass the geometry test and improve every light desktop catalog comparison. A width change alone worsened hover and focus.

| Catalog case | Before | After |
| --- | ---: | ---: |
| Light default | 114,348 | 112,282 |
| Include sold | 133,742 | 131,676 |
| No results | 47,327 | 44,910 |
| Card hover | 55,539 | 54,117 |
| Search focus | 50,442 | 49,057 |
| Dark default | 0 | 0 |

Counts are unequal RGB pixels at 1280 × 900 on port 4285. Use full pages for default and Include sold, viewport captures for the other interactions. Each post-change pair matched. Hover counts can vary slightly across browser launches. Keep issue 134 open for provenance and this issue open for remaining differences.

### M5 card descriptions, 2027-01-01

On bb74a77 the light desktop descriptions rendered at 14px. The new browser assertion failed there and passed at 15px with two 21px lines in the available and Include sold catalog. The existing dark descriptions retain 14px. All 21 reference PNGs matched their verification hashes and all 21 capture pairs agreed within the run.

The light desktop catalog fell from 112,282 to 110,413 unequal RGB pixels and Include sold from 131,676 to 129,758. The dark desktop catalog remains exact. Five screens match and all seven crops still differ. The no-results count varied from the previous run even though there are no card descriptions in that state. A controlled comparison with identical search input showed 48,801 differences before and after. Issue 134 remains open.

### M5 Sort and Include sold, 2027-01-01

Audit 9192eb88. On 4ef3449 the new test measured Sort at 182px and Include sold at x=633 with width 134px. The test then exposed the typeface mismatch. Both assertions now pass. The six desktop targets match the SHA-256 values in the audit matrix. Compared at 1280 × 900 on port 4285, with the same search query in both runs.

| Catalog | Before | After |
| --- | ---: | ---: |
| Default light | 110413 | 109976 |
| Include sold | 129550 | 129076 |
| No results | 44910 | 44473 |
| First card hover | 53343 | 53237 |
| Search focus | 49057 | 48951 |
| Default dark | 0 | 0 |

Counts are unequal RGB pixels. Both default pages and Include sold use full height. The others use the viewport. Hover varied on the baseline with the default caret override. The table uses its first capture. With native caret on hover, all six final pairs repeated exactly. Widths alone worsened hover and focus. Reusing the label font improved both. The remaining text differences and issue 134 are open.

### M5 card category and pickup row, 2027-01-01

Compared the 7de89a4 catalog with the six SHA-256 checked Magic Patterns targets from 9192eb88. At 1280 × 900 light the category and footer used DM Sans while descriptions used system sans. The browser regression failed on the category, then passed in both availability states. A trial also changed the introduction but broke the required pickup line break. Removed that change and retained the existing line break assertion. Both focused tests passed.

| Case | Before | After |
| --- | ---: | ---: |
| Available | 109976 | 109420 |
| Include sold | 129076 | 128334 |
| No results | 44473 | 44473 |
| First card hover | 53237 | 49166 |
| Search focus | 48951 | 48951 |
| Dark available | 0 | 0 |

Counts are unequal RGB pixels. Used full pages for available and Include sold, viewport for the interactions, native caret for hover per 135 and zzznomatch for no results. Pairs repeated at the same counts. Keep 133 and 134 open for remaining mismatches and missing provenance.

### M5 catalog introduction and result count, 2027-01-01

Compared e9145aa and the rebuilt catalog twice per state against the six SHA-256 checked 9192eb88 references on port 4285. The new test failed on DM Sans before the change. System sans at 16px with a 37.7em measure passed the introduction, result count and existing line break tests. Retained the original statistics because changing their font increased default differences.

| 1280 × 900 case | Unequal RGB pixels before | After |
| --- | ---: | ---: |
| Available | 109420 | 108728 |
| Include sold | 128334 | 127695 |
| No results | 44473 | 43831 |
| First card hover | 49166 | 47536 |
| Search focus | 48951 | 41414 |
| Dark available | 0 | 0 |

Used the same full page and viewport settings as the preceding comparison. Both runs agreed in each state. Keep 133 and 134 open for the remaining differences and missing source identities.

### M5 catalog footer, 2027-01-01

Audit 9192eb88. At fec1420 the new L2-081 test found DM Sans in the footer and system sans in the pickup labels. Using the same stack on light desktop catalog pages kept the footer on one line in both availability settings and themes.

Two captures each at 1280 × 900 on port 4285 agreed against the six pinned SHA-256 references. Available fell from 108,728 to 108,239 unequal RGB pixels and Include sold from 127,695 to 127,206. Dark available stayed exact. The no-results, hover and search focus viewports stayed at 43,831, 47,536 and 41,414. Keep 133 and 134 open for the remaining differences and missing provenance.
M5 npm test -- --test-concurrency=2 passed 186/186 with PostgreSQL 16 and OpenSSL.

### M5 catalog no-results guidance

For audit 9192eb88 at 530b219, the L2-081 check failed because the guidance used DM Sans while the result count used system sans. Both themes passed after limiting the change to the paragraph following the results bar on light desktop. Clearing the filter restores the cards. Preserve the 16px controls from 124. The isolated preview trial reduced unequal RGB pixels from 43,831 to 42,789. The heading and button trials increased differences.

### M5 light desktop title check at 25837d9

The L2-081 test failed at weight 600. Weight 700 with Verdana and the catalog fallback passed the sold-item price clearance test. Removing the 12em cap restored the approved Pour- line break. Two captures agreed per state against the six SHA-256 checked references from 9192eb88.

| Catalog state | Unequal RGB pixels before | After |
| --- | ---: | ---: |
| Available | 108239 | 104696 |
| Include sold | 127206 | 121865 |
| No results | 42789 | 42789 |
| First card hover | 47536 | 48527 |
| Search focus | 41414 | 41414 |
| Dark available | 0 | 0 |

The hover comparison worsened by 991 pixels. See [134](134-reference-provenance.md) for the conflicting title wraps. Keep the default line breaks through pointer interactions. Full parity remains open.
M5 npm test -- --test-concurrency=2 passed 188/188 with a fresh PostgreSQL 16 cluster and OpenSSL.

### M5 inventory summary for 9192eb88

At 8ca60ed the L2-081 test found DM Mono on the light desktop summary. After the change the test passed for both availability settings. Two captures per state agreed against the six hash-checked previews on M5 at 1280 × 900. Available went from 104,696 unequal RGB pixels to 104,515, Include sold from 121,865 to 121,684 and No results from 42,789 to 42,597. Dark Available stayed exact. Hover rose from 48,527 to 48,613 and search focus from 41,414 to 41,500. Keep the header stable across interactions and track the conflict under 134.

Full M5 replay using the prior matrix setup, with the pointer moved to the origin and focus cleared except in hover and search focus, found 21 stable pairs, five exact screens and 1,045,522 unequal RGB pixels with no dimension gaps. All seven crops still differ. The preceding comparison used active controls. Focus and pointer placement matter, especially for the prepared draft, which measured 95,276 before clearing and 64,963 after.
M5 npm test -- --test-concurrency=2 passed 189/189 on PostgreSQL 16 with OpenSSL.

### M5 price check for 9192eb88

At 6ce5c79 the light desktop card prices used a different family from the inventory summary. The L2-081 test failed on this mismatch. Both availability states now pass with tabular, single-line prices and the title clearance test remains green. The desktop and phone mocks passed in both themes. No token changes were needed.

Compared six SHA-256 checked references at 1280 × 900 on 4285 with two fresh browser contexts per state. Each pair repeated byte for byte in RGB. Available improved from 104,515 unequal pixels to 104,338, Include sold from 121,684 to 121,449 and hover from 48,608 to 48,535. No results stayed at 42,597 and dark Available stayed exact. Search focus increased from 41,500 to 41,501. Keep a consistent price style through keyboard interaction. The six cases improved by 484 pixels in aggregate. Reusing the same page after injecting a style during hover gave a different result, so set the style before hovering and use independent loads. Issue 134 remains open.
M5 npm test -- --test-concurrency=2 passed 190/190 with an isolated PostgreSQL instance and OpenSSL.

### M5 search check for 9192eb88

Issue 124 requires 16px. The first trial at 15px failed that acceptance test. Keep 16px and prefer Arial with the catalog sans fallback on light desktop search. The new L2-081 test failed before the fix and passed with the existing size check after it. The mock check passed at phone and desktop widths in both themes.

On port 4285 two fresh Chromium contexts per state gave identical RGB hashes at 1280 × 900. All six PNG hashes matched the 9192eb88 matrix. Compared with 2c9d052, Available improved from 104,338 unequal pixels to 104,320, Include sold from 121,449 to 121,309, No results from 42,597 to 42,515, hover from 48,535 to 48,305 and search focus from 41,501 to 41,251. Dark Available remained exact. The six checks improved by 720 pixels. This does not certify the remaining screens, crops or recording sources in 134.

### 9192eb88 follow-up on 1346be2

Two fresh Chromium contexts per theme on M5 port 4285 reproduced the default 1280 × 900 catalog at 1280 × 1715 full page. With decoded images, loaded fonts and native caret, light gave 104,320 unequal RGB pixels twice and dark gave zero twice. The archived PNG hashes matched the matrix. The 191-test run passed with isolated PostgreSQL 16.16 and OpenSSL. Recording provenance remains open in 134.

At aa0794f, M5 served the current build on 4285. Two independent 1280 × 900 Chromium loads per theme matched each other at 1280 × 1715 after fonts and images decoded. Against archive 8116a58b the dark default matched and light still differed at 104320 RGBA pixels. Keep the unresolved renderer and state conflicts in 134 open.

### M5 verification at a5b9350 (9192eb88)

Two fresh contexts per theme at 1280 × 900 on 4285 after image decode and font readiness produced identical full pages per theme. The SHA-256 checked default catalog references differ at 104320 RGB pixels in light and zero in dark. Issue 134 still applies to the conflicting light exports.
