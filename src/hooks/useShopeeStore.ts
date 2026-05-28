"use client";

import { useCallback, useEffect, useState } from "react";

export type SavedItem = {
  id: string; // uuid
  productUrl: string;
  affiliateUrl: string;
  title: string;
  image: string | null;
  pricePromo: string;
  caption: string;
  createdAt: number;
};

const KEY = "cuan.shopee.items.v1";
const EVENT = "cuan:shopee-changed";

function read(): SavedItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const p = JSON.parse(raw) as unknown;
    if (!Array.isArray(p)) return [];
    return p.filter((x): x is SavedItem =>
      !!x && typeof (x as SavedItem).id === "string"
    );
  } catch {
    return [];
  }
}

function write(items: SavedItem[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new CustomEvent(EVENT));
}

export function useShopeeStore() {
  const [items, setItems] = useState<SavedItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setItems(read());
    setHydrated(true);
    const sync = () => setItems(read());
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const add = useCallback((item: Omit<SavedItem, "id" | "createdAt">) => {
    const next: SavedItem[] = [
      ...read(),
      { ...item, id: cryptoRandomId(), createdAt: Date.now() },
    ];
    write(next);
    setItems(next);
  }, []);

  const remove = useCallback((id: string) => {
    const next = read().filter((x) => x.id !== id);
    write(next);
    setItems(next);
  }, []);

  const clear = useCallback(() => {
    write([]);
    setItems([]);
  }, []);

  return { items, add, remove, clear, hydrated };
}

function cryptoRandomId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
}
