import Glyph from './Glyph';
import BBox from './BBox';
import { glyph as BitmapGlyph } from '../tables/EBDT';

/**
 * Represents a color (e.g. emoji) glyph in Google's CBDT format.
 */
export default class CBDTGlyph extends Glyph {
  type = 'CBDT';

  _getPath() {
    return this._font._getBaseGlyph(this.id).path;
  }

  _getCBox() {
    return this._font._getBaseGlyph(this.id).cbox;
  }

  _getBBox() {
    let image = this._getImage(Infinity);
    if (image) {
      let { originX, originY, width, height, ppem } = image;
      let scale = this._font.unitsPerEm / ppem;
      return new BBox(
        originX * scale,
        originY * scale,
        (originX + width) * scale,
        (originY + height) * scale,
      );
    } else {
      return this._font._getBaseGlyph(this.id).bbox;
    }
  }

  /**
   * Returns an object representing a glyph image at the given point size, or
   * null if the glyph has none. The object has a data property with a Buffer
   * containing the actual image data, along with the image type, and origin,
   * in pixels at the size of the image, `ppem`.
   *
   * @param {number} size
   * @return {object}
   */
  getImageForSize(size) {
    let image = this._getImage(size);
    if (image) {
      let { originX, originY, ppem, type, data } = image;
      return { originX, originY, ppem, type, data };
    } else {
      return null;
    }
  }

  _getImage(size) {
    let { sizes } = this._font.CBLC;
    let strike = sizes.find(({ ppemY }) => ppemY >= size) ?? sizes.at(-1);
    let range = strike?.indexSubTableArray.tables.find(
      ({ firstGlyphIndex, lastGlyphIndex }) =>
        firstGlyphIndex <= this.id && this.id <= lastGlyphIndex,
    );
    let location = range && this._getLocation(range);
    // Formats 17 to 19 are the ones with PNG data:
    let imageFormat = range?.subtable.imageFormat;
    if (location && imageFormat >= 17 && imageFormat <= 19) {
      let stream = this._font._getTableStream('CBDT');
      stream.pos += range.subtable.imageDataOffset + location.offset;
      let { metrics = location.metrics, data } = BitmapGlyph.decode(stream, {
        version: imageFormat,
      });
      let { width, height } = metrics;
      return {
        originX: metrics.bearingX ?? metrics.horiBearingX,
        // Bearings are at the top of the image, origins at the bottom:
        originY: (metrics.bearingY ?? metrics.horiBearingY) - height,
        width,
        height,
        ppem: strike.ppemY,
        type: 'png ',
        data,
      };
    } else {
      return null;
    }
  }

  // Returns the offset of the glyph in the image data of its index, and its
  // metrics where these are shared, or null if it has no image.
  _getLocation({ firstGlyphIndex, subtable }) {
    let { version, offsetArray, imageSize, bigMetrics: metrics } = subtable;
    let index = this.id - firstGlyphIndex;
    switch (version) {
      case 1:
      case 3: {
        // Offsets of format 3 are the same as those of format 1, but shorter:
        let offset = offsetArray[index];
        return offset < offsetArray[index + 1] ? { offset } : null;
      }

      case 2:
        return { offset: index * imageSize, metrics };

      case 4: {
        let pair = subtable.glyphArray
          .slice(0, -1)
          .find(({ glyphCode }) => glyphCode === this.id);
        return pair ? { offset: pair.offset } : null;
      }

      case 5: {
        let index = subtable.glyphCodeArray.indexOf(this.id);
        return index >= 0 ? { offset: index * imageSize, metrics } : null;
      }

      default:
        return null;
    }
  }
}
