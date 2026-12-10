#!/usr/bin/env python3
"""
One-off codemod: moves the colours written straight into part and site CSS onto kit tokens, so a theme is one set
of token values. Dark stays exactly as it was: every replacement resolves to the old value while the dark tokens
are in force.

  white at some strength     -> rgb(var(--kit-ink) / calc(a * var(--kit-ink-k)))
  #d6d6d6 at some strength   -> rgb(var(--kit-mist) / calc(a * var(--kit-ink-k)))
  black in a shadow          -> rgb(var(--kit-shade) / calc(a * var(--kit-shade-k)))
  white lighting a key's top -> rgb(var(--kit-glint) / calc(a * var(--kit-glint-k)))
  the kit's own values       -> var(--kit-text), var(--kit-surface), ...
  any other grey or colour   -> color-mix(in srgb, <dark>, <light> calc(var(--kit-flip) * 100%))

Usage: python3 scripts/tokenize-colours.py <file.css> ...
"""
import re
import sys

KIT_HEX = {
    'f2f2f2': 'var(--kit-text)',
    '1b1b1b': 'var(--kit-surface)',
    '0c0c0c': 'var(--kit-float)',
    '212121': 'var(--kit-raised)',
    'ececec': 'var(--kit-main)',
    'd2d2d2': 'var(--kit-main-hover)',
    '6ee7a0': 'var(--kit-green)',
    'f5b544': 'var(--kit-amber)',
    'ff8a7e': 'var(--kit-red)',
}
WORD_PROPS = {'color', 'fill', 'stroke', 'caret-color', '-webkit-text-fill-color', 'text-decoration-color'}
COLOUR = re.compile(r'rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+%?))?\s*\)|#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b')
DECL = re.compile(r'(?<![\w-])(--[\w-]+|-?[a-zA-Z][\w-]*)(\s*:\s*)([^;{}]+?)(\s*;)', re.S)
SHADOW_LIKE = re.compile(r'^\s*(inset\s+)?-?[\d.]+(px)?\s+-?[\d.]+(px)?\b')


def num(text):
    return float(text[:-1]) / 100 if text.endswith('%') else float(text)


def fmt(a):
    s = f'{a:.3f}'.rstrip('0').rstrip('.')
    return s if s else '0'


def parse(m):
    if m.group(5):
        h = m.group(5)
        if len(h) in (3, 4):
            h = ''.join(c * 2 for c in h)
        r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
        a = int(h[6:8], 16) / 255 if len(h) == 8 else 1.0
        return r, g, b, a, h[:6].lower() if len(h) == 6 else None
    r, g, b = int(m.group(1)), int(m.group(2)), int(m.group(3))
    a = num(m.group(4)) if m.group(4) else 1.0
    return r, g, b, a, None


def channel(var, k, a):
    if a >= 1:
        return f'rgb(var({var}))'
    return f'rgb(var({var}) / calc({fmt(a)} * var({k})))'


def flip(dark, light):
    return f'color-mix(in srgb, {dark}, {light} calc(var(--kit-flip) * 100%))'


def light_of(r, g, b, a):
    """The colour's place in the light theme: greys turn over, colours darken to read on white."""
    if r == g == b:
        v = 255 - r
        a2 = min(1.0, a * 1.15)
        return f'rgba({v}, {v}, {v}, {fmt(a2)})' if a2 < 1 else f'#{v:02x}{v:02x}{v:02x}'
    r2, g2, b2 = (round(c * 0.62) for c in (r, g, b))
    return f'rgba({r2}, {g2}, {b2}, {fmt(a)})' if a < 1 else f'#{r2:02x}{g2:02x}{b2:02x}'


def replace_colour(m, prop, in_shadow, glint):
    text = m.group(0)
    r, g, b, a, hex6 = parse(m)
    if prop.startswith('mask') or prop.startswith('-webkit-mask') or prop == 'initial-value':
        return text
    if hex6 and a >= 1 and hex6 in KIT_HEX:
        return KIT_HEX[hex6]
    if hex6 == '121212' and a >= 1:
        return 'var(--kit-on-main)' if prop in WORD_PROPS else 'var(--kit-page)'
    if r == g == b:
        if in_shadow and r == 0:
            return channel('--kit-shade', '--kit-shade-k', a)
        if r == 255:
            if in_shadow and glint:
                return channel('--kit-glint', '--kit-glint-k', a)
            return channel('--kit-ink', '--kit-ink-k', a)
        if r == 214:
            return channel('--kit-mist', '--kit-ink-k', a)
        if r == 0 and not in_shadow and a < 1:
            return channel('--kit-shade', '--kit-shade-k', a)
    return flip(text, light_of(r, g, b, a))


def split_top(value):
    parts, depth, start = [], 0, 0
    for i, c in enumerate(value):
        if c == '(':
            depth += 1
        elif c == ')':
            depth -= 1
        elif c == ',' and depth == 0:
            parts.append(value[start:i])
            start = i + 1
    parts.append(value[start:])
    return parts


def convert_value(prop, value):
    shadowish = 'shadow' in prop or prop == 'filter' or (prop.startswith('--') and SHADOW_LIKE.search(value) and 'gradient' not in value)
    if prop in ('background', 'background-image') and value.strip().startswith('linear-gradient(180deg'):
        whites = [parse(m) for m in COLOUR.finditer(value)]
        if whites and all(c[0] == c[1] == c[2] == 255 for c in whites):
            # The sheen down a raised key: light from above in either theme.
            return COLOUR.sub(lambda m: channel('--kit-glint', '--kit-glint-k', parse(m)[3]), value)
    if not shadowish:
        return COLOUR.sub(lambda m: replace_colour(m, prop, False, False), value)
    if prop == 'filter':
        return COLOUR.sub(lambda m: replace_colour(m, prop, True, False), value)
    items = split_top(value)
    out = []
    for item in items:
        bare = COLOUR.sub('', item).replace('var(', ' ').strip()
        lengths = re.findall(r'-?[\d.]+(?:px)?', bare)
        inset = bool(re.search(r'\binset\b', item))
        y = float(lengths[1].replace('px', '')) if len(lengths) > 1 else 0
        glint = inset and y > 0
        out.append(COLOUR.sub(lambda m: replace_colour(m, prop, True, glint), item))
    return ','.join(out)


def mask_comments(text):
    return re.sub(r'/\*.*?\*/', lambda m: '\0' * len(m.group(0)), text, flags=re.S)


def convert(css, skip=None):
    masked = mask_comments(css)
    out, last = [], 0
    for m in DECL.finditer(masked):
        if skip and skip[0] <= m.start() < skip[1]:
            continue
        prop = m.group(1).lower()
        start, end = m.start(3), m.end(3)
        value = css[start:end]
        new = convert_value(prop, value)
        if new != value:
            out.append(css[last:start])
            out.append(new)
            last = end
    out.append(css[last:])
    return ''.join(out)


if __name__ == '__main__':
    for path in sys.argv[1:]:
        css = open(path).read()
        skip = None
        if path.endswith('kit/kit.css'):
            # The token blocks themselves are written by hand.
            first = css.index('/* @kit ')
            skip = (0, first)
        new = convert(css, skip)
        if new != css:
            open(path, 'w').write(new)
            print('changed', path)
