# Lyceum Level 6 — Vision & Diagram Understanding

Implemented as an upgrade of the existing V5 multimodal path.

## Pipeline
1. EXIF-safe image loading + pixel limits
2. Document contour detection + perspective flattening
3. Deskew + shadow normalization + denoising + adaptive thresholding
4. OCR using Tesseract on multiple preprocessing variants
5. Structured visual interpretation through Lyceum's configured local VLM (Ollama/vLLM)
6. Deterministic cross-checks for geometry, FBD vectors, graph slope, and chemistry SMILES
7. Explicit confidence and uncertainty fields

## API
- `GET /api/vision/level6/capabilities`
- `POST /api/vision/level6/analyze` (multipart image + question)

## Notes
The system does not hard-code a false 99% accuracy claim. Handwriting, diagrams, and measurements are returned with model confidence/uncertainty, while deterministic validators are used where exact computation is possible.
