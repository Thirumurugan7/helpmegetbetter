"use client";

import { useEffect } from "react";

/** The "link ready" screen shows once: drop ?new=1 from the address so a refresh or a return opens the answers page. */
export default function DropNewFlag({ slug }: { slug: string }) {
  useEffect(() => {
    if (window.location.search.includes("new=")) window.history.replaceState(null, "", `/${slug}`);
  }, [slug]);
  return null;
}
