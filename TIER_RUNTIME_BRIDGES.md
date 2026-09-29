# Runtime bridge hardening

Adds real provider boundaries for OpenAI transcription and image generation, PWA Web Share Target POST handling, background/periodic sync messaging, and a local quantized-model runtime slot for ONNX WebGPU/WASM.

External provider calls require deployment secrets. On-device inference requires a licensed quantized ONNX model artifact at `apps/web/public/models/lyceum-int8.onnx`; the application does not fabricate model weights.
