"""Render the OG image and favicon PNGs with Playwright.
Usage (site served at BASE): python3 -I tools/make-images.py http://localhost:3141
"""
import sys, pathlib
from playwright.sync_api import sync_playwright

base = sys.argv[1].rstrip('/')
out = pathlib.Path(__file__).resolve().parent.parent / 'assets' / 'img'
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1200, 'height': 630}, color_scheme='light', reduced_motion='reduce')
    pg.goto(base + '/tools/og.html'); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(300)
    pg.screenshot(path=str(out / 'og.png'))
    for name, size in [('favicon-32.png', 32), ('apple-touch-icon.png', 180), ('icon-192.png', 192), ('icon-512.png', 512)]:
        pg = b.new_page(viewport={'width': size, 'height': size}, color_scheme='light')
        back = '#f6fafe' if size > 32 else 'transparent'  # phones turn clear corners black
        pg.set_content(f'<html><body style="margin:0;background:{back}"><img src="{base}/assets/img/favicon.svg" width="{size}" height="{size}" style="display:block"></body></html>')
        pg.wait_for_timeout(150)
        pg.screenshot(path=str(out / name), omit_background=True)
    b.close()
print('wrote', sorted(x.name for x in out.iterdir()))
