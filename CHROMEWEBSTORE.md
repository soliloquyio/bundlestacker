# Chrome Web Store Listing - BundleStacker

> Last Updated: 2026-12-08

## Store Listing

**Extension Name**
BundleStacker

**Short Description**
Download every ebook and comic from your Humble Bundle library one by one - no broken mega-ZIPs.

**Detailed Description**
Download every ebook and comic from your Humble Bundle library one by one, without relying on oversized or broken bulk ZIP downloads.

KEY FEATURES
• Format filtering - Choose which file formats to download (such as PDF, EPUB, or CBZ)
• Selective downloads - Expand the item list to pick all items or only specific titles
• Configurable pacing - Set the delay between downloads (from 250 ms to 2500 ms) to avoid rate limits or browser prompts
• Pause, resume, and retry - Monitor progress from the popup or the in-page status pill, pause or stop anytime, and retry any missed items with one click
• Continues in the page - Queueing keeps running even if you close the extension popup

HOW TO USE
1. Open a Humble Bundle library page (humblebundle.com/home/library/...)
2. Click the BundleStacker icon in your Chrome toolbar
3. Select the formats and items you want, and adjust the delay if needed
4. Click "Queue Downloads"
5. If Chrome asks to allow multiple file downloads from humblebundle.com, click Allow

Tip: For large bundles, pair BundleStacker with a download manager extension to help organize, throttle, and manage individual file downloads.

PRIVACY & PERMISSIONS
BundleStacker runs only on Humble Bundle library pages and stores your delay preference locally on your device. It does not collect, track, or transmit any personal data or browsing history.

SUPPORT
Found a bug or have a suggestion? Open an issue or contact https://github.com/soliloquyio/bundlestacker.

Version 0.1.0 - Initial release with format filtering, item selection, configurable click delay, pause/stop controls, and one-click retry for missed downloads.

**Category**
Productivity

**Single Purpose**
Queues individual ebook and comic downloads sequentially from Humble Bundle library pages.

**Primary Language**
English

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon [REQUIRED] | 128×128 PNG | ✅ Ready | `icons/icon-128.png` |
| Screenshot 1 [REQUIRED] | 1280×800 or 640×400 | ✅ Ready | `store-assets/screenshot-1.png` |
| Screenshot 2 [RECOMMENDED] | 1280×800 or 640×400 | ⬜ Not created | - |
| Small Promo Tile [RECOMMENDED] | 440×280 PNG/JPEG | ✅ Ready | `store-assets/promo-small.png` |
| Marquee Promo Tile | 1400×560 | ⬜ Not created | - |

### Screenshot Notes
- **Screenshot 1 (Required):** Capture a Humble Bundle library page (`1280×800`) with the BundleStacker popup open showing format chips, item selection, and the Queue Downloads button.
- **Screenshot 2 (Recommended):** Capture an active download queue with the progress bar in the popup and/or the floating status pill in the bottom-right corner of the page.

## Permissions Justification

| Permission | Type | Justification |
|------------|------|---------------|
| `downloads` | permissions | Required to initiate individual file downloads through Chrome's download manager after capturing each item's download URL on the Humble Bundle library page. |
| `storage` | permissions | Required to save the user's preferred delay setting (`delayMs`) locally on their device across browser sessions. |
| `tabs` | permissions | Required to verify that the active tab is a Humble Bundle library page (`https://www.humblebundle.com/home/library/*`) and send scan/queue commands to that tab. |
| `https://www.humblebundle.com/home/library/*` | content_scripts | Scopes the extension strictly to Humble Bundle library pages so it can read downloadable item titles/formats and trigger individual download buttons. |

## Privacy & Data Use

### Data Collection

**Does the extension collect user data?** No

BundleStacker does not collect, transmit, or share any personal data, authentication info, web history, or website content. Only the user's delay preference is stored locally via `chrome.storage.local`.

### Data Use Certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

## Privacy Policy

**Privacy Policy URL** [REQUIRED]
`https://github.com/soliloquyio/bundlestacker/blob/main/docs/privacy.md`

## Distribution

**Visibility**: Public
**Regions**: All regions

## Developer Info

**Publisher Name** [REQUIRED]: `Soliloquy LLC`
**Contact Email** [REQUIRED]: `contact@soliloquy.io`
**Support URL / Email** [RECOMMENDED]: `contact@soliloquy.io`
**Homepage URL** [RECOMMENDED]: `https://github.com/soliloquyio/bundlestacker`

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 0.1.0 | 2026-12-07 | Initial release: sequential Humble Bundle ebook/comic downloader with format filtering, item selection, delay setting, and missed-item retry | Draft |

## Review Notes

### Known Issues / Limitations
- Chrome may prompt *"humblebundle.com wants to download multiple files"* on the first multi-file run; users should click **Allow**.
- Works specifically on `https://www.humblebundle.com/home/library/*` pages.
