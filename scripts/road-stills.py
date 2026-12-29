"""Turns the pictures saved by road-stills.mjs into small WebP files. Needs Pillow. Usage: python3 scripts/road-stills.py [folder]"""
import glob, os, sys
from PIL import Image

os.makedirs("public/road", exist_ok=True)
for f in glob.glob((sys.argv[1] if len(sys.argv) > 1 else "road-stills") + "/*.png"):
    Image.open(f).convert("RGB").save("public/road/" + os.path.basename(f)[:-3] + "webp", quality=72, method=6)
