# 134 - Verify archived render provenance

**Status:** Open

J61, L2-081. Follow-up to [audit 133](133-audit-replay.md).

Six recording stills have no individual source URL and eight renders lack immutable build identifiers. The 21 archived reference PNGs match their recorded hashes. Preserve the audit revision d074bdb7 and obtain missing source and renderer metadata before certifying the matrix.

The live design t4WWLeLP3GZjxgbgmtssxk at MagicOS project commit 7eaf1ead791180630293c39155340dbf7dd07607 now uses #111111 ink and a 1.5 body line height. The audited implementation uses #161a17 and 1.55. The project history lists a Marketplace redesign. A current export cannot establish the original recording identity. The archive lists the same preview root for the no-results still, drawer render and inquiry still.

### Header comparison on M5

Using SHA-256 verified references from audit 9192eb88, compare the first 80 rows of the 1280px light desktop catalog against the other light catalog states. Include sold is identical. No results differs at ten pixels. Hover and search focus each differ at 5,725 pixels across x=114–1197 and y=18–57, above the controls being exercised. The archived previews and same-browser renders disagree even in a shared header. Obtain the original font and browser environment and recording identities before treating these as a single baseline. Avoid changing header typography during card hover or keyboard focus.
