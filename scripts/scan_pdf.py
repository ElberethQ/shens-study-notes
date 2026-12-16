#!/usr/bin/env python3
"""Render scanned PDF pages to PNG and report text-layer status.

Usage:
  python scan_pdf.py <pdf> <outdir> [--dpi 180] [--pages 1-3]

Designed for scanned handouts where generic PDF text extraction tools crash
or return nothing. Requires PyMuPDF (`pip install pymupdf` if missing).
"""
import argparse
import os
import sys

def parse_pages(spec, total):
    if not spec:
        return list(range(total))
    out = set()
    for chunk in spec.split(","):
        chunk = chunk.strip()
        if "-" in chunk:
            a, b = chunk.split("-", 1)
            for i in range(int(a), int(b) + 1):
                if 1 <= i <= total:
                    out.add(i - 1)
        elif chunk.isdigit():
            i = int(chunk)
            if 1 <= i <= total:
                out.add(i - 1)
    return sorted(out)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("pdf")
    ap.add_argument("outdir")
    ap.add_argument("--dpi", type=int, default=180)
    ap.add_argument("--pages", default="")
    args = ap.parse_args()

    try:
        import pymupdf
    except ImportError:
        print("PyMuPDF missing. Install with: python -m pip install pymupdf", file=sys.stderr)
        return 2

    doc = pymupdf.open(args.pdf)
    os.makedirs(args.outdir, exist_ok=True)
    chosen = parse_pages(args.pages, doc.page_count)
    zoom = args.dpi / 72.0
    print("pages:", doc.page_count, " rendering:", [i + 1 for i in chosen])

    for i in chosen:
        page = doc[i]
        text = page.get_text("text") or ""
        imgs = page.get_images(full=True)
        pix = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), alpha=False)
        out = os.path.join(args.outdir, "page-%02d.png" % (i + 1))
        pix.save(out)
        print("page %d: text_chars=%d images=%d -> %s (%dx%d)" %
              (i + 1, len(text.strip()), len(imgs), out, pix.width, pix.height))

    print("\nTip: if text_chars is ~0 the page is scanned; read the PNG visually.")
    return 0

if __name__ == "__main__":
    sys.exit(main())
