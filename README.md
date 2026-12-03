# Smriti (સ્મૃતિ) - Local File Manager for Translators and Researchers

Local-first web app (PWA) that stores files in the browser and searches inside
Hindi, Gujarati and English documents. Hosted on GitHub Pages. No server, no upload.
Live: https://shivam200263.github.io/smriti-personal-search/
Version: v0.6

## Files in this repo
- index.html : page markup only (header, cards, preview dialog). Loads style.css and app.js. A tiny inline script sets the saved theme before paint.
- style.css : all styling. Colours are CSS variables. Two themes via html[data-theme]: "ssc" (cream/green/gold, default) and "smriti" (dark blue, compact header). Change colours here only.
- app.js : all logic (database, import, search, PDF text extraction, projects, preview, theme switch).
- sw.js : service worker. Network-first, cache fallback, for offline use. Bump CACHE version and update ASSETS when adding files.
- manifest.webmanifest : PWA manifest (icons). Installed-app icon cannot change with theme.
- icons/ : icon-192.png, icon-512.png (green); icon-blue-192.png, icon-blue-512.png (blue); icon.svg.

## Data model (IndexedDB "smriti-local-library", version 2)

- files : id, name, type, size, added, modified (original file date), blob, projectId (legacy), projectIds (array), extractedText, indexedAt  indexMethod ('text' or 'ocr').
- projects : id, name, created
Text in extractedText is NFC-normalised and has "[Page N]" markers. Search uses it for snippets.

## Features working now
- Import files (copied into browser DB, originals untouched)
- Filter by type and by research project; a file can belong to many projects
- Full-text search in filename and indexed text; snippet with page number
- Index text from text-based PDFs (PDF.js 3.11.174 from cdnjs, first 100 pages) and TXT/MD/CSV/JSON/HTML/XML
- Theme toggle (saved in localStorage key smriti-theme; switches favicon, logo, bar colour)
- - Smart index: text extraction first, OCR fallback (Tesseract.js 5.1.1, hin+guj+eng, fast models) for scanned or garbled PDFs. Images can be OCR'd too. Stop button; progress saved every 10 pages.

## Known limits
- OCR works for printed text only. Handwriting is not supported.
- OCR is slow (several seconds per page) and limited to the first 100 pages (OCR_MAX_PAGES in app.js).
- First OCR run needs internet (about 10 MB). Offline OCR needs engine files cached in sw.js (not done yet).
- PDF text is joined without spaces (fixes split Hindi letters); English may lose some spaces.
- Whole PDF is loaded in memory: keep PDFs under about 50 MB.
- Clearing browser data erases the library. No backup/export yet.
- Imported files keep modified date only from v0.6 onward.

## Roadmap (in order)
1. OCR: Tesseract.js, languages hin+guj+eng, run on demand, one page at a time, save into extractedText. "Smart index" = text first, OCR fallback. Done
2. Personalised commands: user phrase table -> actions (search, open project, filters, index all). Voice via Web Speech API (hi-IN, en-IN, gu-IN). Rule parser first, AI only as fallback.
3. Glossary builder: extract English/Hindi/Gujarati term pairs by script detection, review screen, two-way lookup, conflict report, export CSV/XLSX/TBX.
4. Backup/export and import of the whole library; request persistent storage.
5. Face search (later): in-browser face model, reference photos, descriptors cached, date filter (file date, EXIF, WhatsApp file-name date), confirm/reject matches.
6. Optional AI assistant answering from the user's own snippets.

## Rules for any AI or developer working on this
- Keep it local-first: no uploads, no tracking, no cloud keys in the code.
- Keep the three-file split. Styling in style.css, logic in app.js, markup in index.html.
- Never change the database name or store names without a migration; existing user files must survive.
- Use textContent, not innerHTML, for any file-derived text.
- After changing any cached file, bump CACHE in sw.js.
- User edits code on a phone through the GitHub web editor: give full copy-paste blocks, not diffs.
- The user works with Hindi, Gujarati and English terminology; test with Devanagari and Gujarati text.
