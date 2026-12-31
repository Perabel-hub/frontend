import { LIGHTS, sparkAt, sparkLooks, type Spark } from "@/features/perabel/shared/effects/sparks";

const MOST = 320;
/** The same small things for a flat page: they are drawn with the 2D canvas, without the 3D engine. `height` is the height of the canvas in cells, and `left` and `below` are the cells it reaches beyond the lower left corner of the field. */
export function createSparkCanvas(canvas: HTMLCanvasElement, { height, left, below }: { height: number; left: number; below: number }) {
  const c = canvas.getContext("2d");
  let flying: (Spark & { seed: number; age: number })[] = [], frame = 0, before = 0;
  function paint(one: Spark & { seed: number; age: number }, cell: number) {
    const t = one.age, u = t / one.life, { x, y, vx, vy } = sparkAt(one, t, one.seed), speed = Math.hypot(vx, vy), long = one.long ?? 0;
    const size = one.size * (1 + ((one.grown ?? .3) - 1) * u) * Math.min(1, t / .05) * cell, light = sparkLooks.indexOf(one.look) < LIGHTS;
    if (size < .2) return;
    c!.save();
    c!.translate((left + x) * cell, (height - below - y) * cell);
    c!.globalAlpha = Math.min(1, (1 - u) * 2.2);
    c!.globalCompositeOperation = light ? "lighter" : "source-over";
    c!.fillStyle = c!.strokeStyle = one.color;
    if (long && speed > .1) { c!.rotate(Math.atan2(vx, vy)); c!.scale(1, 1 + Math.min(9, long * speed)); }
    else {
      if (one.look !== "pixel" && one.look !== "ring" && one.look !== "bubble") c!.rotate(one.seed * 6.283 + (one.spin ?? 0) * t);
      if (["leaf", "flake", "sprinkle", "bean"].includes(one.look)) c!.scale(.25 + .75 * Math.abs(Math.cos(t * (3 + one.seed * 4))), 1);
    }
    c!.scale(size, size);
    c!.beginPath();
    switch (one.look) {
      case "star": for (let i = 0; i < 8; i++) { const r = i % 2 ? .16 : 1, a = i * Math.PI / 4; c!.lineTo(Math.sin(a) * r, Math.cos(a) * r); } c!.fill(); break;
      case "ring": c!.lineWidth = .1; c!.arc(0, 0, .88, 0, 7); c!.stroke(); break;
      case "bubble": c!.lineWidth = .16; c!.arc(0, 0, .85, 0, 7); c!.stroke(); c!.beginPath(); c!.fillStyle = "#fff"; c!.arc(-.35, -.4, .2, 0, 7); c!.fill(); break;
      case "leaf": for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10, r = .42 + .55 * Math.abs(Math.cos(a * 2.5)); c!.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } c!.fill(); break;
      case "shard": c!.fillRect(-.8, -.8, 1.6, 1.6); c!.fillStyle = "#fff6"; c!.fillRect(-.8, -.8, 1.6, .35); break;
      case "pixel": c!.fillRect(-.9, -.9, 1.8, 1.8); break;
      case "flake": c!.lineWidth = .18; for (let i = 0; i < 3; i++) { c!.rotate(Math.PI / 3); c!.moveTo(0, -1); c!.lineTo(0, 1); } c!.stroke(); break;
      case "sprinkle": c!.lineWidth = .7; c!.lineCap = "round"; c!.moveTo(0, -.6); c!.lineTo(0, .6); c!.stroke(); break;
      case "bean": c!.ellipse(0, 0, .7, 1, 0, 0, 7); c!.fill(); c!.strokeStyle = "#0006"; c!.lineWidth = .14; c!.beginPath(); c!.moveTo(.1, -.8); c!.quadraticCurveTo(-.2, 0, .1, .8); c!.stroke(); break;
      case "streak": c!.ellipse(0, 0, .5, 1, 0, 0, 7); c!.fill(); break;
      default: c!.arc(0, 0, .6, 0, 7); c!.fill(); c!.globalAlpha *= .3; c!.beginPath(); c!.arc(0, 0, 1.15, 0, 7); c!.fill();
    }
    c!.restore();
  }
  function draw(now: number) {
    const passed = Math.min(.05, (now - before) / 1000), ratio = Math.min(2, devicePixelRatio), w = Math.round(canvas.clientWidth * ratio), h = Math.round(canvas.clientHeight * ratio);
    before = now;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    c!.clearRect(0, 0, w, h);
    flying = flying.filter(one => { if ((one.wait ?? 0) > 0) { one.wait! -= passed; return true; } one.age += passed; return one.age < one.life; });
    for (const one of flying) if (!((one.wait ?? 0) > 0)) paint(one, h / height);
    frame = flying.length ? requestAnimationFrame(draw) : 0;
  }
  return {
    add(spark: Spark) {
      if (!c) return;
      if (flying.length >= MOST) flying.shift();
      flying.push({ ...spark, seed: Math.random(), age: 0 });
      if (!frame) { before = performance.now(); frame = requestAnimationFrame(draw); }
    },
    dispose() { cancelAnimationFrame(frame); flying = []; },
  };
}
