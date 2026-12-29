"""Entry point for the Wizard Academy Management System.

Usage:
    python main.py              Launch modern pywebview desktop UI (Persian RTL)
    python main.py --dev        Launch pywebview pointed at Vite dev server (5173)
    python main.py --empty      Start with an empty academy roster
    python main.py --benchmark  Run performance benchmark (100/1000/5000/10000)
"""

from __future__ import annotations

import argparse
import sys


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Wizard Academy Management System (Red-Black Tree)"
    )
    parser.add_argument(
        "--dev",
        action="store_true",
        help="Point pywebview at the Vite dev server (http://localhost:5173).",
    )
    parser.add_argument(
        "--benchmark",
        action="store_true",
        help="Run the performance benchmark suite and export CSV/JSON/SVG outputs.",
    )
    parser.add_argument(
        "--empty",
        action="store_true",
        help="Start with an empty academy instead of loading the sample roster.",
    )
    args = parser.parse_args(argv)

    if args.benchmark:
        from benchmark import run_and_export_benchmarks

        run_and_export_benchmarks()
        return 0

    from wizard_academy.desktop_app import run_desktop_app

    run_desktop_app(load_sample=not args.empty, dev_mode=args.dev)
    return 0


if __name__ == "__main__":
    sys.exit(main())
