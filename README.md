# Smriti

**Your files. Your language. Your memory.**

Smriti is an open-source experiment in privacy-first, multilingual personal information retrieval.

## Current status

Step 1 foundation:
- Installable Progressive Web App shell
- User-selected file picker
- Basic filename and file metadata display
- No file uploads or AI processing yet
- Basic offline app-shell cache after first successful visit

## Run locally

Serve this folder over HTTPS or localhost. Opening `index.html` directly may disable service workers.

## Publish with GitHub Pages

1. Create a public repository named `smriti-personal-search`.
2. Upload the contents of this folder to the repository root (not the ZIP file itself).
3. In repository **Settings → Pages**, select **Deploy from a branch**.
4. Select branch `main`, folder `/ (root)`, then Save.
5. Wait for the Pages deployment and open the published URL in Chrome on Android.
6. Chrome menu → **Install app** or **Add to Home screen**.

## Privacy

The current version does not upload selected files. Later AI/API features must be opt-in and must clearly disclose what leaves the device. Never commit API keys, private documents, tokens or personal data.

## Roadmap

- [ ] PDF/DOCX/TXT text extraction
- [ ] Local full-text indexing
- [ ] Hindi, English and Hinglish query understanding
- [ ] Voice search
- [ ] Optional LLM provider integration
- [ ] Image metadata and visual search
- [ ] Export, backup and deletion controls

## License

MIT. See `LICENSE`.
