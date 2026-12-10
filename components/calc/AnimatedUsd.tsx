"use client";

import { animate, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { money, type Currency } from "@/lib/money";

/** A money amount (given in USD) that counts smoothly to its new value, shown in the chosen currency. */
export function AnimatedUsd({ value, cur = "USD" }: { value: number; cur?: Currency }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(value);
  const from = useRef(value);

  useEffect(() => {
    if (reduce) {
      setShown(value);
      from.current = value;
      return;
    }
    const controls = animate(from.current, value, {
      duration: 0.45,
      ease: "easeOut",
      onUpdate: setShown,
    });
    from.current = value;
    return () => controls.stop();
  }, [value, reduce]);

  return <>{money(shown, cur)}</>;
}
