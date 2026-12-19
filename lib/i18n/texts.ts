// Dictionaries as flat lists of texts, so each one can be edited on its own.
// A text's key is its path in the dictionary: "hero.lead", "faq.items.0.q"…

type Tree = unknown;

/** Every text in a dictionary, keyed by path. Numbers and booleans are left out. */
export function flatten(tree: Tree, prefix = "", out: Record<string, string> = {}): Record<string, string> {
  if (typeof tree === "string") {
    out[prefix] = tree;
  } else if (tree && typeof tree === "object") {
    for (const [k, v] of Object.entries(tree)) flatten(v, prefix ? `${prefix}.${k}` : k, out);
  }
  return out;
}

/** A copy of the dictionary with the edited texts put in. Keys that aren't texts in it are ignored. */
export function applyTexts<T>(dict: T, edits: Record<string, string>): T {
  const keys = Object.keys(edits);
  if (!keys.length) return dict;
  const copy = structuredClone(dict) as Record<string, unknown>;
  for (const key of keys) {
    const path = key.split(".");
    const last = path.pop()!;
    let node: unknown = copy;
    for (const p of path) node = node && typeof node === "object" ? (node as Record<string, unknown>)[p] : undefined;
    if (node && typeof node === "object" && typeof (node as Record<string, unknown>)[last] === "string" && typeof edits[key] === "string") {
      (node as Record<string, unknown>)[last] = edits[key];
    }
  }
  return copy as T;
}
