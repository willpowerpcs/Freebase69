# Chrome Web Store Listing Details

## Name
FreeBase69

## Summary (132 chars max)
One-click export of all source files from Base44 projects. Downloads a ready-to-use ZIP with full directory structure.

## Description
FreeBase69 lets you export the complete source code from any Base44 project with a single click.

HOW IT WORKS:
1. Open your Base44 project's code view
2. Click the FreeBase69 extension icon
3. Click "Extract All Files"
4. The extension automatically traverses the file tree, opens each file, and captures the code
5. Downloads a ZIP file with the full directory structure — ready to use

FEATURES:
- One-click extraction — no manual copy-pasting
- Preserves full directory structure (folders, subfolders, files)
- Downloads as a standard ZIP file — just unzip and go
- Adjustable speed settings for slower connections
- Real-time progress log shows extraction status
- Stop button to cancel mid-extraction
- Works entirely offline — no data sent anywhere
- Zero tracking, zero analytics, zero data collection

SUPPORTED:
- Base44 projects with Monaco code editor
- All file types (JSX, JS, CSS, JSON, HTML, etc.)

All processing happens locally in your browser. Your code never leaves your machine.

## Category
Developer Tools

## Language
English

## Privacy Policy URL
(host privacy-policy.html somewhere public, e.g. GitHub Pages)

## Single Purpose
Export source code files from Base44 project file trees as a ZIP download.

## Permissions Justification
- activeTab: Needed to interact with the Base44 page when the user clicks the extension icon
- scripting: Needed to inject the extraction script that reads the file tree and Monaco editor content
- host_permissions (base44.com/base44.app): Restricts extension to only operate on Base44 domains

## CHECKLIST BEFORE SUBMISSION:
- [ ] Pay $5 developer registration fee at https://chrome.google.com/webstore/devconsole
- [ ] Generate icons: open generate-icons.html, download all 4 images
- [ ] Move icon16.png, icon48.png, icon128.png into icons/ folder
- [ ] Take 1-2 screenshots (1280x800) of the extension in action on a Base44 page
- [ ] Host privacy-policy.html at a public URL (GitHub Pages works)
- [ ] ZIP the chrome-extension folder (exclude generate-icons.html, this file, privacy-policy.html)
- [ ] Upload at https://chrome.google.com/webstore/devconsole
