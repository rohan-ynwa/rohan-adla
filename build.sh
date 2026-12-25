#!/bin/sh
# Recia's licence allows self-hosting but not redistribution, so the font isn't in this repository.
# This downloads it from Fontshare and checks it is the expected file.
set -e
OUT=assets/fonts/recia-var.woff2
SUM=1138dcafdc74921a61cea2618ee14ea8eb03a3acc91f47f5b33b67b9cb6c1530
curl -fsSL --retry 3 -o "$OUT.tmp" https://cdn.fontshare.com/wf/QBY2446VXAT2DZLD7GHWW6KRNM5ABXOT/EECPSK5XOVM4KEA67D34T7ONY32JIE4I/B65RVEVO2M5DMTKJFTCGLNK4PU3C6VAZ.woff2
GOT=$( (sha256sum "$OUT.tmp" 2>/dev/null || shasum -a 256 "$OUT.tmp") | cut -d' ' -f1)
[ "$GOT" = "$SUM" ] || { echo "Recia download does not match" >&2; rm -f "$OUT.tmp"; exit 1; }
mv "$OUT.tmp" "$OUT"
