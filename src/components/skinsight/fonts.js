import { Inter, Space_Grotesk } from "next/font/google";
export const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
export const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-display" });
/** Put this on the outermost element of each SkinSight page. */
export const fontVars = `${inter.variable} ${spaceGrotesk.variable}`;
