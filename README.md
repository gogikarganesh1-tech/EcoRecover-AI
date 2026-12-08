# EcoRecover AI

[Try the live demo](https://gogikarganesh1-tech.github.io/EcoRecover-AI/)

EcoRecover AI is a demo that classifies everyday waste using simple material and condition rules. The dashboard shows analyzed weight, estimated recoverable weight, recovery rate, and past results.

## Try it

Enter 1 kg of clean, sorted plastic. The result should be **Recyclable**. Then enter 1 kg of mixed waste. The result should be **Disposable**, with a dashboard recovery rate of **50%** in a fresh browser workspace.

The image form previews a local photo. Your material and condition selections drive the result. The rules return Recoverable, Recyclable, Reusable, or Disposable, with an explanation and a next step. All recoverable, recyclable, and reusable items count at their entered weight. Entries and history are saved in the current browser.

## Run locally with Flask

Open the folder containing `app.py` in VS Code. In a Windows PowerShell terminal, run each line.

```powershell
py -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
.\venv\Scripts\python.exe -m flask --app app run
```

Open the local address printed by Flask. Press Ctrl+C to stop the server.

## Host on GitHub Pages

The website files are in `docs/`. Choose the main branch and the `/docs` folder as the GitHub Pages publishing source. The browser runs the dashboard and recovery rules. Use Flask for local development.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Flask fails to start | Run the commands from the folder containing `app.py`. Use the same virtual environment Python to install Flask and start it. |
| The page is blank | Check that `docs/index.html` exists and open the Flask URL printed in the terminal. |
| CSS or JavaScript returns 404 | Keep the assets in `docs/static/css` and `docs/static/js`. In browser developer tools, reload and verify those requests return 200. |
| Analyze button does nothing or reports `analyzeWaste is not defined` | Fix the first JavaScript error in the browser console. Load `rules.js` before `script.js` and keep the submit listener on the form. |
