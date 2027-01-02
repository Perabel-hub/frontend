/**
 * Every piece of the recordings that Skull King uses: its name, the file, from and to in milliseconds, and how it is cleaned.
 * `hp` and `lp` cut what does not belong to the material, `dip` takes a harsh resonance out: [Hz, dB, Q].
 * Recordings that were made close to a microphone carry a rumble below 100 Hz that only tires the ear, so nearly all of them lose it.
 */
const card = { hp: 130, lp: 8200, dip: [3600, -3.5, 0.9] }, tap = { hp: 120, lp: 6800, dip: [3400, -4, 0.9] }, wood = { hp: 95, lp: 4200 };
export const clips = [
  ["slide1", "card-slide-1", 60, 260, card], ["slide2", "card-slide-2", 10, 190, card], ["slide3", "card-slide-3", 0, 210, card], ["slide4", "card-slide-4", 10, 240, card],
  ["slide5", "card-slide-5", 20, 250, card], ["slide6", "card-slide-6", 60, 290, card], ["slide7", "card-slide-7", 150, 450, card], ["slide8", "card-slide-8", 130, 370, card],
  ["tap1", "card-place-1", 100, 290, tap], ["tap2", "card-place-2", 180, 330, tap], ["tap3", "card-place-3", 350, 560, tap], ["tap4", "card-place-4", 250, 440, tap],
  ["shove1", "card-shove-1", 90, 540, card], ["shove2", "card-shove-2", 180, 540, card], ["shove3", "card-shove-3", 100, 480, card], ["shove4", "card-shove-4", 180, 520, card],
  ["fan1", "card-fan-1", 130, 715, { ...card, hp: 220 }], ["fan2", "card-fan-2", 680, 1180, { ...card, hp: 220 }], ["riffle", "card-shuffle", 90, 800, card], ["riffle2", "card-shuffle", 900, 1230, card],
  ["flip1", "bookFlip2", 40, 400, { hp: 300, lp: 7000, dip: [3800, -4, 0.8] }], ["flip2", "bookFlip3", 20, 220, { hp: 300, lp: 7000, dip: [3800, -4, 0.8] }], ["flip3", "bookFlip1", 560, 720, { hp: 300, lp: 7000, dip: [3800, -4, 0.8] }],
  ["rub1", "cards-pack-take-out-1", 20, 330, { hp: 350, lp: 6200, dip: [3600, -5, 0.8] }], ["rub2", "cards-pack-take-out-2", 30, 500, { hp: 350, lp: 6200, dip: [3600, -5, 0.8] }],
  ["token1", "die-throw-1", 145, 300, wood], ["token2", "die-throw-2", 65, 215, wood], ["token3", "die-throw-3", 65, 215, wood], ["token4", "die-throw-4", 115, 270, wood], ["token5", "dice-throw-3", 45, 165, wood], ["token6", "die-throw-2", 218, 340, wood],
  ["board1", "footstep01", 20, 260, wood], ["board2", "footstep04", 20, 260, wood], ["board3", "footstep05", 5, 230, wood], ["board4", "footstep07", 15, 230, wood], ["board5", "footstep09", 5, 218, wood],
  ["thud1", "bookPlace1", 15, 230, { hp: 90, lp: 3600 }], ["thud2", "bookPlace2", 20, 260, { hp: 90, lp: 3600 }], ["thud3", "bookPlace3", 5, 220, { hp: 90, lp: 3600 }],
  ["leather1", "dropLeather", 0, 380, { hp: 110, lp: 5000 }], ["leather2", "handleSmallLeather", 30, 330, { hp: 140, lp: 5200 }], ["leather3", "handleSmallLeather2", 30, 305, { hp: 140, lp: 5200 }],
  ["belt1", "beltHandle1", 60, 260, { hp: 260, lp: 5200 }], ["belt2", "clothBelt", 30, 700, { hp: 220, lp: 4800, dip: [3600, -4, 0.8] }], ["belt3", "clothBelt2", 40, 560, { hp: 220, lp: 4800, dip: [3600, -4, 0.8] }],
  ["cloth1", "cloth1", 60, 620, { hp: 130, lp: 5200 }], ["cloth2", "cloth2", 30, 400, { hp: 130, lp: 5200 }], ["cloth3", "cloth3", 20, 440, { hp: 130, lp: 5200 }], ["cloth4", "cloth4", 0, 370, { hp: 130, lp: 5200 }],
  ["creak1", "creak1", 150, 600, { hp: 140, lp: 2600 }], ["creak2", "creak2", 300, 760, { hp: 140, lp: 2600 }], ["creak3", "creak3", 20, 330, { hp: 140, lp: 2600 }],
  ["hinge", "doorOpen_2", 20, 620, { hp: 110, lp: 3800 }], ["latch", "metalLatch", 30, 230, { hp: 200, lp: 5200, dip: [4200, -4, 0.9] }], ["click1", "metalClick", 70, 190, { hp: 250, lp: 5200 }], ["click2", "metalClick", 240, 420, { hp: 250, lp: 5200 }],
  ["coin1", "handleCoins", 125, 345, { hp: 400, lp: 7600, dip: [5200, -4, 1] }], ["coin2", "handleCoins", 440, 560, { hp: 400, lp: 7600, dip: [5200, -4, 1] }], ["coin3", "handleCoins", 580, 800, { hp: 400, lp: 7600, dip: [5200, -4, 1] }], ["purse", "handleCoins2", 40, 300, { hp: 400, lp: 7000, dip: [4600, -4, 1] }],
  ["disc1", "chips-collide-1", 75, 220, { hp: 400, lp: 7000, dip: [5200, -5, 1] }], ["disc2", "chips-collide-2", 25, 170, { hp: 400, lp: 7000, dip: [5200, -5, 1] }], ["disc3", "chips-stack-1", 60, 220, { hp: 400, lp: 7000, dip: [5200, -5, 1] }],
  ["pot1", "metalPot1", 60, 960, { hp: 150, lp: 3400 }], ["pot2", "metalPot3", 60, 760, { hp: 150, lp: 3000 }], ["scrape", "drawKnife3", 90, 420, { hp: 200, lp: 3600 }],
  ["sweep1", "knifeSlice", 110, 480, { hp: 180, lp: 3000 }], ["sweep2", "knifeSlice2", 0, 480, { hp: 180, lp: 3000 }],
  ["bubble1", "bubble_01", 0, 690, { hp: 120, lp: 3200 }], ["bubble2", "bubble_02", 30, 350, { hp: 120, lp: 3200 }], ["bubble3", "loop_bubbles_02", 200, 1700, { hp: 120, lp: 3200, fade: 200 }], ["bubble4", "loop_bubbles_1", 1100, 2500, { hp: 120, lp: 3200, fade: 200 }],
  ["drop1", "splash_09", 5, 170, { hp: 140, lp: 4000 }], ["drop2", "splash_10", 5, 110, { hp: 140, lp: 4000 }], ["drop3", "splash_10", 125, 300, { hp: 140, lp: 4000 }], ["drop4", "slime_16", 10, 240, { hp: 140, lp: 3600 }],
  ["splash1", "splash_02", 10, 620, { hp: 130, lp: 5200, dip: [3400, -4, 0.8] }], ["splash2", "splash_13", 20, 700, { hp: 130, lp: 5200, dip: [3400, -4, 0.8] }], ["splash3", "splash_08", 20, 600, { hp: 130, lp: 5200, dip: [3400, -5, 0.8] }], ["splash4", "splash_11", 0, 1000, { hp: 130, lp: 5000, dip: [3400, -4, 0.8] }], ["plunge", "splash_04", 0, 640, { hp: 60, lp: 3600 }],
  ["wet1", "slime_15", 10, 430, { hp: 130, lp: 2800 }], ["wet2", "slime_06", 20, 400, { hp: 130, lp: 2800 }],
  ["run1", "loop_water_01", 200, 1900, { hp: 130, lp: 4200, fade: 260 }], ["run2", "loop_water_02", 500, 2500, { hp: 110, lp: 3000, fade: 300 }],
  ["wave1", "wave_01_cc0-11505__transitking__wavesound", 0, 1740, { hp: 90, lp: 5200, fade: 200 }], ["wave3", "wave_03_cc0-11505__transitking__wavesound", 0, 2340, { hp: 90, lp: 4600, fade: 260 }], ["wave4", "wave_04_cc0-11505__transitking__wavesound", 0, 2010, { hp: 90, lp: 4600, fade: 240 }],
];
