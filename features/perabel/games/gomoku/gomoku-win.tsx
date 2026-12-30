import type { CSSProperties } from "react";
import { goldFlecks, winLineAt, winTiming } from "@/features/perabel/games/board/win-timing";

/** When the stone at this place of the row answers. */
export const answersAt = (place: number) => ({ "--at": `${winTiming.start + place * winTiming.step}ms` }) as CSSProperties;

/** The golden line through five in a row, and the flecks that jump off the stones while it is celebrated. */
export function GomokuWin({ size, row, celebrating }: { size: number; row: number[]; celebrating: boolean }) {
  const spot = (index: number) => [index % size + 0.5, Math.floor(index / size) + 0.5];
  const [x, y] = spot(row[0]), [endX, endY] = spot(row.at(-1)!), length = Math.hypot(endX - x, endY - y);
  // Pointed at both ends, which lie just beyond the outer stones
  const from = -0.62, to = length + 0.62, middle = length / 2;
  const blade = (half: number) => `${from},0 ${middle * 0.4},${-half} ${length - middle * 0.4},${-half} ${to},0 ${length - middle * 0.4},${half} ${middle * 0.4},${half}`;
  return <>
    <svg className="gm-winning-line" viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <g transform={`translate(${x} ${y}) rotate(${Math.atan2(endY - y, endX - x) * 180 / Math.PI})`}>
        <g style={{ "--at": `${winLineAt(row.length)}ms`, "--from": `${from}px` } as CSSProperties}>
          <polygon className="gm-winning-edge" points={blade(0.085)} />
          <polygon className="gm-winning-core" points={blade(0.042)} />
        </g>
      </g>
    </svg>
    {celebrating && <div className="gm-flecks" aria-hidden="true">
      {row.flatMap((index, place) => goldFlecks(place).map((fleck, i) => (
        <i key={`${index}/${i}`} data-dark={fleck.dark} style={{
          ...answersAt(place), left: `${spot(index)[0] / size * 100}%`, top: `${spot(index)[1] / size * 100}%`, width: `${fleck.size * 100 / size}%`,
          "--x": `${fleck.x / fleck.size * 100}%`, "--y": `${fleck.y / fleck.size * 100}%`, "--spin": `${fleck.turn}deg`,
        } as CSSProperties} />
      )))}
    </div>}
  </>;
}
