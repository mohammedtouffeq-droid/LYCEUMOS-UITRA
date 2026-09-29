# Lyceum Level D — Image AI

Level D separates visual **perception** from visual **generation** and adds a deterministic intent/tool-decision layer.

## Workflow

`User request -> Visual Intent Router -> Vision OR SVG/Diagram OR Image Provider -> Verification/Fallback -> Response`

Normal conversation is protected by a generation-suppression guard. Image generation is not called merely because a request is visual in topic; it requires explicit/high-value generation intent.

## Vision

- OCR/handwriting extraction: vision model plus optional Tesseract fallback.
- Spatial layout mapping: normalized region coordinates (`x`, `y`, `width`, `height`).
- Homework error localization: structured error regions and optional annotated WebP output.
- Visual math verification: readable expressions are re-checked with SymPy.
- Multi-image sequence context: up to eight uploaded pages are analyzed in page order and combined into one sequence context.
- Image-to-code: screenshot inspection can return an HTML/CSS-oriented starter implementation.

## Generation

- Provider abstraction: OpenAI Images is built in; an OpenAI-compatible image endpoint can be configured through environment variables for additional providers such as self-hosted/compatible image servers.
- Dynamic size/quality tuning is derived from prompt signals.
- Educational prompt wrapper emphasizes accuracy, readable labels, and age-appropriate presentation.
- Editing/inpainting is exposed through the provider abstraction when the provider supports it.
- SVG rendering provides deterministic educational diagrams, clean labels, multilingual label mapping, zoomable/clickable semantics, and a fallback path when an image provider is unavailable.

## API

- `POST /api/ai-vision/route`
- `POST /api/ai-vision/analyze`
- `POST /api/ai-vision/homework/localize`
- `POST /api/ai-vision/analyze-sequence`
- `POST /api/ai-vision/generate`
- `POST /api/ai-vision/edit`
- `POST /api/ai-vision/image-to-code`
- `POST /api/ai-vision/diagram`
- `GET /api/ai-vision/providers`
- `GET /api/ai-vision/capabilities`

## Production boundaries

The code does not claim that an image provider is available when its credentials/endpoint are absent. Provider failures return structured fallback information. Actual image-model quality, latency, and availability depend on the deployed provider/model.
