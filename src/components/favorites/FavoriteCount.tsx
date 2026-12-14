"use client";

import { useFavorites, type FavoriteKind } from "./FavoritesProvider";

export function FavoriteCount({ kind, initialCount }: { kind: FavoriteKind; initialCount: number | null }) {
  const favorites = useFavorites();
  if (favorites?.loggedIn === true) {
    return <>{favorites.count(kind)}</>;
  }
  return <>{initialCount ?? "—"}</>;
}
