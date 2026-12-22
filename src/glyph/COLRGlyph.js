import Glyph from './Glyph';
import { createPaint, getPaintBounds } from './paint';
import renderPaint from './renderPaint';

class COLRLayer {
  constructor(glyph, color) {
    this.glyph = glyph;
    this.color = color;
  }
}

/**
 * Represents a color (e.g. emoji) glyph in Microsoft's COLR format.
 * Each glyph in this format contain a list of colored layers, each
 * of which  is another vector glyph.
 */
export default class COLRGlyph extends Glyph {
  type = 'COLR';

  _getPath() {
    // Glyphs without colors, such as letters, are outlines:
    return this.getPaint()
      ? super._getPath()
      : this._font._getBaseGlyph(this.id).path;
  }

  _getBBox() {
    let paint = this.getPaint();
    return paint ? getPaintBounds(paint) : super._getBBox();
  }

  /**
   * Returns the layers of the glyph in the version 0 records, with their
   * colors from `getColor()`, or null if it has none.
   */
  _getLayers(getColor) {
    let colr = this._font.COLR;
    let baseGlyphs = colr.baseGlyphRecord ?? [];
    let low = 0;
    let high = baseGlyphs.length - 1;

    while (low <= high) {
      let mid = (low + high) >> 1;
      let { gid, firstLayerIndex, numLayers } = baseGlyphs[mid];

      if (this.id < gid) {
        high = mid - 1;
      } else if (this.id > gid) {
        low = mid + 1;
      } else {
        return colr.layerRecords
          .slice(firstLayerIndex, firstLayerIndex + numLayers)
          .map(
            ({ gid, paletteIndex }) =>
              new COLRLayer(
                this._font._getBaseGlyph(gid),
                getColor(paletteIndex),
              ),
          );
      }
    }

    return null;
  }

  /**
   * Returns an array of objects containing the glyph and color for
   * each layer in the composite color glyph.
   * @type {object[]}
   */
  get layers() {
    let { colorRecords, colorRecordIndices } = this._font.CPAL;
    return (
      // Use the default palette, palette 0, wherever its colors start.
      // Index 0xFFFF stands for the foreground color, which is the client's:
      this._getLayers((index) =>
        index === 0xffff ? null : colorRecords[colorRecordIndices[0] + index],
      ) ?? [
        // Glyphs that aren't in the version 0 records are outlines:
        new COLRLayer(this._font._getBaseGlyph(this.id), {
          red: 0,
          green: 0,
          blue: 0,
          alpha: 255,
        }),
      ]
    );
  }

  /**
   * Returns what the glyph paints, as a tree of plain objects, or null if the
   * glyph has no colors.
   *
   * @param {object} [options]
   * @param {number} [options.palette] the index of the color palette
   * @return {object}
   */
  getPaint({ palette = 0 } = {}) {
    return createPaint(this, palette);
  }

  render(ctx, size) {
    if (ctx.fillColor) {
      // PDFKit's documents. Draw each layer in its own state, so foreground
      // layers keep the context's fill color:
      for (let { glyph, color } of this.layers) {
        ctx.save();
        if (color) {
          ctx.fillColor(
            [color.red, color.green, color.blue],
            (color.alpha / 255) * 100,
          );
        }
        glyph.render(ctx, size);
        ctx.restore();
      }
    } else {
      let paint = this.getPaint();
      if (paint) {
        ctx.save();
        let scale = size / this._font.unitsPerEm;
        ctx.scale(scale, scale);
        renderPaint(ctx, paint);
        ctx.restore();
      } else {
        super.render(ctx, size);
      }
    }
  }
}
