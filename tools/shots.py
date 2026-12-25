"""Screenshots of the site. Usage: python3 -I tools/shots.py BASE OUTDIR [scheme] [reduced]"""
import sys, os
from playwright.sync_api import sync_playwright
base, out = sys.argv[1].rstrip('/'), sys.argv[2]
scheme = sys.argv[3] if len(sys.argv) > 3 else 'light'
reduced = 'reduce' if (len(sys.argv) > 4 and sys.argv[4] == 'reduced') else 'no-preference'
os.makedirs(out, exist_ok=True)
sizes = {'desktop': (1440, 900), 'laptop': (1280, 800), 'phone390': (390, 844), 'phone360': (360, 780)}
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, (w, h) in sizes.items():
        ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if w < 500 else 1, color_scheme=scheme, reduced_motion=reduced)
        pg = ctx.new_page()
        pg.goto(f'{base}/'); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(2200)
        tag = f'{name}-{scheme}' + ('-reduced' if reduced == 'reduce' else '')
        pg.screenshot(path=f'{out}/{tag}-fold.png')
        pg.screenshot(path=f'{out}/{tag}-full.png', full_page=True)
        ctx.close()
    b.close()
print('ok')
