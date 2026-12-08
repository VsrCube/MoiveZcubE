import React, { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown } from "./AnimatedIcons";

export default function AnimatedSelect({
  id,
  value,
  onChange,
  options,
  ariaLabel,
  placeholder = "Select...",
  minWidth = 170,
  fullWidth = false,
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const autoId = useId();
  const listboxId = `${id || autoId}-listbox`;
  const prefersReduced = useReducedMotion();

  const normalized = options.map((opt) =>
    typeof opt === "string" ? { value: opt, label: opt } : opt
  );
  const selected = normalized.find((o) => o.value === value) || normalized[0];

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const handleSelect = (val) => {
    onChange(val);
    setOpen(false);
  };

  return (
    <div
      ref={rootRef}
      className="animated-select-root"
      style={{ width: fullWidth ? "100%" : "auto", minWidth: fullWidth ? undefined : minWidth }}
    >
      <button
        id={id}
        type="button"
        className={`animated-select-trigger ${open ? "is-open" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-label={ariaLabel}
        onClick={() => setOpen((v) => !v)}
      >
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {selected ? selected.label : placeholder}
        </span>
        <span
          aria-hidden="true"
          className="animated-select-arrow"
          style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)" }}
        >
          <ChevronDown size={15} />
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel}
            className="animated-select-menu"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -10, scaleY: 0.82 }}
            animate={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0, scaleY: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -10, scaleY: 0.82 }}
            transition={{ duration: prefersReduced ? 0.08 : 0.24, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: "top center" }}
          >
            {normalized.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <li key={opt.value} role="none">
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`animated-select-option ${isSelected ? "is-selected" : ""}`}
                    onClick={() => handleSelect(opt.value)}
                  >
                    <span>{opt.label}</span>
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

