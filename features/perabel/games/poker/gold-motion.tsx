"use client";

import { useEffect, useRef, type RefObject } from "react";
import { animate, useReducedMotion } from "motion/react";
import type { PokerView } from "@/features/perabel/shared/types";
import { goldTransfers } from "@/features/perabel/games/poker/gold-transfers";

export function GoldMotion({ game, table }: { game: PokerView; table: RefObject<HTMLElement | null> }) {
  const previous = useRef(game);
  const layer = useRef<HTMLDivElement>(null);
  const running = useRef(new Set<ReturnType<typeof animate>>());
  const reduced = useReducedMotion();

  useEffect(() => {
    const transfers = goldTransfers(previous.current, game);
    previous.current = game;
    const root = table.current;
    const overlay = layer.current;
    const pot = root?.querySelector<HTMLElement>(".pk-pot-amount");
    if (reduced || !root || !overlay || !pot) return;
    const bounds = root.getBoundingClientRect();
    const center = (element: Element) => {
      const box = element.getBoundingClientRect();
      return { x: box.left + box.width / 2 - bounds.left + root.scrollLeft, y: box.top + box.height / 2 - bounds.top + root.scrollTop };
    };
    const target = center(pot);
    for (const transfer of transfers) {
      const seat = Array.from(root.querySelectorAll<HTMLElement>("[data-player-id]")).find((element) => element.dataset.playerId === transfer.playerId);
      if (!seat) continue;
      const player = center(seat.querySelector(".pk-player-name") ?? seat);
      const payout = transfer.kind === "payout";
      const from = payout ? target : player;
      const to = payout ? player : target;
      const token = document.createElement("div");
      token.className = `pk-gold-flight ${payout ? "is-payout" : ""}`;
      for (let index = 0; index < 3; index++) {
        const chip = document.createElement("i");
        chip.style.setProperty("--chip-index", String(index));
        token.append(chip);
      }
      const amount = document.createElement("span");
      amount.textContent = `${payout ? "+" : ""}${transfer.amount.toLocaleString("ko-KR")} G`;
      token.append(amount);
      overlay.append(token);
      const flight = animate(token, {
        x: [from.x, (from.x + to.x) / 2, to.x],
        y: [from.y, Math.min(from.y, to.y) - 35, to.y],
        opacity: [0, 1, 1, 0],
        scale: [0.65, 1.1, 1, 0.8],
      }, { duration: 0.85, delay: payout && transfers.some((item) => item.kind === "bet") ? 0.65 : 0, ease: "easeInOut" });
      running.current.add(flight);
      void flight.then(() => { token.remove(); running.current.delete(flight); });
      const glow = animate(payout ? seat : pot, { filter: ["brightness(1)", "brightness(1.5)", "brightness(1)"] }, { duration: 0.65, delay: payout ? 0.85 : 0.5 });
      running.current.add(glow);
      void glow.then(() => running.current.delete(glow));
    }
  }, [game, reduced, table]);

  useEffect(() => {
    const animations = running.current;
    const overlay = layer.current;
    return () => { animations.forEach((animation) => animation.stop()); animations.clear(); overlay?.replaceChildren(); };
  }, []);

  return <div ref={layer} className="pk-gold-layer" aria-hidden="true" />;
}
