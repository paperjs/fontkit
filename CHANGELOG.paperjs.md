# @paperjs/fontkit changelog

The Paper.js fork of [foliojs/fontkit](https://github.com/foliojs/fontkit). A
version has the number of the fontkit release it is based on, with our own
revision as the last two digits of the patch number: 3.1.101 is our first
revision of 3.1.1, and 3.1.200 is based on 3.1.2. Only our first release, 3.1.1,
has fontkit's number as it is.

## 3.1.101-rc.1

- Based on foliojs/fontkit master after **3.1.1**, like our 3.1.1
- Remove hidden default ignorables in fonts without a space glyph, instead of
  drawing `.notdef` for them, such as for the variation selector in ❤️
- Read the origins of SBIX images as signed numbers, so images that start below
  or left of the origin are no longer placed far off

## 3.1.1

- Based on foliojs/fontkit master after **3.1.1**, with fixes to shaping, mark
  positioning, variable fonts and the CFF, WOFF2, COLR, `kern` and `name` tables.
  All are listed under "Unreleased" in [CHANGELOG.md](CHANGELOG.md)
- Includes the open fontkit PRs #423, #436, #448, #456, #463, #469, #471, #472 and
  #474 to #483. The other fixes have no PR there yet
- Color fonts: COLR version 1 with `glyph.getPaint()`, CBDT images with
  `glyph.getImageForSize()` and SVG glyphs with `font.getSvgDocument()`. The
  table reading of COLR version 1 is from #298
- Path command types: the arguments of a command are typed by the command (#479)
- Changed for callers: COLR layers in the foreground color have `color: null`,
  `glyphsForString()` returns a glyph for variation selectors that the font has no
  sequence for, glyphs without colors in COLR fonts have a `path`, and inserted dotted circles have no code points
