import { Cormorant_Garamond, Manrope, Pinyon_Script } from "next/font/google";

/** Modern, highly legible sans-serif for navigation, buttons and body text. */
export const manrope = Manrope({
  subsets: ["latin", "latin-ext"],
  variable: "--font-manrope",
  display: "swap",
});

/** Sophisticated serif for headlines. */
export const cormorant = Cormorant_Garamond({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

/** Elegant handwritten script, used only for short identity details. */
export const pinyon = Pinyon_Script({
  subsets: ["latin", "latin-ext"],
  weight: "400",
  variable: "--font-pinyon",
  display: "swap",
});

export const fontVariables = `${manrope.variable} ${cormorant.variable} ${pinyon.variable}`;
