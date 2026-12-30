import { BLADES, eyesOf, KIND_COLORS, kindPicture } from "@/features/perabel/simulation/rps/rps-art";
import { KINDS, type Field, type Kind, type Meeting } from "@/features/perabel/simulation/rps/rps-engine";

type Spark = Meeting & { age: number; turn: number };
const SPARK_SECONDS = .45, POP_STEPS = 18;
/** Pictures reach a little past the circle in which units touch. */
const REACH = 1.3;

async function loadImage(source: string) {
  const image = new Image();
  image.src = source;
  await image.decode();
  return image;
}
let pictures: Promise<HTMLImageElement[][]> | undefined;
const loadPictures = () => pictures ??= Promise.all(KINDS.map(kind =>
  Promise.all((kind === 2 ? BLADES : [1]).map((_, blades) => loadImage(kindPicture(kind, blades))))));

/** Draws the field on a canvas. It keeps ready-made pictures, so hundreds of units only copy them. */
export function createScene(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  let images: HTMLImageElement[][] | undefined, sprites: HTMLCanvasElement[][] = [], spriteSize = 0;
  let sparks: Spark[] = [];
  const ready = loadPictures().then(loaded => { images = loaded; });

  function prepare(size: number) {
    if (!images || spriteSize === size) return;
    spriteSize = size;
    sprites = images.map(frames => frames.map(image => {
      const sprite = document.createElement("canvas");
      sprite.width = sprite.height = size;
      sprite.getContext("2d")?.drawImage(image, 0, 0, size, size);
      return sprite;
    }));
  }

  function drawSparks(target: CanvasRenderingContext2D, scale: number, radius: number, seconds: number) {
    sparks = sparks.filter(spark => (spark.age += seconds) < SPARK_SECONDS);
    for (const spark of sparks) {
      const progress = spark.age / SPARK_SECONDS, out = 1 - (1 - progress) ** 3;
      target.setTransform(scale, 0, 0, scale, spark.x * scale, spark.y * scale);
      target.globalAlpha = (1 - progress) * .8;
      target.strokeStyle = KIND_COLORS[spark.winner];
      target.lineWidth = radius * .2 * (1 - progress);
      target.beginPath();
      target.arc(0, 0, radius * (.8 + out * .9), 0, Math.PI * 2);
      target.stroke();
      // Chips of the loser fly apart.
      target.fillStyle = KIND_COLORS[spark.loser];
      for (let i = 0; i < 7; i++) {
        const angle = spark.turn + i * Math.PI * 2 / 7, distance = radius * (.6 + out * 2.2), size = radius * .34 * (1 - progress);
        target.fillRect(Math.cos(angle) * distance - size / 2, Math.sin(angle) * distance - size / 2, size, size);
      }
    }
    target.globalAlpha = 1;
  }

  /** `time` drives small motions such as the snapping blades, `cheer` lets the survivors jump. */
  function draw(field: Field, time: number, seconds: number, { calm, cheer }: { calm: boolean; cheer: boolean }) {
    if (!context) return;
    const scale = canvas.width / field.width, { radius, units } = field, half = radius * REACH;
    prepare(Math.max(1, Math.ceil(half * 2 * scale)));
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    if (!calm) for (const meeting of field.meetings) if (sparks.length < 36) sparks.push({ ...meeting, age: 0, turn: (meeting.x + meeting.y) % 6 });
    field.meetings.length = 0;
    if (!sprites.length) return;

    // All shadows lie on the ground, below everyone.
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.fillStyle = "#00000042";
    context.beginPath();
    for (const { x, y } of units) {
      context.moveTo(x + radius * .85, y + radius * 1.05);
      context.ellipse(x, y + radius * 1.05, radius * .85, radius * .28, 0, 0, Math.PI * 2);
    }
    context.fill();

    for (let i = 0; i < units.length; i++) {
      const unit = units[i], since = field.steps - unit.changed;
      const beat = calm ? 0 : time * 7 + i * 1.7;
      const hop = calm ? 0 : cheer ? Math.abs(Math.sin(beat * .8)) * radius * .9 : Math.abs(Math.sin(beat)) * radius * .14;
      const grow = !calm && since < POP_STEPS ? 1 + Math.sin(since / POP_STEPS * Math.PI) * .45 : 1;
      const lean = calm ? 0 : Math.cos(unit.heading) * .16 + Math.sin(beat) * .07;
      const blades = unit.kind === 2 && !calm ? Math.round((Math.sin(beat * 1.6) + 1) / 2 * (BLADES.length - 1)) : unit.kind === 2 ? 1 : 0;
      const cos = Math.cos(lean) * scale * grow, sin = Math.sin(lean) * scale * grow;
      context.setTransform(cos, sin, -sin, cos, unit.x * scale, (unit.y - hop) * scale);
      context.drawImage(sprites[unit.kind][blades], -half, -half, half * 2, half * 2);
      drawEyes(context, unit.kind, blades, unit.heading, half);
    }
    drawSparks(context, scale, radius, seconds);
  }
  return { draw, ready, clear: () => { sparks = []; } };
}

/** Everyone looks where they are going. */
function drawEyes(context: CanvasRenderingContext2D, kind: Kind, blades: number, heading: number, half: number) {
  const unit = half / 32, lookX = Math.cos(heading) * 2.3, lookY = Math.sin(heading) * 2.3;
  context.fillStyle = "#1d2420";
  context.beginPath();
  for (const [x, y] of eyesOf(kind, blades)) {
    const px = (x - 32 + lookX) * unit, py = (y - 32 + lookY) * unit;
    context.moveTo(px + 3.1 * unit, py);
    context.arc(px, py, 3.1 * unit, 0, Math.PI * 2);
  }
  context.fill();
}
