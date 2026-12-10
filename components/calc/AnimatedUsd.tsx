"use client";

import { animate, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { usd } from "@/lib/format";

/** A dollar amount that counts smoothly to its new value when inputs change. */
export function AnimatedUsd({ value }: { value: number }) {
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

  return <>{usd(shown)}</>;
}
