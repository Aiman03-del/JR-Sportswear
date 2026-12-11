"use client";
import { useEffect, useState } from "react";
import { defaultCategories, fetchCategories, type StoreCategory } from "./api";

// Shared categories loader: starts with lib/site.ts defaults (no layout
// flash), then swaps in database categories when they arrive.
let cache: StoreCategory[] | null = null;
let inflight: Promise<StoreCategory[]> | null = null;

export function useCategories(): StoreCategory[] {
  const [cats, setCats] = useState<StoreCategory[]>(cache ?? defaultCategories);
  useEffect(() => {
    if (cache) { setCats(cache); return; }
    inflight ??= fetchCategories().then((r) => (cache = r));
    let live = true;
    inflight.then((r) => live && setCats(r)).catch(() => {});
    return () => { live = false; };
  }, []);
  return cats;
}
