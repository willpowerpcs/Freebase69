# FreeBase69
Dev: Will Power Pcs

A Chrome extension that exports all source code from [Base44](https://base44.com) projects as a ready-to-use ZIP file. No more copy-pasting files one by one.

## What It Does

FreeBase69 automatically traverses a Base44 project's file tree, clicks each file, reads the code from the Monaco editor, and packages everything into a ZIP download with the full directory structure preserved.

## Install

1. Clone or download this repo
2. Open `chrome://extensions/` in Chrome
3. Enable **Developer mode** (top-right toggle)
4. Click **Load unpacked** and select the `chrome-extension/FreeBase69/` folder

## Usage

1. Open your Base44 project and navigate to the **code view** (the file tree must be visible)
2. Click the FreeBase69 extension icon in your toolbar
3. Click **Extract All Files (.zip)**
4. Watch the progress log as it walks through your files
5. A `base44-project.zip` downloads automatically when done

### Settings

| Setting | Default | What it does |
|---------|---------|--------------|
| Click delay | 1200ms | Time to wait after clicking a file for the editor to load |
| Expand delay | 800ms | Time to wait after expanding a folder for children to render |

Increase these if you're on a slow connection or files are being skipped.

## How It Works

The extension injects a script into the Base44 page that:

1. Finds all file/folder entries via `span.truncate.flex-1.text-left` selectors
2. Detects folders by the presence of a chevron SVG icon
3. Expands collapsed folders and re-scans (up to 80 passes)
4. Clicks each file and reads content via `window.monaco.editor.getModels()[0].getValue()`
5. Reconstructs the directory tree using button padding-left values to determine depth
6. Builds a ZIP file in-memory using raw ArrayBuffer manipulation (no dependencies)
7. Triggers a browser download

All processing happens locally in your browser. No data is sent anywhere.

## Dev Tools

The repo also includes standalone console scripts for manual extraction:

| File | Purpose |
|------|---------|
| `1-inspect-dom.js` | Paste into DevTools to identify DOM selectors on the Base44 page |
| `2-extract-files.js` | Standalone console extractor with configurable selectors |
| `3-save-to-disk.js` | Node.js script to write an `extracted-files.json` to disk as individual files |
| `copy-helper.html` | HTML page with a copy button for the console extractor script |

### Writing extracted JSON to files

```bash
node 3-save-to-disk.js extracted-files.json ./my-project
```

## Project Structure

```
base69/
├── chrome-extension/FreeBase69/   # The Chrome extension (load this folder)
│   ├── manifest.json              # Manifest V3
│   ├── popup.html                 # Extension popup UI
│   ├── popup.js                   # Extraction logic + ZIP builder
│   ├── icons/                     # Extension icons
│   ├── privacy-policy.html        # For Chrome Web Store submission
│   └── STORE-LISTING.md           # Store listing details & checklist
├── 1-inspect-dom.js               # Dev tool: DOM inspector
├── 2-extract-files.js             # Dev tool: console extractor
├── 3-save-to-disk.js              # Dev tool: JSON-to-files writer
├── copy-helper.html               # Dev tool: script copy helper
└── extracted-files.json           # Output from last extraction
```

## Permissions

| Permission | Reason |
|------------|--------|
| `activeTab` | Interact with the current tab when the user clicks the extension icon |
| `scripting` | Inject the extraction script into the Base44 page |
| `host_permissions` | Restricted to `base44.com` and `base44.app` only |

## License

Do whatever you want with it.

