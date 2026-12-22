import * as fontkit from 'fontkit';
import assert from 'assert';

describe('color glyphs', function () {
  let open = (name) =>
    fontkit.openSync(new URL(`data/${name}.ttf`, import.meta.url));
  let getBounds = ({ minX, minY, maxX, maxY }) =>
    [minX, minY, maxX, maxY].map(Math.round);

  describe('COLR paints', function () {
    let red = { red: 255, green: 0, blue: 0, alpha: 255 };
    let blue = { red: 0, green: 0, blue: 255, alpha: 255 };
    let font = open('colr-v1');
    let getGlyph = (name, instance = font) =>
      instance.glyphForCodePoint(
        0x61 +
          [
            'plain',
            'layers',
            'gradients',
            'moved',
            'blend',
            'reference',
            'loop',
            'varied',
            'old',
          ].indexOf(name),
      );
    let square = font._getBaseGlyph(1);
    let plain = font._getBaseGlyph(2);
    let solid = (glyph, color, alpha = 1) => ({
      type: 'glyph',
      glyph,
      paint: { type: 'solid', color, alpha },
    });

    it('should get layers, with null for the foreground color', function () {
      assert.deepEqual(getGlyph('layers').getPaint(), {
        type: 'layers',
        layers: [solid(square, red), solid(plain, null, 0.5)],
      });
    });

    it('should get version 0 layers as the same kind of tree', function () {
      assert.deepEqual(getGlyph('old').getPaint(), {
        type: 'layers',
        layers: [solid(square, blue), solid(plain, red)],
      });
    });

    it('should get the colors of the given palette', function () {
      let { layers } = getGlyph('old').getPaint({ palette: 1 });
      assert.deepEqual(
        layers.map(({ paint }) => paint.color),
        [
          { red: 255, green: 255, blue: 255, alpha: 102 },
          { red: 0, green: 255, blue: 0, alpha: 255 },
        ],
      );
      assert.throws(
        () => getGlyph('old').getPaint({ palette: 2 }),
        /Invalid palette: 2/,
      );
    });

    it('should have no paint but an outline for glyphs without colors', function () {
      let glyph = getGlyph('plain');
      assert.equal(glyph.type, 'COLR');
      assert.equal(glyph.getPaint(), null);
      assert.equal(glyph.path.toSVG(), 'M0 0L0 100L100 100L100 0Z');
      assert.equal(plain.getPaint(), null);
    });

    it('should get gradients with sorted stops', function () {
      let [linear, radial, sweep] = getGlyph('gradients')
        .getPaint()
        .layers.map(({ paint }) => paint);
      let stops = [
        { offset: 0, color: red, alpha: 1 },
        { offset: 1, color: blue, alpha: 1 },
      ];
      assert.deepEqual(linear, {
        type: 'linearGradient',
        x0: 0,
        y0: 10,
        x1: 200,
        y1: 20,
        x2: 30,
        y2: 200,
        extend: 'reflect',
        stops: [{ ...stops[0], alpha: 0.5 }, stops[1]],
      });
      assert.deepEqual(radial, {
        type: 'radialGradient',
        x0: 1,
        y0: 2,
        radius0: 3,
        x1: 4,
        y1: 5,
        radius1: 6,
        extend: 'reflect',
        stops,
      });
      assert.deepEqual(sweep, {
        type: 'sweepGradient',
        centerX: 100,
        centerY: 50,
        startAngle: 0,
        endAngle: 1.5 * Math.PI,
        extend: 'reflect',
        stops,
      });
    });

    it('should get transforms, around their center', function () {
      let glyph = getGlyph('moved');
      let translate = glyph.getPaint();
      let rotate = translate.paint;
      assert.deepEqual(translate.transform, [1, 0, 0, 1, 10, 20]);
      assert.deepEqual(
        rotate.transform.map((value) => Math.round(value)),
        [0, 1, -1, 0, 100, -100],
      );
      assert.deepEqual(rotate.paint, solid(square, red));
      assert.deepEqual(getBounds(glyph.bbox), [-90, -80, 110, 120]);
    });

    it('should get composites', function () {
      assert.deepEqual(getGlyph('blend').getPaint(), {
        type: 'composite',
        mode: 'multiply',
        source: solid(square, red),
        backdrop: solid(plain, blue),
      });
    });

    it('should resolve references to other glyphs, except in a loop', function () {
      let { layers } = getGlyph('reference').getPaint();
      assert.deepEqual(layers, [
        getGlyph('moved').getPaint(),
        getGlyph('varied').getPaint(),
      ]);
      assert.deepEqual(getGlyph('loop').getPaint(), {
        type: 'layers',
        layers: [solid(square, red)],
      });
    });

    it('should vary paints and clip boxes', function () {
      let getPaint = (wght) => {
        let paint = getGlyph('varied', font.getVariation({ wght })).getPaint();
        return [
          getBounds(paint.bbox),
          paint.paint.transform,
          paint.paint.paint.paint.alpha,
        ];
      };
      assert.deepEqual(getPaint(0), [[0, 0, 200, 200], [1, 0, 0, 1, 0, 0], 1]);
      assert.deepEqual(getPaint(500), [
        [0, -5, 325, 200],
        [1.5, 0, 0, 1, 25, 0],
        0.75,
      ]);
      assert.deepEqual(getPaint(1000), [
        [0, -10, 450, 200],
        [2, 0, 0, 1, 50, 0],
        0.5,
      ]);
    });

    it('should render to a canvas context', function () {
      // Node has no canvas, so record the calls that draw:
      let calls = [];
      let ctx = {
        fillStyle: '#000000',
        globalAlpha: 1,
        canvas: { width: 100, height: 100 },
        getTransform: () => 'transform',
        fill() {
          calls.push(['fill', this.fillStyle, this.globalAlpha]);
        },
      };
      for (let name of ['scale', 'transform', 'moveTo', 'clip']) {
        ctx[name] = (...args) => calls.push([name, ...args]);
      }
      for (let name of [
        'save',
        'restore',
        'setTransform',
        'beginPath',
        'rect',
        'lineTo',
        'closePath',
      ]) {
        ctx[name] = () => {};
      }
      getGlyph('layers').render(ctx, 500);
      assert.deepEqual(calls, [
        ['scale', 0.5, 0.5],
        ['moveTo', 0, 0],
        ['clip'],
        ['fill', 'rgba(255, 0, 0, 1)', 1],
        ['moveTo', 0, 0],
        ['clip'],
        ['fill', '#000000', 0.5],
      ]);
    });
  });

  describe('CBDT images', function () {
    let font = open('cbdt');
    let getImages = (size) =>
      font
        .layout('abcdefghij')
        .glyphs.map((glyph) =>
          new TextDecoder().decode(glyph.getImageForSize(size).data),
        );

    it('should get the images of all index formats', function () {
      let names = ['a1', 'a2', 'b1', 'b2', 'c1', 'c2', 'd1', 'd2', 'e1', 'e2'];
      assert.deepEqual(
        getImages(20),
        names.map((name) => `${name}@20`),
      );
      assert.deepEqual(
        getImages(21),
        names.map((name) => `${name}@40`),
      );
      assert.deepEqual(getImages(100), getImages(40));
    });

    it('should get the origin and size of an image', function () {
      let glyph = font.glyphForCodePoint(0x61);
      let { data, ...image } = glyph.getImageForSize(40);
      assert.equal(glyph.type, 'CBDT');
      assert.deepEqual(image, {
        originX: 1,
        originY: -10,
        ppem: 40,
        type: 'png ',
      });
      assert.deepEqual(getBounds(glyph.bbox), [25, -250, 1025, 250]);
    });

    it('should have no image but an outline for other glyphs', function () {
      let glyph = font.glyphForCodePoint(0x6b);
      assert.equal(glyph.getImageForSize(40), null);
      assert.equal(glyph.path.toSVG(), 'M0 0L0 100L100 100L100 0Z');
      assert.deepEqual(getBounds(glyph.bbox), [0, 0, 100, 100]);
    });
  });

  describe('SVG documents', function () {
    let font = open('svg');

    it('should get the document of a glyph, also when shared', function () {
      let document = font.getSvgDocument(1);
      assert.match(document, /^<svg .*id="glyph1".*id="glyph2".*<\/svg>$/);
      assert.equal(font.getSvgDocument(2), document);
    });

    it('should get a compressed document', function () {
      assert.match(font.getSvgDocument(3), /^<svg .*id="glyph3".*<\/svg>$/);
    });

    it('should get null for glyphs and fonts without a document', function () {
      assert.equal(font.getSvgDocument(4), null);
      assert.equal(open('colr-v1').getSvgDocument(1), null);
    });
  });
});
