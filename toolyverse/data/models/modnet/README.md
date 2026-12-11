# MODNet portrait matting model

Used by the Background Remover (`/remove-background`). The browser runs it with onnxruntime-web; nothing is uploaded.

- **Model:** MODNet: Trimap-Free Portrait Matting in Real Time, by Zhanghan Ke, Jiayu Sun, Kaican Li, Qiong Yan and Rynson W.H. Lau (AAAI 2022). https://github.com/ZHKKKe/MODNet
- **This file:** `model_quantized.onnx`, the 8-bit quantized ONNX conversion published by Xenova at https://huggingface.co/Xenova/modnet (`onnx/model_quantized.onnx`, 6,632,188 bytes, SHA-256 starting `92e49898c3e05a6d`), downloaded on 10 December 2026. Not changed.
- **Licence:** Apache License 2.0 (`LICENSE.txt`), as stated by the MODNet repository for its code and models, and by the Hugging Face repository.
- **Input:** `input`, float32 [1, 3, H, W], RGB scaled to -1..1 ((value / 255 - 0.5) / 0.5), H and W multiples of 32, the shorter side about 512.
- **Output:** `output`, float32 [1, 1, H, W], the alpha matte from 0 (background) to 1 (person).

`scripts/copy-assets.mjs` copies the model and its licence to `public/models/` before `dev` and `build`.
