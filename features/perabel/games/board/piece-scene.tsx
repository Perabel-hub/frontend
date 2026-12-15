import { useLayoutEffect, useRef } from "react";
import type { BoardView } from "@/features/perabel/shared/types";
import { createPieceRenderer, type Piece } from "@/features/perabel/games/board/piece-renderer";
import { tap } from "@/features/perabel/games/stones/stone-scene";

type Snapshot = { cells: string; count: number; from?: number; to?: number };

export function PieceScene({ game, flipped }: { game: BoardView; flipped: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const update = useRef<(state: Snapshot) => void>(null);
  const { width, height, type } = game;
  const count = game.moves.length;
  const { from, to } = game.moves.at(-1) ?? {};
  const cells = game.board.map(p => p || "-").join("");

  useLayoutEffect(() => {
    const element = canvas.current!;
    let renderer = createPieceRenderer(element,type,width,height);
    let audio: AudioContext | undefined;
    let previous: Snapshot | undefined;
    let frame = 0;
    let label: Animation | undefined;
    let pieces: Piece[] = [];
    const display = (i: number) => flipped ? width*height-1-i : i;
    const column = (i: number) => display(i)%width + .5;
    const row = (i: number) => Math.floor(display(i)/width) + .5;
    function unlock() {
      if (window.AudioContext) {
        audio = new AudioContext();
        void audio.resume().catch(() => {});
      }
    }
    function resize() {
      if (!renderer || !element.clientWidth) return;
      const ratio = Math.min(2,Math.max(type === "chess" ? 1.5 : 1,devicePixelRatio));
      element.width = Math.round(element.clientWidth*ratio);
      element.height = Math.round(element.clientHeight*ratio);
      renderer.draw(pieces);
      element.dataset.ready = "true";
    }
    function lost(e: Event) {
      e.preventDefault();
      delete element.dataset.ready;
      renderer = undefined;
      label?.cancel();
    }
    function restore() {
      renderer = createPieceRenderer(element,type,width,height);
      resize();
    }
    update.current = state => {
      const before = previous;
      previous = state;
      cancelAnimationFrame(frame);
      label?.cancel();
      const { cells, from, to } = state;
      const move = before && state.count === before.count+1 && to !== undefined && cells[to] !== "-";
      const animate = move && renderer && !matchMedia("(prefers-reduced-motion: reduce)").matches;
      const duration = type === "othello" ? 440 : 250;
      const start = performance.now();
      let sounded = !move;
      if (animate && type === "janggi" && from !== undefined && to !== undefined) {
        const piece = element.parentElement?.querySelectorAll(".board-cell")[display(to)]?.querySelector(".board-piece");
        const dx = (column(from)-column(to))*element.clientWidth/width;
        const dy = (row(from)-row(to))*element.clientHeight/height;
        label = piece?.animate([{translate: dx+"px "+dy+"px"},{translate: "0px 0px"}],
          { duration, easing: "ease-in-out" });
      }
      function draw() {
        const t = animate ? Math.min(1,(performance.now()-start)/duration) : 1;
        const ease = t*t*(3-2*t);
        pieces = [];
        for (let i=0; i<cells.length; i++) {
          const code = cells[i];
          if (code === "-") continue;
          let x = column(i), y = row(i), z = 0, angle = 0;
          if (t < 1 && i === to) {
            if (from !== undefined) {
              x += (column(from)-x)*(1-ease);
              y += (row(from)-y)*(1-ease);
              z = Math.sin(t*Math.PI)*(type === "chess" ? .21 : .055);
            } else z = .5*Math.max(0,1-12*t*t);
          } else if (t < 1 && type === "othello" && before && before.cells[i] !== code && to !== undefined) {
            const delay = .16+.038*Math.hypot(x-column(to),y-row(to));
            const flip = Math.max(0,Math.min(1,(t-delay)/.49));
            angle = Math.PI*(1-flip);
            z = .49*Math.sin(angle);
          }
          pieces.push({code,x,y,z,angle});
        }
        renderer?.draw(pieces);
        if (!sounded && to !== undefined && t >= (type === "othello" ? .29 : .95)) {
          if (audio) tap(audio,cells[to] === "w" || cells[to] === cells[to].toUpperCase());
          sounded = true;
        }
        if (t < 1) frame = requestAnimationFrame(draw);
      }
      draw();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    const desktop = matchMedia("(min-width: 901px) and (pointer: fine)");
    desktop.addEventListener("change", resize);
    element.addEventListener("webglcontextlost",lost);
    element.addEventListener("webglcontextrestored",restore);
    window.addEventListener("pointerdown",unlock,{ once:true });
    return () => {
      cancelAnimationFrame(frame);
      label?.cancel();
      observer.disconnect();
      desktop.removeEventListener("change", resize);
      element.removeEventListener("webglcontextlost",lost);
      element.removeEventListener("webglcontextrestored",restore);
      window.removeEventListener("pointerdown",unlock);
      renderer?.dispose();
      if (audio) void audio.close();
    };
  },[type,width,height,flipped]);

  useLayoutEffect(() => {
    update.current?.({cells,count,from,to});
  },[cells,count,from,to,type,width,height,flipped]);

  return <canvas ref={canvas} className="piece-scene" aria-hidden="true" />;
}
