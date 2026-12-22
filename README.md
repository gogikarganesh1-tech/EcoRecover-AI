# EcoRecover AI

[Open EcoRecover AI](https://gogikarganesh1-tech.github.io/EcoRecover-AI/) · [Releases](https://github.com/gogikarganesh1-tech/EcoRecover-AI/releases) · [Mobile view](screenshots/mobile.png) · [Test report](TESTING.md)

Identify one item, review its material and condition, then decide where it belongs. The app runs on GitHub Pages or locally with Flask. Guest mode, local profiles, photo classification and exports need no account with an external service.

![Desktop dashboard with scan and manual entry actions](screenshots/desktop.png)

## Start in a browser

1. Open **Scan** and choose a photo, take a picture or use **Manual entry**. Use one well-lit item on a plain background. Confirm or correct the suggestion. The camera cannot measure weight.
2. Enter the weight in grams or kilograms, select a condition, review the route and save. For a batch, review each item separately.
3. Open **History** when you actually reuse, recycle or recover the item. Confirm it there. **Insights** keeps projections separate from reported recovery.
4. Use **Scrap calculator** to enter dated local prices or documented factors. New eligible entries snapshot the values. A dash means no estimate. Entries are never worth cash in this app.
5. Use **Profile** for language, appearance, backups, installation, weekly targets and collection reminders. Reminders appear inside the app and can be exported to your calendar.

### Windows development

    py -m venv .venv
    .venv\Scripts\python -m pip install -r requirements.txt
    .venv\Scripts\python -m flask --app app run

Open http://127.0.0.1:5000/ on the same computer. On a phone use the HTTPS Pages link. Camera, service workers and encrypted profiles require a secure context. Opening the HTML directly from disk is unsupported. For Pages, publish main from /docs and keep relative asset URLs.

## Data and privacy

Guest history lives in localStorage. Local profiles use the v2 PBKDF2 and AES-GCM format. Existing browser data remains associated with its original browser and origin. There is no local password recovery. Clear site storage only after backing up. JSON backups and reports are readable files and may include private notes. Close other tabs before editing or restoring. Storage conflicts stop writes. Confirmation dates are recorded by the user and are not independently verified.

Photos are downscaled and processed on the device. Saved records include the selected material, condition, weight, optional notes, result, a duplicate-detection fingerprint for photos and any accepted model metadata. The app does not store the photo. First use downloads approximately 24 MB. An installed service worker caches the shell and requested model files, subject to browser eviction. Refresh online and rescan if caching was interrupted. External maps, voice recognition and cloud features may require internet.

Search sends a place to OpenStreetMap Nominatim or uses permission-based approximate coordinates. Overpass queries recycling locations within 10 km. The nearest 15 returned matches are shown from at most 60 results. Availability and completeness vary. Distance is approximate. Check with the collector before travel. [OpenStreetMap attribution](https://www.openstreetmap.org/copyright). Public endpoints are for modest use. Configure a dedicated provider before scaling. No background location collection.

## Architecture

- app.py serves docs/ and the root manifest and worker. The static build needs no Python server on Pages.
- static/js/script.js controls hash navigation, views and interactions. words.js supplies English, Telugu and Hindi labels. rules.js classifies 22 material choices and keeps mass in integer grams. store.js validates imported records and protects existing workspaces.
- scanner.js handles local image validation, camera lifecycle and review. worker.js runs TensorFlow.js in a dedicated worker with WebAssembly and CPU fallback. model.js and ten shards provide MobileNet v1 features. classifier.json is the trained six-class head. See [methodology](TESTING.md).
- tools.js provides the search-based offline guide, map, factor calculator, PDF print layout and spreadsheet exports. The guide uses keywords and material rules. It does not send questions to a chatbot.
- sw.js maintains a cache scoped to the site path. Change the cache release identifier with each new deployment. Update the app from the offered prompt.

## Factors and safety

Potential recovery rate = eligible mass / analyzed mass. Reuse, recycling and recoverable material count as eligible. Special collection and disposable categories do not. Confirmations are counted separately. Streaks count unique confirmation dates. No duplicate-day points.

The optional CO₂e estimate compares national average US landfill and recycling factors in [EPA WARM v13](https://archive.epa.gov/epawaste/conserve/tools/warm/Warm_Form.html). Differences in metric tonnes CO₂e per short ton are 9.15 for aluminium cans, 1.85 for steel cans, 0.32 for glass and 1.17 for PET. Divide by 0.90718474 and multiply by kg. These are historical US scenario estimates, not measured Indian savings. General plastic or metal entries receive no automatic factor. Totals include only covered entries. Prices, litres and kWh per kg must be supplied with a source.

Always follow local collection rules. Never rely on an image to identify hazardous materials. Choose the special category manually for batteries, broken glass, electronics, medical or hazardous materials. See [EPA battery guidance](https://www.epa.gov/recycle/used-lithium-ion-batteries) and [CPCB battery portal](https://eprbattery.cpcb.gov.in/).

## Optional cloud configuration

Cloud is disabled on the public build. To enable in a separate deployment create a dedicated Supabase project, run cloud.sql, enable verified email and optionally Google OAuth, and allow the exact deployment URL including its trailing slash. Set only the public project URL and publishable key in cloud.js. Never put a service role key in this repository. Validate row isolation using two test users before enabling real data.

Cloud transfer is explicit. Sign in to a local profile and a cloud account. Upload overwrites the encrypted snapshot. Restore into a local profile using the original profile password. Export first. No automatic merging, background sync or password recovery for encrypted snapshots. Email password reset changes the cloud credential only. Open Cloud sync again after an OAuth or email redirect. The account deletion function deletes the signed-in user in the dedicated project.

## Credits

[TrashNet](https://github.com/garythung/trashnet) by Gary Thung and Mindy Yang, MIT, license in training/. TensorFlow.js and WASM 4.22.0, MobileNet v1 1.0 224 from [TensorFlow model storage](https://storage.googleapis.com/tfjs-models/tfjs/mobilenet_v1_1.0_224/model.json) and ImageNet labels from @tensorflow-models/mobilenet 2.1.1 are bundled with an adapted inference wrapper. See LICENSE-Apache-2.0.txt. Lucide 0.468.0, Leaflet 1.9.4, fflate 0.8.2 and Supabase JS 2.49.8 licenses are included under static/vendor in docs. The landscape is original generated artwork.
