"""Prepare the two Poster tab assets from an approved one-page PDF."""

import argparse
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

ANALYSIS_DIR = Path(__file__).resolve().parent / "analysis"
PDF_NAME = "Behavioral-Grounding.pdf"
SVG_NAME = "poster.svg"
POSTER_SIZE = (3456, 2592)  # Points. Matches the Poster viewer's 48 × 36 inch canvas.


def prepare_assets(source):
    with tempfile.TemporaryDirectory(prefix=".poster-", dir=ANALYSIS_DIR) as folder:
        staging = Path(folder)
        pdf = staging / PDF_NAME
        svg = staging / SVG_NAME
        shutil.copyfile(source, pdf)
        info = subprocess.check_output(["pdfinfo", str(pdf)], text=True)
        pages = re.search(r"^Pages:\s+(\d+)", info, re.MULTILINE)
        size = re.search(r"^Page size:\s+([\d.]+) x ([\d.]+) pts", info, re.MULTILINE)
        if not pages or pages[1] != "1" or not size or tuple(map(float, size.groups())) != POSTER_SIZE:
            raise ValueError("Use a one-page 48 × 36 inch PDF for the Poster viewer.")

        subprocess.run(["pdftocairo", "-svg", str(pdf), str(svg)], check=True)
        if not svg.is_file() or not svg.stat().st_size:
            raise ValueError("Poster conversion produced an empty SVG.")

        pdf.replace(ANALYSIS_DIR / PDF_NAME)
        svg.replace(ANALYSIS_DIR / SVG_NAME)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pdf", type=Path, help="The approved poster PDF.")
    args = parser.parse_args()
    try:
        prepare_assets(args.pdf)
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        parser.exit(1, f"Poster update failed: {error}\n")
    print(f"Updated analysis/{PDF_NAME} and analysis/{SVG_NAME}.")


if __name__ == "__main__":
    main()
