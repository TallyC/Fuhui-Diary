#!/bin/sh
# Run from this directory after npm install --ignore-scripts.
set -eu
O=../ocr-paddle-v1
mkdir -p "$O/assets" "$O/ort"
./node_modules/.bin/esbuild sdk-entry.mjs --bundle --format=esm --platform=browser --target=es2022 --minify --outfile="$O/sdk.mjs" --external:fs --external:path --external:crypto
cp node_modules/@paddleocr/paddleocr-js/dist/assets/worker-entry-C9UNuyOJ.js "$O/assets/"
cp node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.jsep.mjs node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.jsep.wasm "$O/ort/"
# Official model packages: download only public model assets, no user photos.
B=https://paddle-model-ecology.bj.bcebos.com/paddlex/official_inference_model/paddle3.0.0
curl -fL "$B/PP-OCRv5_mobile_det_onnx_infer.tar" -o "$O/det.tar"
curl -fL "$B/PP-OCRv5_mobile_rec_onnx_infer.tar" -o "$O/rec.tar"
