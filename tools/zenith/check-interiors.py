"""After npm run build, render fixed views or check an existing four-view tour sheet."""
from pathlib import Path
import os
import subprocess
import sys
import tempfile

from PIL import Image, ImageChops, ImageStat


def check(sheet):
    if sheet.size != (1088, 612):
        raise ValueError("Expected four 544x306 views")
    grey = sheet.convert("L")
    floor = grey.crop((24, 216, 163, 296))
    grain = ImageStat.Stat(ImageChops.difference(floor, ImageChops.offset(floor, 1, 0))).mean[0]
    # Old unsealed chip texture measured 16.5. Also reject a flat, missing material.
    if not 4 < grain < 14:
        raise ValueError(f"Terrazzo pixel contrast {grain:.1f}")
    stripe = ImageStat.Stat(grey.crop((77, 315, 125, 343))).mean[0]
    wall = ImageStat.Stat(grey.crop((64, 368, 143, 399))).mean[0]
    if wall < 20 or stripe > wall * .8:
        raise ValueError(f"Lost corridor paint contrast ({stripe:.1f} vs {wall:.1f})")
    # Keep the exit legible through the cool light from the collapse.
    red, green, blue = ImageStat.Stat(sheet.convert("RGB").crop((262, 416, 285, 424))).mean
    if green < 85 or green < max(red, blue) + 15:
        raise ValueError("Exit sign lost in corridor lighting")
    print(f"Terrazzo contrast {grain:.1f}, corridor stripe {stripe:.1f}, wall {wall:.1f}, exit green {green:.1f}")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as folder:
        path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(folder) / "rooms.png"
        if len(sys.argv) == 1:
            subprocess.run(["node", "tools/tour.mjs", str(path), "0,1.55,-6,180,-8",
                            "-2,1.55,3,-90,-10", "4,37.75,0,90,-5", "13.5,37.75,-2,155,-10"],
                           cwd=Path(__file__).resolve().parents[2], check=True,
                           env=dict(os.environ, MAP="zenith", SIZE="544x306", GFX="high", SCALE="1"))
        with Image.open(path) as sheet:
            check(sheet)
