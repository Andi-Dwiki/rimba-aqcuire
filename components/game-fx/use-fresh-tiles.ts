"use client";

import { useEffect, useRef, useState } from "react";

/** How long a newly seen tile keeps its landing animation. */
const HIGHLIGHT_MS = 900;

/**
 * Which board squares appeared since the previous render.
 *
 * This is a read-only diff of the server state used purely to trigger the
 * landing animation — it holds no game state, decides nothing, and feeds only
 * the `fresh` display flag that already exists on PlacedTile. On first load
 * nothing counts as new, so opening a game in progress does not replay every
 * tile that was ever placed.
 */
export function useFreshTiles(labels: string[]): Set<string> {
  const [fresh, setFresh] = useState<Set<string>>(() => new Set());
  const seen = useRef<Set<string> | null>(null);

  // `labels` is a new array each render, so compare by content.
  const key = labels.join(",");

  useEffect(() => {
    const current = new Set(labels);
    const previous = seen.current;
    seen.current = current;

    if (!previous) return;

    const added = [...current].filter((label) => !previous.has(label));
    if (added.length === 0) return;

    setFresh(new Set(added));
    const timer = setTimeout(() => setFresh(new Set()), HIGHLIGHT_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return fresh;
}
