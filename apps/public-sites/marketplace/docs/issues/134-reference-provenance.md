# 134 - Verify archived render provenance

**Status:** Open

J61, L2-081. Follow-up to [audit 133](133-audit-replay.md).

Six recording stills have no individual source URL and eight renders lack immutable build identifiers. The 21 archived reference PNGs match their recorded hashes. Preserve the audit revision d074bdb7 and obtain missing source and renderer metadata before certifying the matrix.

The live design t4WWLeLP3GZjxgbgmtssxk at MagicOS project commit 7eaf1ead791180630293c39155340dbf7dd07607 now uses #111111 ink and a 1.5 body line height. The audited implementation uses #161a17 and 1.55. The project history lists a Marketplace redesign. A current export cannot establish the original recording identity. The archive lists the same preview root for the no-results still, drawer render and inquiry still.
