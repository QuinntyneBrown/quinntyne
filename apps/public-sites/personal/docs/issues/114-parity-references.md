# 114 — Reconcile Personal visual references with production requirements

**Status:** Open · **Type:** Slice · **Journey:** J48–J53 · **Effort:** TBD

## Goal

Make the unverified Personal states independently comparable without dropping required controls.

## Requirements

[L1-013](../specs/L1.md#l1-013) and [L2-040 through L2-047](../specs/L2.md#l2-040). Preserve the repository links in L2-042 and all three email subjects in L2-046.

## Design

- [x] Requirements and journey baseline
- [ ] Obtain approved theme and state frames with production controls
- [ ] Reconcile the HTML mocks and design system with those frames
- [ ] Document remaining differences by screen and renderer in detailed design
- [ ] Add failing regressions for verified defects, implement and run npm test
- [ ] Repeat native captures, verify hashes and update evidence

## Notes

M5 audit 83a5b216-2339-43a8-92a0-8ef16caf9f75 reported 32 differing full pages and 214 records without matching approved references out of 300 records. The light Source and Contact exports omit required actions. The standalone mocks are placeholders. Keep dark and unapproved interaction states unverified until corresponding designs are available. Identify unreachable states separately.

[046](046-personal-open-source-listing-0source.md) fixes listing height. The [measurements](../verification.md) still show differences. Replacing the Photography WebP images with the local JPEGs in a browser trial still left 528,011 desktop pixels different. Check original media and rendering settings before changing the asset pipeline. Compare text rendering independently of the image regions. Never promote a current app screenshot to an approved reference.

### M5 browser check on 34593b4

Verified the archived reference hashes for 32 distinct named comparisons. Two fresh light Source captures on the rebuilt site matched each other at each width. At 390, 768 and 1280 px they reproduced the earlier 36,446, 38,006 and 43,333 differing RGB pixels respectively, with matching heights. Keep required GitHub actions available. Matching heights alone cannot close this issue.

### M5 renderer check at 572e1f7

The live Open source frame mqnyAzfpbQaDvrs5dGePy3 still has a single GitHub link above the list. Keep the three required repository actions in the app. On Chromium 161.0.8219.4 at 1280 × 900, DPR 1, light, en-CA and America/Toronto, two full-page Source captures agreed for each launch configuration. Disabling LCD text increased the RGB pixel difference from 43,333 to 43,626. Both heights were 923 px. The archived font check reports matching sans bytes but different regular and italic serif files. Obtain the approved font files and state exports before attributing the residual to rasterization alone.

### M5 deployed Source check, 2027-01-01

At 1280×900 two Chromium light captures on port 4282 matched each other. The 923 px page differs from the matrix-pinned source-desktop-0.png at 43,333 pixels. The largest 100-row band is y=200–299 with 9,380 differences. The first 80 rows alone differ at 3,570 pixels, so removing repository actions cannot resolve the whole comparison. Keep the production links and request the corresponding approved state.

### M5 archived font trial

On f61268c the light Source page served on 4282 at 1280 × 900 differed from the matrix-verified source-desktop-0.png by 43,333 RGB pixels. Intercepting the two serif font requests with the archived declared-serif and declared-italic files (SHA-256 prefixes 5eb09b5a and 5a51946d) changed zero pixels on two captures. Full-tile rasterization also left the count at 43,333. Disabling LCD text and hinting increased it to 43,626. Keep the local font assets. The declared font files alone do not explain this desktop difference.

### M5 verification at 1ee263b

All 64 PNGs in the retained 83a5b216 reference archive have digests in the matrix. The HTML, CSS and JavaScript on 4282 matched the build. This verifies archive integrity and deployment only. It adds no approved states for the 214 unmatched records.

### M5 source check at 6ce5c79

All 64 archived PNG digests are present in the 83a5b216 matrix. Two independent light Source loads at 1280 × 900 on 4282 retained five GitHub links and returned identical 1280 × 923 captures. The approved Source image still differs at 43,333 RGB pixels. The missing production states remain open.

Issue 046 isolates a browser default affecting project descriptions. Retain all required actions and compare the three approved light Source widths after correcting the spacing.

At aa0794f on M5, two independent Chromium captures of /personal/source.html in light mode at 1280 × 900 were identical. Both 1280 × 923 reference images in archive 8cbe3b3c differed from the app by 41031 RGBA pixels. Keep the required project links during reconciliation.

### M5 verification at a5b9350 (83a5b216)

Two fresh 1280 × 900 Chromium contexts on port 4282 produced identical light Source pages. The SHA-256 checked source-desktop-0 reference still differs at 41031 of 1280 × 923 pixels. Retain L2-042 repository links pending a matching reference.
