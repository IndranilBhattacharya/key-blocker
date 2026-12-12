<p align="center">
  <img src="assets/logo/logo256.png" alt="Key Blocker logo" width="88" height="88">
</p>

<h1 align="center">Key Blocker</h1>

<p align="center">
  <strong>Block distracting sites, sections, or URL keywords in Chrome.</strong>
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/key-blocker/mpicjlfceecpdhjignmoaipcgpdaoogl"><img src="https://img.shields.io/badge/Chrome_Web_Store-Add_to_Chrome-2563eb?style=flat-square&amp;logo=googlechrome&amp;logoColor=white" alt="Add to Chrome from the Chrome Web Store"></a>
  <a href="manifest.json"><img src="https://img.shields.io/badge/Manifest-V3-1e293b?style=flat-square" alt="Manifest V3"></a>
</p>

<p align="center">
  <a href="#installation"><strong>Installation</strong></a>
  &nbsp;&bull;&nbsp;
  <a href="#usage"><strong>Usage</strong></a>
  &nbsp;&bull;&nbsp;
  <a href="#how-blocking-works"><strong>How blocking works</strong></a>
</p>

---

## Installation

Install [Key Blocker from the Chrome Web Store](https://chromewebstore.google.com/detail/key-blocker/mpicjlfceecpdhjignmoaipcgpdaoogl), then pin it from Chrome’s **Extensions** menu.

### Load from source

1. Clone this repository or choose **Code → Download ZIP** on GitHub and extract it.
2. Open `chrome://extensions` in Chrome and turn on **Developer mode**.
3. Click **Load unpacked** and select the folder containing [`manifest.json`](manifest.json).
4. Open Chrome’s **Extensions** menu and pin **Key Blocker** to keep it within reach.

## Usage

| To… | In the extension popup |
| :--- | :--- |
| Block a keyword in a URL | Choose **Keyword**, enter a word, and check the preview before clicking **+**. |
| Block a site and its subdomains | Choose **Site** and enter its domain, or click the current tab’s icon to add that site. |
| Block one section of a site | Choose **Section** and enter a path such as `youtube.com/shorts`. |
| Remove a rule | Click **×** next to the entry and type `confirm` when prompted. |

To use Key Blocker in Incognito, open its **Details** page at `chrome://extensions` and enable **Allow in Incognito**.

## How blocking works

Key Blocker checks rules when a tab’s URL changes. **Keyword** rules match anywhere in the URL, including its query string, and ignore letter case. Existing keyword rules keep the same behavior.

**Site** rules match a domain and its subdomains. **Section** rules match a path and its descendants on the specified host. For example, `youtube.com/shorts` matches `youtube.com/shorts/123`, while `youtube.com/watch` stays available. Section paths are case-sensitive. Site and Section rules ignore query strings and fragments.

A match sends the tab to a block page that lists its matching rules. Chrome Sync stores the blocklist if browser sync is enabled.
