<h1 align="center">
  <img src="marketing/readme-banner.jpg" alt="Key Blocker" width="960">
</h1>

<p align="center">
  <strong>A Chrome extension for blocking distracting sites, sections, and keywords in URLs.</strong>
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/key-blocker/mpicjlfceecpdhjignmoaipcgpdaoogl"><strong>Get Key Blocker on the Chrome Web Store</strong></a>
  · <a href="#load-from-source">Load from source</a>
</p>

## Choose what to block

Block a distracting feed while keeping the rest of the site available. The popup previews each rule before you save it, and the block page shows which rule matched.

| Rule | Example | What it matches |
| --- | --- | --- |
| **Site** | `example.com` | The domain and its subdomains, including `news.example.com`. |
| **Section** | `youtube.com/shorts` | A path and the pages under it on that host. `youtube.com/watch` stays available. |
| **Keyword** | `videos` | The word anywhere in a URL, including the query string, regardless of letter case. |

<p align="center">
  <img src="marketing/chrome-web-store/v2.1.0/04-block-a-section.png" alt="Key Blocker popup previewing a Section rule for example.com/shorts" width="800">
</p>

## Get started

1. Install Key Blocker and pin it from Chrome’s **Extensions** menu.
2. Open the popup, choose a rule type, enter a value, and check the preview.
3. Click **+** to save. To add the current site in one click, use the tab button in the top right.

To remove a rule, click **×** beside it and type `confirm`. To enable blocking in Incognito, open Key Blocker’s **Details** page at `chrome://extensions` and turn on **Allow in Incognito**.

## How your rules are handled

Key Blocker checks tab URLs in Chrome against your blocklist. Section paths are case-sensitive. Site and Section rules ignore query strings and fragments.

The blocklist uses Chrome’s storage API and syncs to your signed-in browsers when Chrome Sync is enabled. The popup and block page use bundled fonts and icons. Read the [privacy policy](PRIVACY.md) for details.

## Load from source

1. Clone this repository or download and extract the source ZIP from GitHub.
2. In Chrome 102 or later, open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select the folder containing [`manifest.json`](manifest.json).

The [Store artwork](marketing/chrome-web-store/v2.1.0) is checked in for listing updates. The extension ZIP packages the manifest, the two HTML pages, and their runtime assets. Generated ZIPs go in the ignored `release/` directory.

## Bundled fonts

- Inter is distributed under the [SIL Open Font License 1.1](fonts/inter/OFL.txt).
- Google Material Icons is distributed under the [Apache License 2.0](fonts/material-icons/LICENSE.txt).
