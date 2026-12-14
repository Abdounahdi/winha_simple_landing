// Language-independent data for the game modes on /how-to-play.
// The rules text for each mode lives in the dictionaries (howToPlay.modes), in the same order.

export type ModeData = {
  /** Pawn colour, like the pawns on the rules sheet. */
  pawn: string;
  /** YouTube video id, shown in a 9:16 frame. */
  video: string;
};

const PLACEHOLDER_VIDEO = "vxiG8wKqATc"; // [placeholder] replace with each mode's own video

export const MODES: ModeData[] = [
  { pawn: "#e8262b", video: PLACEHOLDER_VIDEO },
  { pawn: "#1d4cc0", video: PLACEHOLDER_VIDEO },
  { pawn: "#3fa535", video: PLACEHOLDER_VIDEO },
  { pawn: "#fdca04", video: PLACEHOLDER_VIDEO },
  { pawn: "#f8ab95", video: PLACEHOLDER_VIDEO },
  { pawn: "#66c7f4", video: PLACEHOLDER_VIDEO },
  { pawn: "#8a3fc6", video: PLACEHOLDER_VIDEO },
];
