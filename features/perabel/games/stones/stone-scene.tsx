import { useLayoutEffect, useRef } from "react";
import { createRenderer } from "@/features/perabel/games/stones/renderer";
import "@/features/perabel/games/stones/stone-scene.css";

type Props = {
  size: number;
  board: (number | string)[];
  moves: number;
  last?: number;
  dead?: number[];
};

// A short hard click and the slower resonance of the wooden board.
export function tap(audio: AudioContext, white: boolean) {
  if (audio.state !== "running" || document.hidden) return;
  const now = audio.currentTime;
  for (const [hz, volume, decay] of [[580, .08, .11], [1480, .085, .048], [3250, .04, .019]]) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = hz * (white ? 1.08 : 1);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(.0001, now + decay);
    osc.connect(gain).connect(audio.destination);
    osc.start(now);
    osc.stop(now + decay);
  }
}

export function StoneScene({ size, board, moves, last = -1, dead }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const render = useRef<(position: string, moves: number, last: number) => void>(null);
  const position = board.map((p, i) => !p || dead?.includes(i) ? "0" : p === 1 || p === "b" ? "1" : "2").join("");

  useLayoutEffect(() => {
    const element = canvas.current!;
    let renderer = createRenderer(element, size);
    let audio: AudioContext | undefined;
    let previous: number | undefined;
    let frame = 0;
    let instances: number[] = [];
    function unlock() {
      if (!window.AudioContext) return;
      audio ??= new AudioContext();
      if (audio.state === "suspended") void audio.resume().catch(() => {});
    }
    function resize() {
      const side = Math.min(2048, Math.round(element.clientWidth * Math.min(2, devicePixelRatio)));
      if (!side || !renderer) return;
      element.width = element.height = side;
      renderer.draw(0);
      element.dataset.ready = "true";
    }
    function lost(event: Event) {
      event.preventDefault();
      delete element.dataset.ready;
      renderer = undefined;
    }
    function restore() {
      renderer = createRenderer(element, size);
      renderer?.upload(instances);
      resize();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    element.addEventListener("webglcontextlost", lost);
    element.addEventListener("webglcontextrestored", restore);
    window.addEventListener("pointerdown", unlock, { once: true });
    render.current = (cells, count, index) => {
      cancelAnimationFrame(frame);
      const placed = previous !== undefined && count === previous + 1 && Number(cells[index]) > 0;
      previous = count;
      instances = [];
      for (let i = 0; i < cells.length; i++) {
        if (cells[i] !== "0" && i !== index)
          instances.push(i % size, Math.floor(i / size), Number(cells[i]) - 1, 0);
      }
      // Draw the falling stone last so it can pass in front of its neighbours.
      if (Number(cells[index]) > 0)
        instances.push(index % size, Math.floor(index / size), Number(cells[index]) - 1, 1);
      renderer?.upload(instances);
      const animate = placed && renderer && !matchMedia("(prefers-reduced-motion: reduce)").matches;
      const start = performance.now();
      let sounded = !placed;
      function draw() {
        const t = animate ? (performance.now() - start) / 115 : 2;
        if (t >= 1 && !sounded) {
          if (audio) tap(audio, cells[index] === "2");
          sounded = true;
        }
        const z = t < 1 ? .86 * (1 - t*t) : Math.max(0, .06 - .67*(t-1.3)**2);
        renderer?.draw(z);
        if (t < 1.61) frame = requestAnimationFrame(draw);
      }
      draw();
    };
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("pointerdown", unlock);
      element.removeEventListener("webglcontextlost", lost);
      element.removeEventListener("webglcontextrestored", restore);
      renderer?.dispose();
      if (audio) void audio.close();
    };
  }, [size]);

  useLayoutEffect(() => {
    render.current?.(position, moves, last);
  }, [position, moves, last, size]);

  return <canvas ref={canvas} className="stone-scene" aria-hidden="true" />;
}
