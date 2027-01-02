import { Yeon_Sung } from "next/font/google";

/** Korean letters as a broad brush writes them (SIL Open Font License). Only the files whose letters are needed are downloaded, and only once a table asks for them. */
export const brushFont = Yeon_Sung({ weight: "400", preload: false, display: "swap", fallback: ["Gungsuh", "Kaiti SC", "Noto Serif KR", "Batang", "Yu Mincho", "serif"] });
/** Waits until these letters can be painted. Without a connection the letters of the device have to do. */
export const loadBrushFont = (text: string) => document.fonts.load(`80px ${brushFont.style.fontFamily}`, text).then(() => {}, () => {});
