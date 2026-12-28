# 高精度本機 OCR 候選公開元件來源與授權

- PaddleOCR.js 0.4.2，PaddlePaddle Authors，Apache-2.0。官方 browser SDK：<https://www.paddleocr.ai/latest/en/version3.x/inference_deployment/cross_platform/browser.html>；原始碼：<https://github.com/PaddlePaddle/PaddleOCR/tree/main/paddleocr-js>；npm：<https://www.npmjs.com/package/@paddleocr/paddleocr-js/v/0.4.2>。`sdk.mjs` 由原套件與相依套件打包；官方 worker 原檔未變更。
- PP-OCRv5_mobile_det / PP-OCRv5_mobile_rec 官方 ONNX 模型。兩原始 tar 內 README 均標註 `license: apache-2.0`，原檔未變更。下載網址由 0.4.2 官方 SDK 自帶模型目錄提供；可在 `paddle-src/build.sh` 重跑。辨識模型支援繁中：<https://www.paddleocr.ai/v3.3.0/en/version3.x/pipeline_usage/OCR.html>。
- ONNX Runtime Web 1.24.3（MIT，Microsoft Corporation），與官方 worker 打包版本一致，實際用 JSEP WASM；<https://github.com/microsoft/onnxruntime/blob/v1.24.3/LICENSE>。OpenCV.js 4.10.0-release.1（Apache-2.0），Clipper 6.4.2（Boost-1.0），js-yaml 4.3.3（MIT），及其他傳遞依賴之名稱、固定版本與套件包含的授權檔在 licenses/。本機原始 SDK 的授權和模型 README 均已確認，正式公開發佈前應再次完成第三方依賴、授權及行動瀏覽器確認。
- SHA256SUMS 列出本次候選二進位資源指紋。沒有內建任何 API 金鑰，沒有個人資料或測試照片。首次使用只從本站載入模型與程式，不將照片上傳任何供應商。
