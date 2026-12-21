# Verification for EcoRecover AI 4.0.0

## Reproduce

Start Flask as described in README. Install Playwright and Chromium in a test environment.

    node --test tests/rules.cjs
    python -m pip install playwright
    python -m playwright install chromium webkit
    python smoke.py http://127.0.0.1:5000 /path/to/dataset-resized
    python tests/compatibility.py http://127.0.0.1:5000/
    python tests/scenes.py http://127.0.0.1:5000/
    python tests/webkit.py http://127.0.0.1:5000/ /path/to/dataset-resized

Use an extracted [TrashNet resized dataset](https://github.com/garythung/trashnet/tree/master/data). Omitting the dataset argument skips real-photo inference. The tests use isolated profiles and create temporary screenshots, a workbook, CSV and print report. CHROME_BIN and WEBKIT_BIN can point to installed Playwright browser executables. The scene suite needs WebGL 2, including software WebGL on a headless test host.

## Local results

- All four Node rule tests passed, including material and condition combinations, special collection, invalid choices and mass-weighted totals.
- Touch Chromium checked all ten views for page overflow at 320, 360, 375, 390, 393, 412, 414, 430, 768, 1024, 1366 and 1920 CSS pixels in 2D. A separate sweep included English, Telugu and Hindi at 320, 390, 768 and 1100 pixels.
- WebKit 26.5 with iPhone emulation rendered the island, handled gram conversion and recovery confirmation, updated the garden and recognized glass5.jpg. Ten views fit at 320, 390, 430, 844 landscape and 768 pixels.
- The WebGL suite checked touch drag and two-finger zoom by comparing still renders. It covered scene changes, orientation, all six journey stages and twelve material objects, review, 1.234 kg to 1234 g and back, confirmation and undo, graphics choices, reduced motion, offline rendering and a simulated missing WebGL context.
- Checked edits, deletion and undo, favorites, rate snapshots, export generation, profile isolation, calendar, v2 guest and encrypted migrations, and simulated camera capture, rotation, crop and track cleanup.
- Chromium recognized glass5.jpg online and paper10.jpg after an offline reload. An additional in-place test populated v3.0.0 with a 1.4 kg entry and a cached model, accepted the worker update, disconnected and verified both the entry and paper recognition in v4.0.0.
- One local Lighthouse 12.8.2 mobile run on the automatic, on-demand graphics path scored 93 performance, 100 accessibility, 100 best practices and 100 SEO. This is a development-server observation before final formatting and intro styling. It does not measure active 3D frame rate, hosted latency or physical phone performance.

## Model card

training/train.py reconstructs the bundled MobileNet backbone in ONNX Runtime and fits L2-regularized logistic regression on normalized 1024-dimensional features. Install numpy, pillow, onnx, onnxruntime and scikit-learn to retrain, then run from the repository root.

    python training/train.py /path/to/dataset-resized

Exact duplicate decoded images were removed. Of 2,524 remaining images, 2,022 were used for fitting. File numbers divisible by five were held out within each material. No test images were used for fitting. See training/results.txt.

Top-1 matches were 443/502 (88.2%). At a score threshold of 0.70, 392 of 414 retained predictions matched. This measures the offline six-class head, before UI safeguards. The earlier ImageNet keyword mapping matched 47 of the 502 including its combined paper/cardboard class, counting abstentions as misses. This is a coverage-sensitive comparison, not the accuracy of the old model on the cases it answered.

TrashNet photos are mostly isolated items. Similar objects can appear in both splits. Scores are not calibrated probabilities of safe handling. Per-class recall ranged from 59.3% for trash to 96.3% for cardboard. Mixed scenes, hazardous items and unfamiliar objects may score incorrectly. A separate object heuristic can suggest organic material. Low scores and some unsupported objects fall back to manual selection. Browser resizing and backend differences can affect scores. There is no independent field validation.

## Remaining checks and scope

Real camera hardware, iOS Safari, Samsung Internet, Edge, Firefox, external map availability, voice service, supported barcode readers and cloud authentication require separate checks. No configured cloud project, live price feed, automatic background sync, instant reminders, generative assistant or multi-object detection. The app works one photo at a time in a batch. Profiles use browser storage limits. Backups can be used for transfer before clearing site data.
