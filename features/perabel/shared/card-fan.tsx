"use client";

import { motion, useReducedMotion } from "motion/react";
import "@/features/perabel/shared/card-fan.css";

export function CardFan() {
  const reduced = useReducedMotion();
  return (
    <div className="pb-card-fan" aria-hidden="true">
      <div className="pb-card-orbit" />
      {[{ rank: "K", suit: "♣", rotation: -22 }, { rank: "A", suit: "♥", rotation: -4 }, { rank: "A", suit: "♠", rotation: 17 }].map(({ rank, suit, rotation }, index) => (
        <motion.div
          key={suit}
          className={`pb-display-card ${suit === "♥" ? "is-red" : ""}`}
          initial={reduced ? false : { opacity: 0, y: 45, rotate: 0 }}
          animate={{ opacity: 1, y: 0, rotate: rotation }}
          transition={{ type: "spring", stiffness: 100, damping: 18, delay: reduced ? 0 : 0.15 + index * 0.12 }}
        >
          <span>{rank}<small>{suit}</small></span>
          <b>{suit}</b>
          <span>{rank}<small>{suit}</small></span>
        </motion.div>
      ))}
      <span className="pb-display-chip">P</span>
    </div>
  );
}
