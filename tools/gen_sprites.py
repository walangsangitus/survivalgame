"""Generate original survival-game sprites with PIL.
Saved to C:/Users/muham/survival-game/game/assets/
Style: illustrative top-down, consistent line weight, transparent background,
flat color + highlight/shadow, no copied assets.
"""
from PIL import Image, ImageDraw
import os

OUT = "C:/Users/muham/survival-game/game/assets"
os.makedirs(OUT, exist_ok=True)

# Shared palette (matches render.js)
TRUNK = (125, 90, 63)
TRUNK_DARK = (86, 62, 43)
OAK_LEAF = (111, 168, 111)
OAK_LEAF_IN = (76, 116, 76)
OAK_LEAF_DARK = (58, 90, 58)
PINE_LEAF = (95, 138, 95)
PINE_LEAF_IN = (62, 94, 62)
PINE_LEAF_DARK = (46, 74, 58)
STONE = (160, 168, 176)
STONE_DARK = (114, 122, 126)
STONE_LIGHT = (200, 208, 216)
OUTLINE_DARK = (40, 32, 26, 200)
SHADOW = (0, 0, 0, 45)
WATER_DARK = (46, 74, 110)
SAND = (179, 154, 112)
PLAYER_SKIN = (224, 176, 144)
PLAYER_HAIR = (62, 39, 35)
PLAYER_JACKET = (176, 141, 110)
PLAYER_JACKET_DARK = (90, 74, 58)
PLAYER_PANTS = (74, 58, 50)
PLAYER_BOOTS = (42, 34, 34)
FIRE_LOG = (74, 50, 34)
FIRE_LOG_DARK = (58, 34, 18)
FLAME_BRIGHT = (255, 213, 79)
FLAME_MID = (255, 183, 77)
FLAME_DARK = (255, 120, 0)
OUTLINE = (0, 0, 0, 160)


def new_canvas(size):
    return Image.new("RGBA", size, (0, 0, 0, 0))


def save(img, name):
    img.save(os.path.join(OUT, name), "PNG")
    print("saved", name, img.size)


def outline_path(draw, path, color=OUTLINE, width=2):
    draw.line(path, fill=color, width=width, joint="curve")


# ---------------------------------------------------------------------------
# OAK TREE: thick trunk, round canopy with branches
# ---------------------------------------------------------------------------
def make_oak():
    W, H = 64, 70
    img = new_canvas((W, H))
    d = ImageDraw.Draw(img)
    cx, cy = W // 2, H - 8

    # contact shadow (baked in sprite, base only)
    d.ellipse([cx - 18, cy + 2, cx + 18, cy + 10], fill=SHADOW)

    # trunk: thicker, leans slightly, enters canopy
    trunk_w = 14
    trunk_h = 30
    d.rectangle([cx - trunk_w // 2, cy - trunk_h, cx + trunk_w // 2, cy],
                fill=TRUNK, outline=OUTLINE_DARK, width=2)
    d.line([cx - 4, cy - 28, cx - 2, cy - 8], fill=TRUNK_DARK, width=2)
    d.line([cx + 2, cy - 26, cx + 4, cy - 10], fill=TRUNK_DARK, width=2)
    # roots at base
    d.line([cx - trunk_w // 2, cy, cx - trunk_w // 2 - 8, cy + 6], fill=TRUNK, width=4)
    d.line([cx + trunk_w // 2, cy, cx + trunk_w // 2 + 8, cy + 6], fill=TRUNK, width=4)
    d.line([cx - 3, cy, cx + 3, cy + 5], fill=TRUNK, width=4)

    # branches entering canopy (trunk goes up into foliage)
    d.line([cx - trunk_w // 2, cy - trunk_h + 6, cx - 16, cy - trunk_h + 2],
           fill=TRUNK, width=4)
    d.line([cx + trunk_w // 2, cy - trunk_h + 6, cx + 16, cy - trunk_h + 2],
           fill=TRUNK, width=4)
    d.line([cx - 16, cy - trunk_h + 2, cx - 22, cy - trunk_h - 6], fill=TRUNK, width=3)
    d.line([cx + 16, cy - trunk_h + 2, cx + 22, cy - trunk_h - 6], fill=TRUNK, width=3)

    # canopy: dense overlapping leaf masses, darker inside, irregular silhouette
    masses = [
        (cx - 12, cy - trunk_h - 18, 20),
        (cx + 10, cy - trunk_h - 14, 18),
        (cx - 4, cy - trunk_h - 26, 17),
        (cx + 4, cy - trunk_h - 32, 15),
        (cx - 8, cy - trunk_h - 8, 14),
        (cx + 8, cy - trunk_h - 6, 13),
    ]
    for mx, my, r in masses:
        # inner darker mass first
        d.ellipse([mx - r + 2, my - r + 2, mx + r - 2, my + r - 2], fill=OAK_LEAF_IN)
        # outer mass
        d.ellipse([mx - r, my - r, mx + r, my + r], fill=OAK_LEAF, outline=OAK_LEAF_DARK, width=2)

    save(img, "spr_tree_oak.png")

# ---------------------------------------------------------------------------
# PINE TREE: tall thin trunk, tiered branches NOT symmetric, wider silhouette
# ---------------------------------------------------------------------------
def make_pine():
    W, H = 52, 72
    img = new_canvas((W, H))
    d = ImageDraw.Draw(img)
    cx, cy = W // 2, H - 8

    # contact shadow
    d.ellipse([cx - 14, cy + 2, cx + 14, cy + 10], fill=SHADOW)

    # trunk (slightly curved)
    trunk_w = 10
    trunk_h = 38
    d.rectangle([cx - trunk_w // 2, cy - trunk_h, cx + trunk_w // 2, cy],
                fill=TRUNK, outline=OUTLINE_DARK, width=2)
    d.line([cx - 3, cy - 34, cx, cy - 12], fill=TRUNK_DARK, width=2)

    # tiered foliage: asymmetric, wider tiers, layered so each tier overlaps
    tiers = [
        (18, 0, -4),
        (16, 16, 6),
        (14, 32, -3),
        (12, 48, 5),
        (10, 62, -2),
    ]
    for r, dy, dx_off in tiers:
        ty = cy - trunk_h - 8 - dy
        mx = cx + dx_off
        # asymmetric polygon: wider on one side per tier
        points = [
            (mx - int(r * 0.8), ty - int(r * 0.5)),
            (mx + int(r * 1.0), ty - int(r * 0.2)),
            (mx + int(r * 0.6), ty + int(r * 0.5)),
            (mx - int(r * 0.5), ty + int(r * 0.7)),
            (mx - int(r * 0.9), ty + int(r * 0.3)),
        ]
        d.polygon(points, fill=PINE_LEAF_IN)
        d.polygon(points, fill=PINE_LEAF, outline=PINE_LEAF_DARK, width=2)
        # inner darker core for depth
        d.polygon([
            (mx - int(r * 0.4), ty - int(r * 0.2)),
            (mx + int(r * 0.5), ty + int(r * 0.1)),
            (mx - int(r * 0.4), ty + int(r * 0.3)),
            (mx - int(r * 0.5), ty - int(r * 0.3)),
        ], fill=PINE_LEAF_DARK)

    save(img, "spr_tree_pine.png")

# ---------------------------------------------------------------------------
# FIELD STONE: flat organic rock on ground
# ---------------------------------------------------------------------------
def make_stone():
    W, H = 34, 22
    img = new_canvas((W, H))
    d = ImageDraw.Draw(img)
    cx, cy = W // 2, H // 2 + 2
    r = 10

    # contact shadow (baked)
    d.ellipse([cx - r, cy + 5, cx + r, cy + 10], fill=SHADOW)

    # angular stone body: top-left lit, bottom-right dark
    points = [
        (cx + int(r * 0.2), cy - int(r * 0.9)),
        (cx + int(r * 1.0), cy - int(r * 0.2)),
        (cx + int(r * 0.7), cy + int(r * 0.5)),
        (cx - int(r * 0.1), cy + int(r * 0.9)),
        (cx - int(r * 0.9), cy + int(r * 0.3)),
        (cx - int(r * 0.6), cy - int(r * 0.6)),
    ]
    d.polygon(points, fill=STONE, outline=OUTLINE_DARK, width=2)
    d.line([points[0], points[1], points[2]], fill=STONE_LIGHT, width=3)
    d.line([points[3], points[4], points[5]], fill=STONE_DARK, width=2)

    save(img, "stone.png")

# ---------------------------------------------------------------------------
# PLAYER: humanoid with jacket, pants, boots, hair, facing right (walk frame 0)
# ---------------------------------------------------------------------------
def make_player(walk=0):
    W, H = 34, 40
    img = new_canvas((W, H))
    d = ImageDraw.Draw(img)
    cx, cy = W // 2, H - 6

    # contact shadow under feet
    d.ellipse([cx - 8, cy + 2, cx + 8, cy + 8], fill=(0, 0, 0, 45))

    import math
    bob = abs(math.sin((walk / 8) * math.pi * 2)) * 2 if walk > 0 else 0
    leg_swing = math.sin((walk / 8) * math.pi * 2) * 5 if walk > 0 else 0
    arm_swing = math.cos((walk / 8) * math.pi * 2) * 4 if walk > 0 else 0

    # legs (pants)
    d.rectangle([cx - 5, 11 - bob + leg_swing, cx - 1, 22 - bob + leg_swing],
                fill=PLAYER_PANTS)
    d.rectangle([cx, 11 - bob - leg_swing, cx + 4, 22 - bob - leg_swing],
                fill=PLAYER_PANTS)
    # boots
    d.rectangle([cx - 5, 22 - bob + leg_swing, cx, 26 - bob + leg_swing],
                fill=PLAYER_BOOTS)
    d.rectangle([cx, 22 - bob - leg_swing, cx + 4, 26 - bob - leg_swing],
                fill=PLAYER_BOOTS)

    # body (jacket)
    d.polygon([(cx - 9, -2), (cx - 9, 7), (cx - 4, 9), (cx + 4, 9),
               (cx + 9, 7), (cx + 9, -2)], fill=PLAYER_JACKET,
              outline=(90, 74, 58, 200), width=2)
    # collar
    d.polygon([(cx - 5, -2), (cx, -7), (cx + 5, -2)], fill=(141, 110, 79))

    # arms
    d.rectangle([cx - 12, 0 + arm_swing, cx - 6, 5 + arm_swing],
                fill=PLAYER_SKIN)
    d.rectangle([cx + 6, 0 - arm_swing, cx + 12, 5 - arm_swing],
                fill=PLAYER_SKIN)
    # hands
    d.rectangle([cx - 12, 4 + arm_swing, cx - 9, 7 + arm_swing], fill=PLAYER_JACKET_DARK)
    d.rectangle([cx + 9, 4 - arm_swing, cx + 12, 7 - arm_swing], fill=PLAYER_JACKET_DARK)

    # head
    d.ellipse([cx - 7, -14, cx + 7, -0], fill=PLAYER_SKIN)
    # hair (cap shape)
    d.pieslice([cx - 7, -15, cx + 7, -1], 180, 360, fill=PLAYER_HAIR)
    # eyes
    d.rectangle([cx + 1, -12, cx + 3, -11], fill=(0, 0, 0))
    d.rectangle([cx + 1, -10, cx + 3, -9], fill=(0, 0, 0))

    save(img, f"player_walk{walk}.png")

# ---------------------------------------------------------------------------
# CAMPFIRE: logs + flame (single frame, animation handled by render.js)
# ---------------------------------------------------------------------------
def make_campfire():
    W, H = 40, 36
    img = new_canvas((W, H))
    d = ImageDraw.Draw(img)
    cx, cy = W // 2, H - 6

    # contact shadow
    d.ellipse([cx - 14, cy + 4, cx + 14, cy + 10], fill=(0, 0, 0, 40))

    # logs
    d.rectangle([cx - 12, cy - 2, cx - 5, cy + 8], fill=FIRE_LOG,
                outline=(58, 34, 18, 200), width=2)
    d.rectangle([cx + 5, cy - 2, cx + 12, cy + 8], fill=FIRE_LOG,
                outline=(58, 34, 18, 200), width=2)
    d.rectangle([cx - 7, cy - 8, cx + 3, cy - 2], fill=(74, 50, 34),
                outline=(58, 34, 18, 200), width=2)

    # flame shape (static base; render.js can tint/animate)
    flame_points = [
        (cx, cy - 24),
        (cx - 10, cy - 16),
        (cx - 12, cy - 10),
        (cx - 3, cy - 12),
        (cx, cy - 16),
        (cx + 3, cy - 12),
        (cx + 12, cy - 10),
        (cx + 10, cy - 16),
        (cx, cy - 24),
    ]
    d.polygon(flame_points, fill=FLAME_BRIGHT, outline=(255, 120, 0, 200), width=2)
    # inner bright flame
    d.ellipse([cx - 4, cy - 22, cx + 4, cy - 14], fill=(255, 255, 255, 230))

    save(img, "campfire.png")

# ---------------------------------------------------------------------------
# RADIO: antenna device body (small)
# ---------------------------------------------------------------------------
def make_radio():
    W, H = 24, 24
    img = new_canvas((W, H))
    d = ImageDraw.Draw(img)
    cx = W // 2

    # body
    d.rectangle([2, 4, W - 2, H - 4], fill=(176, 64, 64), outline=(0, 0, 0, 200), width=2)
    # antenna mast
    d.line([cx, 4, cx, 0], fill=(199, 216, 199), width=3)
    d.ellipse([cx - 3, -4, cx + 3, 2], fill=(176, 64, 64))

    save(img, "radio.png")

# ---------------------------------------------------------------------------
# Make all
# ---------------------------------------------------------------------------
make_oak()
make_pine()
make_stone()
make_player(walk=0)
make_player(walk=1)
make_campfire()
make_radio()
print("All sprites done.")
