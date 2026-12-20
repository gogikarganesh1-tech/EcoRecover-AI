# EcoRecover AI

[Open EcoRecover AI](https://gogikarganesh1-tech.github.io/EcoRecover-AI/) · [Releases](https://github.com/gogikarganesh1-tech/EcoRecover-AI/releases)

Run in Windows from the extracted folder with Python installed.

    py -m pip install -r requirements.txt
    py -m flask --app app run

Open http://127.0.0.1:5000/ or open docs/index.html directly in Chrome. Use localhost or HTTPS for profiles. The model loads on demand when you select a photo. Storage is specific to the browser and origin. Guest history from the previous version uses the same key. Profiles use local encrypted storage, with no cloud sync or recovery. Sign out before leaving a shared device. Use one tab at a time.

## Release notes
- On-device MobileNet v1 image recognition and optional material suggestions. A general ImageNet object classifier can misidentify objects and cannot verify their material. Only selected labels above a 0.40 score offer a suggestion. Confirm manually. JPG, PNG and WebP up to 5 MB. Phone camera availability depends on browser support.
- Existing classification rules, material chart, delete with confirmation, browser print to PDF, system dark theme and external Maps search. Scrap and CO2e figures are illustrative assumptions, not local quotes or measured savings. Recovery rate means share potentially recoverable by weight.
- Test with clean plastic and mixed waste, 1 kg each. Expect 50%. Delete mixed waste and expect 100%. Check that a new local profile starts empty and signing out restores guest history.

## Third party
docs/static/js/model.js and weights-*.js bundles TensorFlow.js 4.22.0 (Copyright 2024 Google LLC), ImageNet label mapping extracted from @tensorflow-models/mobilenet 2.1.1 (Copyright 2023 Google LLC), and MobileNet v1 1.0 224 weights from https://storage.googleapis.com/tfjs-models/tfjs/mobilenet_v1_1.0_224/model.json. The weights are repackaged as base64 with a custom CPU inference wrapper. See LICENSE-Apache-2.0.txt.
Run smoke.py with the local URL as its argument from a temporary directory with Playwright and Chromium installed. It writes screenshots and a PDF.
