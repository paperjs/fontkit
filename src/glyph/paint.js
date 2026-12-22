import BBox from './BBox';

// The limits of HarfBuzz, for fonts whose paints nest or repeat excessively:
const maxDepth = 64;
const maxPaints = 16384;

const extendModes = ['pad', 'repeat', 'reflect'];

// The names that canvas has for the modes, in the order of the COLR table:
const compositeModes = [
  'clear',
  'copy',
  'destination',
  'source-over',
  'destination-over',
  'source-in',
  'destination-in',
  'source-out',
  'destination-out',
  'source-atop',
  'destination-atop',
  'xor',
  'lighter',
  'screen',
  'overlay',
  'darken',
  'lighten',
  'color-dodge',
  'color-burn',
  'hard-light',
  'soft-light',
  'difference',
  'exclusion',
  'multiply',
  'hue',
  'saturation',
  'color',
  'luminosity',
];

// Deltas are integers in the unit of the field that they vary. Fields that
// aren't listed are in font units:
const F2DOT14 = 1 << 14;
const FIXED = 1 << 16;
const deltaUnits = {
  alpha: F2DOT14,
  stopOffset: F2DOT14,
  startAngle: F2DOT14,
  endAngle: F2DOT14,
  scale: F2DOT14,
  scaleX: F2DOT14,
  scaleY: F2DOT14,
  angle: F2DOT14,
  xSkewAngle: F2DOT14,
  ySkewAngle: F2DOT14,
};

const transparent = { red: 0, green: 0, blue: 0, alpha: 0 };

/**
 * Returns the paint tree of a glyph in the COLR table, or null if the glyph
 * isn't in it. Palette colors, variations and references to other glyphs are
 * resolved.
 */
export function createPaint(glyph, palette) {
  let font = glyph._font;
  let { COLR: colr, CPAL: cpal, _variationProcessor: processor } = font;
  if (!(palette in cpal.colorRecordIndices)) {
    throw new Error(`Invalid palette: ${palette}`);
  }

  // The layers and glyphs being read, to leave out those that contain
  // themselves:
  let active = new Set();
  let depth = 0;
  let count = 0;

  let getColor = (index) =>
    index === 0xffff
      ? null
      : (cpal.colorRecords[cpal.colorRecordIndices[palette] + index] ??
        transparent);

  let getDelta = (varIndexBase, offset) => {
    // Static paints have no index, and 0xFFFFFFFF stands for no variation:
    if (!processor || varIndexBase == null || varIndexBase === 0xffffffff) {
      return 0;
    }

    let index = varIndexBase + offset;
    let mapping = colr.varIndexMap;
    let { outerIndex, innerIndex } = mapping
      ? mapping.mapData[Math.min(index, mapping.mapCount - 1)]
      : { outerIndex: index >>> 16, innerIndex: index & 0xffff };
    return processor.getDelta(colr.itemVariationStore, outerIndex, innerIndex);
  };

  // The deltas of a table follow each other in the order of its fields. The
  // formats without a center don't have the fields for it:
  let getValues = (table, keys, unit) => {
    let values = {};
    keys.forEach((key, i) => {
      let delta = getDelta(table.varIndexBase, i);
      values[key] =
        key in table ? table[key] + delta / (unit ?? deltaUnits[key] ?? 1) : 0;
    });
    return values;
  };

  let getColorLine = ({ extend, colorStops }) => ({
    extend: extendModes[extend] ?? 'pad',
    stops: colorStops
      .map((stop) => {
        let { stopOffset, alpha } = getValues(stop, ['stopOffset', 'alpha']);
        return {
          offset: stopOffset,
          color: getColor(stop.paletteIndex),
          alpha: clampAlpha(alpha),
        };
      })
      .sort((a, b) => a.offset - b.offset),
  });

  let readTransform = (table, [xx, yx, xy, yy, dx, dy], center) => {
    let paint = readPaint(table.paint);
    let { centerX, centerY } = center ?? { centerX: 0, centerY: 0 };
    return (
      paint && {
        type: 'transform',
        transform: [
          xx,
          yx,
          xy,
          yy,
          dx + centerX - xx * centerX - xy * centerY,
          dy + centerY - yx * centerX - yy * centerY,
        ],
        paint,
      }
    );
  };

  let readActive = (key, read) => {
    if (active.has(key)) {
      return null;
    }

    active.add(key);
    let paint = read();
    active.delete(key);
    return paint;
  };

  let readPaint = (table) => {
    if (!table || depth >= maxDepth || count >= maxPaints) {
      return null;
    }

    depth++;
    count++;
    let paint = readFormat(table);
    depth--;
    return paint;
  };

  // Each variable format follows its static one, and those with a center follow
  // those without:
  let readFormat = (table) => {
    switch (table.version) {
      case 1: {
        let layers = [];
        for (let i = 0; i < table.numLayers; i++) {
          let index = table.firstLayerIndex + i;
          let layer = readActive(`layer ${index}`, () =>
            readPaint(colr.layerList?.paint.get(index)),
          );
          if (layer) {
            layers.push(layer);
          }
        }

        return { type: 'layers', layers };
      }

      case 2:
      case 3: {
        let { alpha } = getValues(table, ['alpha']);
        return {
          type: 'solid',
          color: getColor(table.paletteIndex),
          alpha: clampAlpha(alpha),
        };
      }

      case 4:
      case 5:
        return {
          type: 'linearGradient',
          ...getValues(table, ['x0', 'y0', 'x1', 'y1', 'x2', 'y2']),
          ...getColorLine(table.colorLine),
        };

      case 6:
      case 7:
        return {
          type: 'radialGradient',
          ...getValues(table, ['x0', 'y0', 'radius0', 'x1', 'y1', 'radius1']),
          ...getColorLine(table.colorLine),
        };

      case 8:
      case 9: {
        let { startAngle, endAngle, ...center } = getValues(table, [
          'centerX',
          'centerY',
          'startAngle',
          'endAngle',
        ]);
        return {
          type: 'sweepGradient',
          ...center,
          // These angles are stored less 180°, so that they reach 360°:
          startAngle: (startAngle + 1) * Math.PI,
          endAngle: (endAngle + 1) * Math.PI,
          ...getColorLine(table.colorLine),
        };
      }

      case 10: {
        let paint = readPaint(table.paint);
        let glyph = font._getBaseGlyph(table.glyphID);
        return paint && { type: 'glyph', glyph, paint };
      }

      case 11:
        return readGlyph(table.glyphID);

      case 12:
      case 13: {
        let keys = ['xx', 'yx', 'xy', 'yy', 'dx', 'dy'];
        return readTransform(
          table,
          Object.values(getValues(table.transform, keys, FIXED)),
        );
      }

      case 14:
      case 15: {
        let { dx, dy } = getValues(table, ['dx', 'dy']);
        return readTransform(table, [1, 0, 0, 1, dx, dy]);
      }

      case 16:
      case 17:
      case 18:
      case 19: {
        let { scaleX, scaleY, ...center } = getValues(table, [
          'scaleX',
          'scaleY',
          'centerX',
          'centerY',
        ]);
        return readTransform(table, [scaleX, 0, 0, scaleY, 0, 0], center);
      }

      case 20:
      case 21:
      case 22:
      case 23: {
        let { scale, ...center } = getValues(table, [
          'scale',
          'centerX',
          'centerY',
        ]);
        return readTransform(table, [scale, 0, 0, scale, 0, 0], center);
      }

      case 24:
      case 25:
      case 26:
      case 27: {
        let { angle, ...center } = getValues(table, [
          'angle',
          'centerX',
          'centerY',
        ]);
        let cos = Math.cos(angle * Math.PI);
        let sin = Math.sin(angle * Math.PI);
        return readTransform(table, [cos, sin, -sin, cos, 0, 0], center);
      }

      case 28:
      case 29:
      case 30:
      case 31: {
        let { xSkewAngle, ySkewAngle, ...center } = getValues(table, [
          'xSkewAngle',
          'ySkewAngle',
          'centerX',
          'centerY',
        ]);
        let x = -Math.tan(xSkewAngle * Math.PI);
        let y = Math.tan(ySkewAngle * Math.PI);
        return readTransform(table, [1, y, x, 1, 0, 0], center);
      }

      case 32: {
        // The mode also applies where one of the two paints nothing:
        let empty = { type: 'layers', layers: [] };
        return {
          type: 'composite',
          mode: compositeModes[table.compositeMode] ?? 'clear',
          source: readPaint(table.sourcePaint) ?? empty,
          backdrop: readPaint(table.backdropPaint) ?? empty,
        };
      }
    }
  };

  let readGlyph = (id) =>
    readActive(`glyph ${id}`, () => {
      let record = colr.baseGlyphList?.baseGlyphPaintRecords.find(
        ({ gid }) => gid === id,
      );
      let paint = readPaint(record?.paint);
      let clip = colr.clipList?.clips.find(
        ({ startGlyphId, endGlyphId }) =>
          startGlyphId <= id && id <= endGlyphId,
      );
      if (paint && clip) {
        let { xMin, yMin, xMax, yMax, varIndexBase } = clip.clipBox;
        return {
          type: 'clip',
          // Clip boxes are whole units, so round them outwards like HarfBuzz:
          bbox: new BBox(
            xMin + Math.floor(getDelta(varIndexBase, 0)),
            yMin + Math.floor(getDelta(varIndexBase, 1)),
            xMax + Math.ceil(getDelta(varIndexBase, 2)),
            yMax + Math.ceil(getDelta(varIndexBase, 3)),
          ),
          paint,
        };
      } else {
        return paint;
      }
    });

  let paint = readGlyph(glyph.id);
  if (!paint) {
    let layers = glyph._getLayers(getColor);
    paint = layers && {
      type: 'layers',
      layers: layers.map(({ glyph, color }) => ({
        type: 'glyph',
        glyph,
        paint: { type: 'solid', color, alpha: 1 },
      })),
    };
  }

  return paint;
}

/**
 * Returns the bounding box of what a paint tree draws: its clip boxes, or the
 * outlines of its glyphs where there are none.
 */
export function getPaintBounds(paint) {
  let bounds = new BBox();

  let addBounds = (paint, matrix) => {
    switch (paint.type) {
      case 'layers':
        for (let layer of paint.layers) {
          addBounds(layer, matrix);
        }
        break;

      case 'composite':
        addBounds(paint.backdrop, matrix);
        addBounds(paint.source, matrix);
        break;

      case 'transform':
        addBounds(paint.paint, multiply(matrix, paint.transform));
        break;

      case 'clip': {
        let { minX, minY, maxX, maxY } = paint.bbox;
        let [xx, yx, xy, yy, dx, dy] = matrix;
        for (let x of [minX, maxX]) {
          for (let y of [minY, maxY]) {
            bounds.addPoint(xx * x + xy * y + dx, yx * x + yy * y + dy);
          }
        }
        break;
      }

      case 'glyph': {
        let { minX, minY, maxX, maxY } = paint.glyph.path.transform(
          ...matrix,
        ).bbox;
        bounds.addPoint(minX, minY);
        bounds.addPoint(maxX, maxY);
        break;
      }
    }
  };

  addBounds(paint, [1, 0, 0, 1, 0, 0]);
  return bounds;
}

function clampAlpha(alpha) {
  return Math.min(Math.max(alpha, 0), 1);
}

function multiply([a, b, c, d, e, f], [xx, yx, xy, yy, dx, dy]) {
  return [
    a * xx + c * yx,
    b * xx + d * yx,
    a * xy + c * yy,
    b * xy + d * yy,
    a * dx + c * dy + e,
    b * dx + d * dy + f,
  ];
}
