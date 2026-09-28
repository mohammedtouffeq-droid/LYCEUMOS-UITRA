# Lyceum on-device model slot

Place a licensed ONNX INT8/UINT8 educational model at `public/models/lyceum-int8.onnx` and set its tokenizer metadata in `manifest.json`. The runtime worker executes the model locally; it never sends prompts/audio to the network when local mode is selected. Model weights are intentionally not bundled because they are model-provider/licensing artifacts, not application source code.
