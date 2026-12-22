The fonts in this directory are free and open source fonts used for testing purposes.
The goal is to test as much of fontkit's functionality as possible. The licenses for these
fonts are included in the subfolders for each family, along with the font files themselves.

`symbol-cmap.ttf` is a synthetic fixture made with fontTools' FontBuilder from rectangular glyphs. Its only cmap subtables are a Windows symbol (3,0) format 4 subtable, which maps U+0041, U+F020, U+F041, U+F061, U+F0FF and U+F100 to glyphs of their own, and a format 14 subtable, which maps the variation sequence U+F061 U+FE00 to the distinct glyph `a.symbol.vs`.

`sbix-offsets.ttf` is a synthetic fixture made with fontTools' FontBuilder from square glyphs. Its `a` has an SBIX image of 16 by 16 pixels at 20 pixels per em, red above and blue below, that starts 2 pixels left of and 4 below the origin.

`symbol-unicode-cmap.ttf` is a synthetic fixture made the same way. Its Windows symbol (3,0) subtable maps U+F020 and U+F061, and its Windows Unicode (3,1) subtable maps U+0020, U+0061 and U+0062, with U+0061 going to a different glyph than U+F061.

`vertical-advances.ttc` is a synthetic fixture made with fontTools from rectangular glyphs. Its two faces have a weight axis from 400 to 800. The TrueType face uses glyph indices for VVAR advances. The CFF2 face maps A and C to the same delta and B to the opposite delta.

`empty-glyph-variations.ttf` is a synthetic fixture made with fontTools' FontBuilder. It has a weight axis from 400 to 800 and no HVAR table, so its advances come from the gvar phantom points. At wght 800, gvar widens its space, which has no glyph data, by 100 and makes it 50 taller, and widens its no-break space, a 12-byte glyph with no contours, by 60, with a left side bearing of -10. Its en space has a left side bearing of 40 and no gvar data. `empty-glyph-variations.woff2` is the same font compressed with fontTools, which transforms its glyf table.

`PhantomTest/PhantomTest-VF.ttf` is derived from HarfBuzz's SourceSansVariable-Roman.modcomp.ttf without its HVAR table, so its advances come from the gvar phantom points. `PhantomTest/PhantomTest-HVAR-VF.ttf` is the same font with an HVAR table that fontTools' `fontTools.varLib.hvar.add_HVAR` built from those phantom points. It has a vmtx table but no VVAR. Both are under the license in `PhantomTest/OFL.txt`.

`gvar-rounding.ttf` is a synthetic fixture made with fontTools' FontBuilder from rectangular glyphs. It has a weight axis from 400 to 800, a width axis from 100 to 200 and no HVAR table. At wght 800 its glyph a, its right and top phantom points, and the offset of the component e in its composite glyph d move by 4, and at wdth 200 by 1. Its glyph c moves the same way, but only two of its points have deltas, and the other two infer theirs. Its glyph b and its space, which has no glyph data, move only their phantom points: the left one by 1 on each axis, and the right one by 4 at wght 800. The top phantom point of d moves by 4 at wght 800, and its bottom one by 1 on each axis. At wght 800 two points of its glyph f move left by 101, so by 50.5 at wght 600, and its other two move right by 10 in an intermediate region that ends at its peak. Two points of its glyph g move left by 101 in an intermediate region from wght 400 to 800 that peaks at 600, so by 50.5 at wght 500 and 700.

`colr-composite.ttf` is a synthetic fixture made with fontTools' FontBuilder. It is a COLRv0 font with a CPAL palette. Its U+2764 has one layer, `moved`, a composite glyph of the 200-unit `square` offset by (100, 50). Its U+1F498 has two layers, `square` and `moved`. Like the Twemoji and OpenMoji fonts built with nanoemoji, neither layer glyph is in the cmap.

`mirrored-variation.ttf` is a synthetic fixture made with fontTools' FontBuilder from rectangular glyphs. It maps U+0633, U+2268, U+2269, U+2329 and U+232A to glyphs of their own, but not U+3008 or U+3009, and its cmap format 14 subtable maps the variation sequence U+2269 U+FE00 to the distinct glyph `uni2269.vs`. Its only layout table is a GSUB `rtlm` feature that swaps `uni2329` and `uni232A`.

`pair-pos-next-glyph.ttf` is a synthetic fixture made with fontTools' FontBuilder from rectangular glyphs a and b, each 600 units wide. Its GPOS table has four features, all in the DFLT default language system. `calt` is a PairPos format 1 lookup for `a a` that moves the first glyph 100 units left and the second 100 units down. `case` is a PairPos format 2 lookup whose classes put a and b together and move the first glyph 50 units left and the second 50 units down. `ss01` is a PairPos format 1 lookup for `a a` that only reduces the first glyph's advance by 100. `ss02` is a PairPos format 2 lookup like `case` that only moves the first glyph 50 units left.

`left-phantom-variations.ttf` is a synthetic fixture made with fontTools' FontBuilder from rectangular glyphs. It has a weight axis from 400 to 800 and no HVAR table. At wght 800 gvar moves the left phantom point of its glyph a right by 51 and its right one by 81, without moving its points, and moves the left and right phantom points of its composite glyph b right by 30 and those of b's component c right by 70, without moving the offset of c.

`empty-use-my-metrics.ttf` is a synthetic fixture made with fontTools. Its nbspace is a composite of its space, which has no glyph data, with the useMyMetrics flag. It has a weight axis from 100 to 900 with its default at 400, and at wght 900 gvar widens both glyphs by 100. HarfBuzz gives nbspace an advance of 350 there.

`NotoSans/NotoSansDevanagari-DFLT.ttf` is a subset of `NotoSans/NotoSansDevanagari-Regular.ttf` (OFL) to the characters of `दु के र्`, made with fontTools' pyftsubset. Its GSUB and GPOS scripts `dev2` and `deva` were renamed to `DFLT` and `latn`, like in fonts that list their Devanagari lookups only under those scripts.

`mark-classes.ttf` is a synthetic fixture made with fontTools' FontBuilder from rectangular glyphs. It has no GDEF table, so its glyph classes come from Unicode. It maps the non-spacing mark U+0301, the enclosing mark U+20DD, the spacing mark U+1D165 and the combining grapheme joiner U+034F, which its `ccmp` replaces with the visible `uni034F.alt`. Its `kern` feature gives it a GPOS table, so marks aren't positioned by fallback.

`composition.ttf` is a synthetic fixture made with fontTools' FontBuilder from rectangular glyphs. Next to Devanagari and Balinese letters, it maps `o`, U+0301 and the precomposed `oacute`, and its `numr` and `dnom` features replace the Devanagari digits one and two.

`per-syllable.ttf` is a synthetic Devanagari fixture made with fontTools' FontBuilder from rectangular glyphs. Its `pres` feature replaces the i-matra by `iMatra.alt` before ka and ya, and its `calt` feature replaces ya by `ya.alt` before ka. In कियक, HarfBuzz applies only the `calt` rule: like the other basic and presentation features of the Indic shapers, `pres` matches only within a syllable, and ya starts the next one.

`composite-offsets.ttf` is a synthetic fixture made with fontTools' FontBuilder. Its glyph for `c` places a 100 × 100 square scaled by 1.5 with an offset of 100 and `SCALED_COMPONENT_OFFSET`. Its glyph for `d` matches point 0 of a 50 × 50 square to point 2 of that square, with `ARGS_ARE_XY_VALUES` unset.

`lookup-start-ignore.ttf` is a synthetic fixture made with fontTools. Its ccmp lookup ignores base glyphs and substitutes the base glyphs a and b, so it must not apply to either.

`shared-lookup.ttf` is a synthetic fixture made with fontTools. Its locl and ccmp features list the same lookup, which substitutes a by b and b by c, so it must apply only once.

`required-feature.ttf` is a synthetic fixture made with fontTools. Its languages list no features, only the required feature RQD_, which substitutes a by b, so it applies to all glyphs even when disabled.

`cursive-ltr.ttf` is a synthetic fixture made with fontTools' FontBuilder from rectangular glyphs. Its `curs` feature attaches the exit anchor (500, 200) of `a` to the entry anchor (0, 50) of `b`, without the RightToLeft lookup flag.

`device-hinting.ttf` is a synthetic fixture made with fontTools' FontBuilder from rectangular glyphs. It has a weight axis from 400 to 700. Its `kern` feature moves `a b` closer by 10, with a hinting device table for 1 ppem on the advance. Its GDEF variation store holds a delta of 50 at outer index 1 and inner index 1, the start and end size of that device table.

`anchor-variations.ttf` is a synthetic fixture made with fontTools' FontBuilder and feaLib from rectangular glyphs. It has a weight axis from 400 to 700. Its `mark` feature attaches `acutecomb` to `a` with variable anchors: the base anchor moves up by 3 at wght 700, the mark anchor by 1.

`mark-cursive.ttf` is a synthetic fixture made with fontTools' FontBuilder and feaLib from rectangular glyphs, like the Test4596 fonts that HarfBuzz added for its issue 4596. Its beh, teh and hah have init, medi and fina forms that its `curs` feature joins with the RightToLeft flag, each raised by 200 over the next. Its `mark` feature then attaches `fatha` above them, and its `kern` feature after that moves `beh.init` right by 50.

`nested-lookup-length.ttf` is a synthetic fixture made with fontTools. Its calt feature matches a b c, ligates a b and then substitutes the third glyph, which the ligature moved out of the input sequence.

`reverse-chain-backtrack.ttf` is a synthetic fixture made with fontTools. Its calt feature substitutes c after a b with a reverse chaining substitution, whose backtrack lists b before a.

`kern-skipped-glyphs.ttf` is a synthetic fixture made with fontTools. Its kern table kerns A V by -100, and it has a combining acute and a zero width non-joiner to put between them.

`kern-format3-range.ttf` is a synthetic fixture made with fontTools. Its Apple kern table has a format 0 subtable that kerns A V by -100, and a format 3 subtable for glyphs 0 and 1 only, so V is past its glyphs.

`thai-pua.ttf` is a synthetic fixture made with fontTools' FontBuilder from rectangular glyphs. Like legacy Thai fonts, it has no GSUB table, and maps the Windows private-use code points U+F70A and U+F713 to MAI EK shifted down and left, and U+F70F to YO YING without its descender. It has no GDEF table either. Its `kern` feature gives it a GPOS table with the Thai script.

`thai-no-gpos.ttf` is a synthetic fixture made with fontTools' FontBuilder from rectangular glyphs. It has a GSUB table with a Thai script, but no GPOS table. Its mai ek (U+0E48) is drawn to the left of the origin, with no anchors.

`arabic-stages.ttf` is a synthetic fixture made with fontTools' FontBuilder from rectangular glyphs. Its lam and alef form the ligature `lam_alef` through init, fina and rlig, which calt turns into `lam_alef.alt` and mset into `lam_alef.mset`. Its lookups come in the reverse order of these features, so each needs the stage of its own. `arabic-stages-rclt.ttf` is the same font with an rclt feature, which keeps calt in the last stage, together with mset.

`cff-seac.otf` is a synthetic fixture made with fontTools' FontBuilder from rectangular glyphs. Its Agrave and Aacute are accented glyphs that endchar draws from A and grave or acute, as seac did in Type 1 charstrings: Agrave with a width before the arguments and its accent offset by (100, 0), Aacute without a width and its accent offset by (300, 50).

`hvar-index-map.ttf` is a synthetic fixture made with fontTools' FontBuilder from rectangular glyphs. It has a weight axis from 400 to 700, and its HVAR table maps its advance widths with a DeltaSetIndexMap in format 1, with a 32-bit map count. At wght 700, its glyph a widens from 500 to 600, and its glyph b to 700.

`name-format1.ttf` is a synthetic fixture made with fontTools' FontBuilder, with a version 1 name table packed by hand, since fontTools only writes version 0. Besides its English names, it has a family name, Namensformat Eins, whose language is the tag de-CH.

`colr-palettes.ttf` is a synthetic fixture made with fontTools' FontBuilder, with a CPAL table packed by hand. Its U+0061 is a COLRv0 glyph with three layers, which use the colors 0 and 1 of the palette and the foreground color, index 0xFFFF. It has two palettes: palette 0 is red and green, palette 1 blue and white, and the color records of palette 1 come first, so palette 0 starts at record 2.

`dist.ttf` is a synthetic fixture made with fontTools' FontBuilder from rectangular glyphs. Its `dist` feature moves A and V 100 units closer together.

`cluster-ccmp.ttf` is a synthetic Devanagari fixture made with fontTools' FontBuilder from rectangular glyphs. Its `ccmp` feature joins U+0302 and U+0303 into one glyph. After ka, HarfBuzz keeps them apart: neither belongs to an Indic syllable, so each is a cluster of its own, and `ccmp` matches only within one.

`indic-normalization.ttf` is a synthetic fixture made with fontTools' FontBuilder from rectangular glyphs. It maps precomposed letters of Devanagari, Bengali, Gurmukhi, Tamil, Balinese and Myanmar, their parts, some signs, and U+2126 and U+212B with their canonical equivalents. Its GSUB table lists these scripts, but has only an unrelated `ss01` feature, so the glyphs show how the text was normalized.

`colr-paint.ttf` and `no-outlines.ttf` are synthetic fixtures made with fontTools' FontBuilder from rectangular glyphs. The first is a COLR version 1 font whose U+2764 has only a paint record, so its table has no base glyph records. The second has no outline table at all, like fonts with only CBDT bitmaps.

`colr-v1.ttf`, `cbdt.ttf` and `svg.ttf` are synthetic fixtures made with fontTools' FontBuilder from rectangular glyphs. The first is a variable COLR version 1 font with two palettes and a glyph per kind of paint, from U+0061: a plain outline, layers, gradients, transforms, a composite, references to two of the others, a glyph that refers to itself, one whose clip box, transform and alpha vary with the weight axis, and version 0 layers. The second has CBDT images at 20 and 40 pixels, in all five index formats and the image formats 17 to 19, whose data is the name of the glyph and the size instead of a PNG. The third has a plain SVG document for two glyphs and a compressed one for a third.
