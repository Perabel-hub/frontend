const second = (piece: string) => piece !== piece.toUpperCase();
/** The diagonals that are drawn in the two palaces. */
const palaceLines = [[3, 13, 23], [5, 13, 21], [66, 76, 86], [68, 76, 84]];
const inPalace = (x: number, y: number, han: boolean) => x >= 3 && x <= 5 && (han ? y >= 0 && y <= 2 : y >= 7 && y <= 9);

/** Every place this piece can go to or take on, whether or not its own king is safe afterwards. The server applies the same rules. */
export function janggiReach(board: string[], from: number): number[] {
  const piece = board[from];
  if (!piece) return [];
  const han = second(piece), kind = piece.toLowerCase(), x = from % 9, y = Math.floor(from / 9), out = new Set<number>();
  const at = (tx: number, ty: number) => (tx < 0 || tx >= 9 || ty < 0 || ty >= 10 ? -1 : ty * 9 + tx);
  const add = (to: number) => { if (to >= 0 && (!board[to] || second(board[to]) !== han)) out.add(to); };
  const slants = palaceLines.flatMap(line => {
    const i = line.indexOf(from);
    return i < 0 ? [] : [line[i - 1], line[i + 1]].filter(to => to !== undefined);
  });
  const sides = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  if (kind === "k" || kind === "a") {
    for (const to of [...sides.map(([dx, dy]) => at(x + dx, y + dy)), ...slants]) if (to >= 0 && inPalace(to % 9, Math.floor(to / 9), han)) add(to);
  } else if (kind === "p") {
    const ahead = han ? 1 : -1;
    for (const to of [at(x - 1, y), at(x + 1, y), at(x, y + ahead), ...slants.filter(to => Math.floor(to / 9) === y + ahead)]) add(to);
  } else if (kind === "n" || kind === "e") {
    // One step straight, then one or two along a diagonal; anything on the way blocks it.
    for (const [dx, dy] of sides) for (const turn of [-1, 1]) {
      const sx = dx || turn, sy = dy || turn, steps = kind === "n" ? 1 : 2;
      if (board[at(x + dx, y + dy)] || at(x + dx, y + dy) < 0) continue;
      if (steps === 2) { const way = at(x + dx + sx, y + dy + sy); if (way < 0 || board[way]) continue; }
      add(at(x + dx + sx * steps, y + dy + sy * steps));
    }
  } else {
    const ways = sides.map(([dx, dy]) => {
      const way: number[] = [];
      for (let k = 1, to = at(x + dx, y + dy); to >= 0; to = at(x + dx * ++k, y + dy * k)) way.push(to);
      return way;
    });
    for (const line of palaceLines) {
      const i = line.indexOf(from);
      if (i >= 0) ways.push(line.slice(i + 1), line.slice(0, i).reverse());
    }
    for (const way of ways) {
      let jumped = kind === "r";
      for (const to of way) {
        const cannon = kind === "c" && board[to]?.toLowerCase() === "c";
        if (!jumped) {
          if (cannon) break;
          jumped = !!board[to];
          continue;
        }
        if (!cannon) add(to);
        if (board[to]) break;
      }
    }
  }
  return [...out];
}
