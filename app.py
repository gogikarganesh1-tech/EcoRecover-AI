"""Serve the EcoRecover AI dashboard locally for development."""
from pathlib import Path

from flask import Flask, send_from_directory

site = Path(__file__).resolve().parent / "docs"
app = Flask(__name__, static_folder=site / "static", static_url_path="/static")


@app.get("/")
def dashboard():
    return send_from_directory(site, "index.html")
