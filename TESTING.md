# Verification for EcoRecover AI 3.0.0

## Reproduce

Start Flask as described in README. Install Playwright and Chromium in a test environment.

    node --test tests/rules.cjs
    python -m pip install playwright
    python -m playwright install chromium
    python smoke.py http://127.0.0.1:5000 /path/to/dataset-resized
    python tests/compatibility.py http://127.0.0.1:5000/

Use an extracted [TrashNet resized dataset](https://github.com/garythung/trashnet/tree/master/data). Omitting the dataset argument skips real-photo inference. The tests use isolated profiles and create temporary screenshots, a workbook, CSV and print report. CHROME_BIN can point to an installed Chromium.

## Local results

- Four Node tests passed, including every material and condition combination, invalid choices, special collection overrides and weighted totals.
- Emulated touch Chromium checked horizontal overflow across eight views at 320, 360, 375, 390, 393, 412, 430, 768, 1024, 1366 and 1920 CSS pixels. A separate language sweep used 320, 390, 768 and 1100 at each of three locales.
- Checked guest entries, profile isolation and encrypted reload, edit, confirmation, favorites, deletion and undo, date selection, chart totals, rate snapshots and invalid photo handling. Compatibility tests read v2-format guest and encrypted data. A simulated video stream passed capture, rotation, crop and track cleanup.
- Tested glass5.jpg online and paper10.jpg offline after the first model load. Verified offline reload at the scan deep link and manual saving. Fixed a fragment cache miss, overlapping mobile links and a review-dialog close race.
- Inspected the generated PDF and reopened the Excel workbook. Test entries totaled 3.5 kg with 2.5 kg potentially recoverable and ₹30 from a user-provided rate.
- One local mobile Lighthouse 12.8.2 development run scored 98 performance, 100 accessibility, 100 best practices and 100 SEO before the final formatting and calendar changes. This does not measure hosted latency, inference time or the performance of physical devices.

## Model card

training/train.py reconstructs the bundled MobileNet backbone in ONNX Runtime and fits L2-regularized logistic regression on normalized 1024-dimensional features. Install numpy, pillow, onnx, onnxruntime and scikit-learn to retrain, then run from the repository root.

    python training/train.py /path/to/dataset-resized

Exact duplicate decoded images were removed. Of 2,524 remaining images, 2,022 were used for fitting. File numbers divisible by five were held out within each material. No test images were used for fitting. See training/results.txt.

Top-1 matches were 443/502 (88.2%). At a score threshold of 0.70, 392 of 414 retained predictions matched. This measures the offline six-class head, before UI safeguards. The earlier ImageNet keyword mapping matched 47 of the 502 including its combined paper/cardboard class, counting abstentions as misses. This is a coverage-sensitive comparison, not the accuracy of the old model on the cases it answered.

TrashNet photos are mostly isolated items. Similar objects can appear in both splits. Scores are not calibrated probabilities of safe handling. Per-class recall ranged from 59.3% for trash to 96.3% for cardboard. Mixed scenes, hazardous items and unfamiliar objects may score incorrectly. A separate object heuristic can suggest organic material. Low scores and some unsupported objects fall back to manual selection. Browser resizing and backend differences can affect scores. There is no independent field validation.

## Remaining checks and scope

Real camera hardware, iOS Safari, Samsung Internet, Edge, Firefox, external map availability, voice service, supported barcode readers and cloud authentication require separate checks. No configured cloud project, live price feed, automatic background sync, instant reminders, generative assistant or multi-object detection. The app works one photo at a time in a batch. Profiles use browser storage limits. Backups can be used for transfer before clearing site data.
