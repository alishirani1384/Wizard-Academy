"""Native desktop window launcher backed by pywebview (Edge WebView2 on Windows)."""

from __future__ import annotations

import os
from pathlib import Path

from .desktop_api import DesktopAPI

DIST_INDEX = Path(__file__).resolve().parent.parent / "frontend" / "dist" / "index.html"


def run_desktop_app(load_sample: bool = True, dev_mode: bool = False) -> None:
    """Launch the React/Tailwind/D3/ECharts RTL Persian desktop app inside pywebview."""
    import webview  # type: ignore[import-not-found]

    api = DesktopAPI(load_sample=load_sample)

    if dev_mode or os.environ.get("WIZARD_DEV", "").lower() in ("1", "true"):
        url = os.environ.get("WIZARD_DEV_URL", "http://localhost:5173")
        debug = True
    else:
        if not DIST_INDEX.exists():
            raise FileNotFoundError(
                f"Frontend bundle not found at {DIST_INDEX}. "
                "Run 'pnpm install && pnpm run build' inside frontend/."
            )
        url = str(DIST_INDEX)
        debug = False

    window = webview.create_window(
        title="آکادمی جادوگری — درخت قرمز-سیاه",
        url=url,
        js_api=api,
        width=1360,
        height=860,
        min_size=(1060, 700),
        background_color="#FAF8F4",
        text_select=True,
    )
    api.attach_window(window)
    webview.start(debug=debug, http_server=not dev_mode)
