import React, { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";

/**
 * Single crisp compositor entry animation respecting prefers-reduced-motion
 * and routing keyboard focus to the newly entered view's primary heading.
 */
export default function PageTransition({ children, className = "" }) {
  const prefersReduced = useReducedMotion();
  const wrapperRef = useRef(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
    const h1 = wrapperRef.current?.querySelector("h1");
    if (h1) {
      if (!h1.hasAttribute("tabindex")) h1.setAttribute("tabindex", "-1");
      h1.focus({ preventScroll: true });
    }
  }, []);

  return (
    <motion.div
      ref={wrapperRef}
      className={className}
      initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReduced ? 0.05 : 0.18, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
