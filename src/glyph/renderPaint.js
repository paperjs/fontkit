/**
 * Draws a paint tree to a 2D canvas context, in font units. Canvas has no
 * repeating or reflecting gradients, so these continue with their end colors.
 */
export default function renderPaint(ctx, paint) {
  // Paints without a color of their own use the context's:
  let foreground = ctx.fillStyle;

  let getComponents = (color, alpha) => {
    let [red, green, blue, opacity] = color
      ? [color.red, color.green, color.blue, color.alpha / 255]
      : parseColor(foreground);
    return [red, green, blue, opacity * alpha];
  };

  let addStops = (gradient, stops, getOffset) => {
    let previous;
    for (let { offset, color, alpha } of stops) {
      let stop = {
        offset: getOffset(offset),
        components: getComponents(color, alpha),
      };
      if (previous) {
        // Canvas only takes offsets from 0 to 1, so add the colors at these
        // where the stops go beyond:
        for (let limit of [0, 1]) {
          if (previous.offset < limit && stop.offset > limit) {
            let t = (limit - previous.offset) / (stop.offset - previous.offset);
            gradient.addColorStop(
              limit,
              getStyle(
                stop.components.map(
                  (value, i) =>
                    previous.components[i] +
                    (value - previous.components[i]) * t,
                ),
              ),
            );
          }
        }
      }
      gradient.addColorStop(
        Math.min(Math.max(stop.offset, 0), 1),
        getStyle(stop.components),
      );
      previous = stop;
    }
    return gradient;
  };

  let draw = (ctx, paint) => {
    ctx.save();
    switch (paint.type) {
      case 'layers':
        for (let layer of paint.layers) {
          draw(ctx, layer);
        }
        break;

      case 'transform':
        ctx.transform(...paint.transform);
        draw(ctx, paint.paint);
        break;

      case 'clip': {
        let { minX, minY, width, height } = paint.bbox;
        ctx.beginPath();
        ctx.rect(minX, minY, width, height);
        ctx.clip();
        draw(ctx, paint.paint);
        break;
      }

      case 'glyph':
        ctx.beginPath();
        paint.glyph.path.toFunction()(ctx);
        ctx.clip();
        draw(ctx, paint.paint);
        break;

      case 'composite':
        drawComposite(ctx, paint);
        break;

      case 'solid':
        if (paint.color) {
          fill(ctx, getStyle(getComponents(paint.color, paint.alpha)));
        } else {
          // The foreground can also be a gradient or pattern:
          ctx.globalAlpha *= paint.alpha;
          fill(ctx, foreground);
        }
        break;

      case 'linearGradient': {
        let { x0, y0, x1, y1, x2, y2, stops } = paint;
        // The colors run at a right angle to the line from the first to the
        // third point. Gradients whose points are on one line draw nothing:
        let dx = y0 - y2;
        let dy = x2 - x0;
        let length = dx * dx + dy * dy;
        let scale = ((x1 - x0) * dx + (y1 - y0) * dy) / length;
        if (scale && stops.length > 0) {
          let { start, range, getOffset } = getStopRange(stops);
          let end = start + range;
          let gradient = ctx.createLinearGradient(
            x0 + dx * scale * start,
            y0 + dy * scale * start,
            x0 + dx * scale * end,
            y0 + dy * scale * end,
          );
          fill(ctx, addStops(gradient, stops, getOffset));
        }
        break;
      }

      case 'radialGradient': {
        let { x0, y0, radius0, x1, y1, radius1, stops } = paint;
        if (stops.length > 0) {
          let { start, range, getOffset } = getStopRange(stops);
          let getCircle = (offset) => [
            x0 + (x1 - x0) * offset,
            y0 + (y1 - y0) * offset,
            Math.max(radius0 + (radius1 - radius0) * offset, 0),
          ];
          let gradient = ctx.createRadialGradient(
            ...getCircle(start),
            ...getCircle(start + range),
          );
          fill(ctx, addStops(gradient, stops, getOffset));
        }
        break;
      }

      case 'sweepGradient': {
        let { centerX, centerY, startAngle, endAngle, stops } = paint;
        if (stops.length > 0) {
          // Canvas always spreads the stops over the full circle:
          let gradient = ctx.createConicGradient(0, centerX, centerY);
          // Stops of gradients that run clockwise have descending angles:
          addStops(
            gradient,
            startAngle > endAngle ? [...stops].reverse() : stops,
            (offset) =>
              (startAngle + (endAngle - startAngle) * offset) / (2 * Math.PI),
          );
          fill(ctx, gradient);
        }
        break;
      }
    }
    ctx.restore();
  };

  // Draws both paints to canvases of their own, as the mode applies only
  // between these two:
  let drawComposite = (ctx, { mode, source, backdrop }) => {
    let drawLayer = (paint) => {
      let layer = createContext(ctx.canvas);
      layer.setTransform(ctx.getTransform());
      draw(layer, paint);
      layer.setTransform(1, 0, 0, 1, 0, 0);
      return layer;
    };

    if (mode !== 'clear') {
      let layer = drawLayer(backdrop);
      if (mode !== 'destination') {
        layer.globalCompositeOperation = mode;
        layer.drawImage(drawLayer(source).canvas, 0, 0);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(layer.canvas, 0, 0);
    }
  };

  draw(ctx, paint);
}

// Fills the whole canvas, as paints are only bounded by the clips around them,
// with a style in the coordinates of the current transform:
function fill(ctx, style) {
  let transform = ctx.getTransform();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.beginPath();
  ctx.rect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.setTransform(transform);
  ctx.fillStyle = style;
  ctx.fill();
}

// Returns the range that the stops cover, as canvas only takes offsets from
// 0 to 1, and a function that maps offsets to it:
function getStopRange(stops) {
  let start = stops[0].offset;
  let range = stops[stops.length - 1].offset - start || 1;
  return { start, range, getOffset: (offset) => (offset - start) / range };
}

function getStyle(components) {
  return `rgba(${components.join(', ')})`;
}

// Parses the two forms in which canvas returns colors, #rrggbb and rgba():
function parseColor(style) {
  if (typeof style !== 'string') {
    return [0, 0, 0, 1];
  } else if (style.startsWith('#')) {
    return [1, 3, 5].map((i) => parseInt(style.slice(i, i + 2), 16)).concat(1);
  } else {
    return style.match(/[\d.]+/g).map(Number);
  }
}

function createContext({ width, height, constructor: Canvas }) {
  // Canvas elements can't be constructed, unlike the canvases of Node packages:
  let canvas =
    typeof OffscreenCanvas === 'undefined'
      ? new Canvas(width, height)
      : new OffscreenCanvas(width, height);
  return canvas.getContext('2d');
}
