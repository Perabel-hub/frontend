import type { Stroke } from "../../shared/types";

// All clients replay the same opaque raster operations on a fixed-size canvas.
export function paint(context: CanvasRenderingContext2D, stroke: Stroke) {
  const color = stroke.tool === "eraser" ? "#ffffff" : stroke.color;
  if (stroke.tool === "fill") {
    floodFill(context, stroke.x1, stroke.y1, color);
    return;
  }
  context.strokeStyle = color;
  context.fillStyle = color;
  context.lineWidth =
    stroke.tool === "brush" ? Math.min(40, stroke.width * 1.5) : stroke.width;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.beginPath();
  if (stroke.x1 === stroke.x2 && stroke.y1 === stroke.y2) {
    context.arc(stroke.x1, stroke.y1, context.lineWidth / 2, 0, Math.PI * 2);
    context.fill();
  } else {
    context.moveTo(stroke.x1, stroke.y1);
    context.lineTo(stroke.x2, stroke.y2);
    context.stroke();
  }
}

export function floodFill(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
) {
  const { width, height } = context.canvas;
  const image = context.getImageData(0, 0, width, height);
  const pixels = image.data;
  const start =
    Math.min(height - 1, Math.floor(y)) * width +
    Math.min(width - 1, Math.floor(x));
  const rgb = [1, 3, 5].map((offset) =>
    parseInt(color.slice(offset, offset + 2), 16),
  );
  const target = Array.from(pixels.slice(start * 4, start * 4 + 4));
  if (target[3] === 255 && rgb.every((v, i) => v === target[i])) return;
  const visited = new Uint8Array(width * height);
  const stack = [start];
  visited[start] = 1;
  while (stack.length) {
    const index = stack.pop()!;
    const offset = index * 4;
    if (!target.every((v, i) => pixels[offset + i] === v)) continue;
    pixels[offset] = rgb[0];
    pixels[offset + 1] = rgb[1];
    pixels[offset + 2] = rgb[2];
    pixels[offset + 3] = 255;
    const px = index % width;
    for (const next of [
      px > 0 ? index - 1 : -1,
      px < width - 1 ? index + 1 : -1,
      index - width,
      index + width,
    ]) {
      if (next >= 0 && next < width * height && !visited[next]) {
        visited[next] = 1;
        stack.push(next);
      }
    }
  }
  context.putImageData(image, 0, 0);
}
