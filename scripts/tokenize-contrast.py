#!/usr/bin/env python3
"""
Second pass after tokenize-colours.py: a grey that colours words or lines keeps its contrast in light. Its light value
is the near-black, at the strength that reads against the light card as strongly as the dark value read against the
dark card.

Usage: python3 scripts/tokenize-contrast.py <file.css> ...
"""
import re
import sys

WORDS = {'color', 'fill', 'stroke', 'caret-color', '-webkit-text-fill-color', 'text-decoration-color', 'border-color',
         'outline-color', 'border', 'border-top', 'border-bottom', 'border-left', 'border-right', 'outline', 'column-rule'}
FLIP = re.compile(r'color-mix\(in srgb, (rgba?\([^)]*\)|#[0-9a-fA-F]{3,8}), (rgba?\([^)]*\)|#[0-9a-fA-F]{3,8}) calc\(var\(--kit-flip\) \* 100%\)\)')
DECL = re.compile(r'(?<![\w-])(-?[a-zA-Z][\w-]*)(\s*:\s*)([^;{}]+?)(\s*;)', re.S)
DARK_CARD, LIGHT_CARD = 0x1b, 0xf7


def rgba(text):
    if text.startswith('#'):
        h = text[1:]
        if len(h) in (3, 4):
            h = ''.join(c * 2 for c in h)
        return [int(h[i:i + 2], 16) for i in (0, 2, 4)] + [int(h[6:8], 16) / 255 if len(h) == 8 else 1.0]
    n = [float(x) for x in re.findall(r'[\d.]+', text)]
    return n[:3] + [n[3] if len(n) > 3 else 1.0]


def lum(v):
    c = v / 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def contrast(a, b):
    la, lb = sorted((lum(a), lum(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def light_for(dark):
    r, g, b, a = dark
    if not (r == g == b):
        return None
    seen = r * a + DARK_CARD * (1 - a)
    want = contrast(seen, DARK_CARD)
    # Near black at the strength that gives the same contrast on the light card.
    best = 1.0
    for step in range(1, 101):
        s = step / 100
        if contrast(LIGHT_CARD * (1 - s), LIGHT_CARD) >= want:
            best = s
            break
    return f'rgba(0, 0, 0, {best:g})' if best < 1 else '#000000'


def fix_value(prop, value):
    if prop not in WORDS:
        return value
    def one(m):
        light = light_for(rgba(m.group(1)))
        return m.group(0) if light is None else f'color-mix(in srgb, {m.group(1)}, {light} calc(var(--kit-flip) * 100%))'
    return FLIP.sub(one, value)


for path in sys.argv[1:]:
    css = open(path).read()
    new = DECL.sub(lambda m: m.group(1) + m.group(2) + fix_value(m.group(1).lower(), m.group(3)) + m.group(4), css)
    if new != css:
        open(path, 'w').write(new)
        print('changed', path)
