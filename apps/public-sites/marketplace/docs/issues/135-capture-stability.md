# 135 - Stabilize repeated Marketplace captures

**Status:** Completed

J61, L2-081. Follow-up to [audit 133](133-audit-replay.md).

The drawer, card hover and four inquiry states varied in the audit. Even after waiting for fonts and finite animations, desktop default inquiry differed by 51,000 then 60,753 pixels. Require identical repeated native captures with the same keyboard and pointer state before closing.

### M5 replay

The default Playwright caret override changed the second image even with BODY focused. Default desktop inquiry changed by 16163 pixels between captures around the form fields. Preserving the native caret eliminated this change. The regression reproduced on all seven Marketplace checks before the fix. The drawer, first card hover, desktop invalid and default inquiries, tablet and mobile inquiries and dark desktop inquiry now pass. This verifies repeatability independently of the archived pixel differences tracked in issue 133.
