# Prompt2D Studio

A personal browser-based tool that turns text prompts into code-driven 2D animations.

## Current prototype

- Prompt input with starter examples
- Gemini-powered scene-plan generation
- SVG scene renderer with simple animated objects
- Play, pause, replay, and progress display
- Server-side Gemini API call so the API key is not exposed in browser code

## Stack

- HTML, CSS, and vanilla JavaScript
- SVG for the 2D scene
- Vercel serverless function for the Gemini API
- Gemini API for prompt interpretation

## Deploy on Vercel

1. Import this GitHub repository into Vercel.
2. In the Vercel project, open **Settings → Environment Variables**.
3. Add `GEMINI_API_KEY` with your key from [Google AI Studio](https://aistudio.google.com/apikey).
4. Optionally add `GEMINI_MODEL` to override the default model.
5. Deploy (or redeploy after adding the environment variable).

Do not put your Gemini API key in `app.js`, `index.html`, or any committed file.

## Local setup

The frontend can be previewed by serving the repository root with a local static server. To use prompt generation locally, run the project with Vercel's development environment and set `GEMINI_API_KEY` in a local `.env` file. The `.env` file is ignored by Git.

## Current limitations

This is an early proof of concept. Gemini currently creates a structured scene using a small library of vector shapes and motion types. It does not yet generate detailed custom character illustrations, complex multi-shot stories, voice, or MP4 exports. Those are planned improvements.


## Development handoff

See [PROJECT_STATE.md](./PROJECT_STATE.md) for the canonical project vision, implemented features, architecture, known limitations, testing status, latest handoff point, and rules for future development sessions. Read and update it after every feature or meaningful test.
