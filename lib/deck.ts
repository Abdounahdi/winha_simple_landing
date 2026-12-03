import deck from "./data/deck.json";

export type PlacedSymbol = { s: string; x: number; y: number; size: number; rot: number };
export type Card = { id: number; symbols: PlacedSymbol[] };

export const CARDS: Card[] = deck.cards;

// Any two cards in the deck share exactly one symbol; this finds it.
export function sharedSymbol(a: Card, b: Card): string {
  const set = new Set(a.symbols.map((p) => p.s));
  const hit = b.symbols.find((p) => set.has(p.s));
  if (!hit) throw new Error(`Cards ${a.id} and ${b.id} share no symbol`);
  return hit.s;
}
