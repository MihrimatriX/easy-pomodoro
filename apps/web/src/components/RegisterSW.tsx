"use client";

import { useEffect } from "react";
import { BASE_PATH } from "@/lib/seo";

export function RegisterSW() {
  useEffect(() => {
    if (process.env.NODE_ENV === "development") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register(`${BASE_PATH}/sw.js`).catch(() => {});
  }, []);
  return null;
}
