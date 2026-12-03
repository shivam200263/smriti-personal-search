# Smriti change notes

Each entry says what changed, why, how, and which files.

## v0.7 - OCR (Smart index)
- What: Smart index. Text first, OCR fallback. OCR for images too.
- Why: scanned and custom-font PDFs gave no text or boxes.
- How: needsOcr() checks text quality (empty, under 50 chars per page, or many box characters). ocrPdf() renders each page to a canvas at scale 2 and runs Tesseract. Text is saved to extractedText with [Page N] markers, so search is unchanged. The button becomes Stop OCR while running. Partial save every 10 pages. indexMethod field records 'text' or 'ocr'.
- Cost: about 10 MB one-time download (engine plus hin, guj, eng fast models).
- Files touched: app.js (canIndex line in render, button label, indexText replaced, new OCR functions), sw.js (CACHE bump), index.html (footer version).
- Known limits: no handwriting, slow on phones, first run needs internet.

## How to make a change safely (phone workflow)
1. Change one thing at a time and commit.
2. Bump CACHE in sw.js after any edit to a cached file.
3. Reload twice. The footer version tells you if you are on the new files.
4. Read the status line in the Your library card. It shows the exact error.
5. If the file list is empty, a line in render() is probably broken. Your files are still in the browser database.

## Mistakes and fixes
- Edit 2 replaced the let canIndex= line instead of the button label line. Result: "canIndex/ix is not defined", empty file list. Fix: restore the canIndex line, then change only the label. Lesson: search for the exact text, never edit by line number alone.

## Planned
- Voice search (hi-IN, en-IN, gu-IN) and personal command table.
- Glossary builder.
- Backup/export, offline OCR caching.
