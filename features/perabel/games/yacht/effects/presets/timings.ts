/** Everything here is in milliseconds. The page and the table follow the same plan, each with its own clock. */

/** The energy that runs from the chosen line of the score sheet to the dice. */
export const LEAD = 180;
/** How long the show of each line is. */
export const LENGTH: Record<string, number> = {
  ones: 400, twos: 450, threes: 500, fours: 500, fives: 550, sixes: 600, choice: 600,
  fourKind: 1200, fullHouse: 1400, smallStraight: 1100, largeStraight: 1700, yacht: 2800, bonus: 1300, zero: 420,
};
/** When the points leave for the sheet. Those of the finest shows are already on their way while the last light fades. */
const LEAVE: Record<string, number> = { fourKind: 1050, fullHouse: 1230, smallStraight: 980, largeStraight: 1480, yacht: 2350, bonus: 1080 };
export const leaveAt = (category: string) => LEAVE[category] ?? LENGTH[category] ?? 500;
/** The way of the points to their line. */
export const FLIGHT = 480;
/** The points are counted up in this many steps. */
export const COUNTS = 8, COUNT_STEP = 42;
/** The line keeps shining for a moment. */
export const REST = 260;
/** A line that is given up: the nought falls, and that is all. */
export const ZERO_FALL = 200;

/** When the points arrive in their line, counted from the moment at which the server has confirmed them. */
export const arrival = (category: string, points: number) => points ? LEAD + leaveAt(category) + FLIGHT : ZERO_FALL;
/** How long all of it takes. */
export const whole = (category: string, points: number) => points ? arrival(category, points) + COUNTS * COUNT_STEP + REST : LENGTH.zero;
/** The bonus needs no energy from the sheet, because it comes from there. */
export const bonusArrival = leaveAt("bonus") + FLIGHT;
export const bonusWhole = bonusArrival + COUNTS * COUNT_STEP + REST;
