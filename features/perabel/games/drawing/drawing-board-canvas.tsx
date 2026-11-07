"use client";

import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import type { GameClient } from "../../shared/room-socket";
import type { DrawingGame, Stroke } from "../../shared/types";

import { Stage, Layer, Image as KonvaImage } from "react-konva";
import type Konva from "konva";
import { paint } from "./canvas-paint";

type Preview = { id: number; version: number; stroke: Stroke };

export function DrawingBoard({
  game,
  enabled,
  color,
  width,
  tool,
  client,
}: {
  game: DrawingGame;
  enabled: boolean;
  color: string;
  width: number;
  tool: NonNullable<Stroke["tool"]>;
  client: GameClient;
}) {
  const container = useRef<HTMLDivElement>(null);
  const image = useRef<Konva.Image>(null);
  const [size, setSize] = useState({ width: 1000, height: 650 });
  const canvas = useRef<HTMLCanvasElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  const rendered = useRef({ turnId: "", version: -1, count: 0 });
  const previous = useRef<{
    x: number;
    y: number;
    time: number;
    pointerId: number;
    version: number;
  } | null>(null);
  const sequence = useRef(0);
  const [previews, setPreviews] = useState<Preview[]>([]);

  useLayoutEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    const last = rendered.current;
    const reset =
      last.turnId !== game.turnId ||
      last.version !== game.canvasVersion ||
      last.count > game.strokes.length;
    if (reset) {
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, 1000, 650);
      last.count = 0;
    }
    for (let i = last.count; i < game.strokes.length; i++)
      paint(context, game.strokes[i]);
    rendered.current = {
      turnId: game.turnId,
      version: game.canvasVersion,
      count: game.strokes.length,
    };
  }, [game.turnId, game.canvasVersion, game.strokes]);

  useLayoutEffect(() => {
    const context = overlay.current?.getContext("2d");
    if (!context) return;
    context.clearRect(0, 0, 1000, 650);
    if (enabled && previews.length && canvas.current) {
      context.drawImage(canvas.current, 0, 0);
      previews
        .filter((p) => p.version === game.canvasVersion)
        .forEach((p) => paint(context, p.stroke));
    }
  }, [previews, enabled, game.canvasVersion, game.strokes]);

  useLayoutEffect(() => {
    const element = container.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) =>
      setSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      }),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    const source =
      enabled && previews.length ? overlay.current : canvas.current;
    if (source && image.current) {
      image.current.image(source);
      image.current.getLayer()?.batchDraw();
    }
  }, [enabled, previews, game.strokes, game.canvasVersion]);
  function point(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(
        0,
        Math.min(1000, ((event.clientX - rect.left) / rect.width) * 1000),
      ),
      y: Math.max(
        0,
        Math.min(650, ((event.clientY - rect.top) / rect.height) * 650),
      ),
    };
  }

  function send(stroke: Stroke) {
    const id = ++sequence.current;
    setPreviews((items) => [
      ...items,
      { id, version: game.canvasVersion, stroke },
    ]);
    // The authoritative stroke broadcast arrives before its acknowledgement.
    // Failed requests remove the preview instead of leaving an unsynchronized mark.
    void client.draw(game.turnId, game.canvasVersion, stroke).finally(() => {
      setPreviews((items) => items.filter((item) => item.id !== id));
    });
  }

  function begin(event: PointerEvent<HTMLDivElement>) {
    if (!enabled || !event.isPrimary || event.button !== 0 || previous.current)
      return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const p = point(event);
    if (tool === "fill") {
      send({ x1: p.x, y1: p.y, x2: p.x, y2: p.y, color, width, tool });
      return;
    }
    previous.current = {
      ...p,
      time: performance.now(),
      pointerId: event.pointerId,
      version: game.canvasVersion,
    };
    send({ x1: p.x, y1: p.y, x2: p.x, y2: p.y, color, width, tool });
  }

  function move(event: PointerEvent<HTMLDivElement>, finish = false) {
    const last = previous.current;
    if (!last || last.pointerId !== event.pointerId) return;
    if (!enabled || last.version !== game.canvasVersion) {
      previous.current = null;
      return;
    }
    const time = performance.now();
    if (!finish && time - last.time < 20) return;
    const p = point(event);
    if (p.x !== last.x || p.y !== last.y)
      send({ x1: last.x, y1: last.y, x2: p.x, y2: p.y, color, width, tool });
    previous.current = finish ? null : { ...last, ...p, time };
  }

  return (
    <div
      ref={container}
      className={`pb-board ${enabled ? "pb-board-active" : ""}`}
    >
      <canvas
        style={{ display: "none" }}
        ref={canvas}
        width={1000}
        height={650}
        aria-hidden="true"
      />
      <canvas
        style={{ display: "none" }}
        ref={overlay}
        width={1000}
        height={650}
        aria-hidden="true"
      />
      <Stage
        style={{ position: "absolute", inset: 0 }}
        width={size.width}
        height={size.height}
        scaleX={size.width / 1000}
        scaleY={size.height / 650}
      >
        <Layer listening={false}>
          <KonvaImage image={undefined} ref={image} width={1000} height={650} />
        </Layer>
      </Stage>
      <div
        className="pb-board-overlay"
        role="img"
        aria-label={
          enabled ? "마우스나 터치로 그림을 그리는 영역" : "실시간 공유 그림판"
        }
        onPointerDown={begin}
        onPointerMove={(e) => move(e)}
        onPointerUp={(e) => move(e, true)}
        onPointerCancel={() => {
          previous.current = null;
        }}
        onLostPointerCapture={() => {
          previous.current = null;
        }}
      />
    </div>
  );
}
