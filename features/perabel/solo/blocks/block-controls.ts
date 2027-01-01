import type { BlockAction } from "@/features/perabel/solo/blocks/block-engine";

export const labels = {
  left: "왼쪽 이동", right: "오른쪽 이동", down: "소프트 드롭", drop: "하드 드롭",
  counter: "왼쪽 회전", turn: "오른쪽 회전", flip: "180도 회전", hold: "홀드", restart: "재시작",
};
export type Binding = keyof typeof labels;
export const actions = Object.keys(labels) as Binding[];
export const sliders = {
  das: { label: "DAS", hint: "좌우 반복 시작까지", min: 0, max: 300, step: 5 },
  arr: { label: "ARR", hint: "반복 간격 · 0이면 끝까지", min: 0, max: 100, step: 1 },
  speed: { label: "소프트 드롭", hint: "맨 오른쪽(∞)은 바닥까지 바로 내려가요", min: 2, max: 61, step: 1 },
  ambience: { label: "환경음", hint: "테마별 주변 소리", min: 0, max: 100, step: 5 },
  music: { label: "배경음악", hint: "Prism Drift · Suno", min: 0, max: 100, step: 5 },
  volume: { label: "효과음", hint: "효과음 크기", min: 0, max: 100, step: 5 },
};
/** The right end of the soft drop: the block is at the ground at once, but still loose. */
export const INSTANT = sliders.speed.max;
const rowMs = (speed: number) => (speed >= INSTANT ? 0 : 1000 / speed);
export type Controls = Record<keyof typeof sliders, number> & { keys: Record<Binding, string> };
export const defaults: Controls = {
  keys: { left: "ArrowLeft", right: "ArrowRight", down: "ArrowDown", drop: "Space", turn: "ArrowUp", counter: "KeyZ", flip: "KeyA", hold: "KeyC", restart: "KeyR" },
  das: 140, arr: 30, speed: 25, volume: 60, ambience: 60, music: 30,
};

const names: Record<string, string> = {
  ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑", ArrowDown: "↓", ShiftLeft: "L Shift", ShiftRight: "R Shift",
  Comma: ",", Period: ".", Slash: "/", Backslash: "\\", Semicolon: ";", Quote: "'", Minus: "-", Equal: "=", Backquote: "`", BracketLeft: "[", BracketRight: "]",
};
export const keyName = (code: string) => names[code] ?? code.replace(/^(Key|Digit)/, "");
export const bindable = (code: string) => (Object.hasOwn(names, code) ||
  /^(Key[A-Z]|Digit\d|Space|Enter|Backspace|Home|End|PageUp|PageDown|Insert|Delete|Numpad(\d|Add|Subtract|Multiply|Divide|Decimal|Enter))$/.test(code));

export function bind(keys: Controls["keys"], action: Binding, code: string) {
  const other = actions.find(name => keys[name] === code);
  // Swapping keeps every action accessible even when its new key was in use.
  return { ...keys, ...(other && { [other]: keys[action] }), [action]: code };
}

export const storageKey = "perabel:blocks-controls";
export function readControls(): Controls {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    if (!saved) return defaults;
    saved.ambience ??= saved.volume;
    saved.music ??= saved.volume === 0 ? 0 : defaults.music;
    saved.keys.restart ??= Object.values(saved.keys).includes("KeyR") ? "KeyP" : "KeyR";
    const keys = actions.map(name => saved.keys[name]);
    if (!keys.every(code => typeof code === "string" && bindable(code)) || new Set(keys).size !== actions.length) return defaults;
    for (const [name, { min, max, step }] of Object.entries(sliders)) {
      const n = saved[name];
      if (!Number.isInteger(n) || n < min || n > max || (n - min) % step) return defaults;
    }
    return saved;
  } catch { return defaults; }
}

type Repeat = "left" | "right" | "down";
type Move = (action: BlockAction, count: number) => void;

/** Keyboard and touch share clocks. The most recently pressed direction wins. */
export function createRepeater() {
  const held = new Map<string, Repeat>();
  let horizontal: Repeat | undefined;
  let nextMove = 0, nextDown = 0;
  return {
    get dropping() { return [...held.values()].includes("down"); },
    press(id: string, action: BlockAction, now: number, controls: Controls, move: Move) {
      if (held.has(id)) return;
      move(action, action === "down" && controls.speed >= INSTANT ? Infinity : 1);
      if (action !== "left" && action !== "right" && action !== "down") return;
      held.set(id, action);
      if (action === "down") nextDown = now + rowMs(controls.speed);
      else {
        horizontal = action;
        nextMove = now + controls.das;
      }
    },
    release(id: string, now: number, controls: Controls, move: Move) {
      if (!held.delete(id)) return;
      const previous = horizontal;
      horizontal = [...held.values()].reverse().find(action => action !== "down");
      if (horizontal && previous !== horizontal) {
        move(horizontal, 1);
        nextMove = now + controls.das;
      }
    },
    tick(now: number, { arr, speed }: Controls, move: Move, repeatDown = true) {
      if (horizontal && now >= nextMove) {
        const count = arr ? 1 + Math.floor((now - nextMove) / arr) : Infinity;
        move(horizontal, count);
        nextMove = arr ? nextMove + count * arr : now;
      }
      if (repeatDown && held.size && now >= nextDown && this.dropping) {
        const row = rowMs(speed), count = row ? 1 + Math.floor((now - nextDown) / row) : Infinity;
        move("down", count);
        nextDown = row ? nextDown + count * row : now;
      }
    },
    reset() {
      held.clear();
      horizontal = undefined;
    },
  };
}
