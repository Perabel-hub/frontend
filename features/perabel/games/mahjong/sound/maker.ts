import { record } from "@/features/perabel/games/mahjong/sound/recipes";

/** Works sounds out beside the page, so that no picture of a show waits for them. */
const desk = self as unknown as { onmessage: (event: MessageEvent<string>) => void; postMessage: (answer: unknown, give: ArrayBuffer[]) => void };
desk.onmessage = ({ data: key }) => { const [name, take] = key.split("#"), { left, right } = record(name, Number(take)); desk.postMessage({ key, left, right }, [left.buffer as ArrayBuffer, right.buffer as ArrayBuffer]); };
