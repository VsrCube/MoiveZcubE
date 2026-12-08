import { useCallback } from "react";
import { useNavigate } from "react-router-dom";

/**
 * Direct router navigation paired with PageTransition's compositor entry
 * animation to avoid conflicting double-transitions.
 */
export function useViewNavigate() {
  const navigate = useNavigate();

  return useCallback(
    (to, { replace = false, state } = {}) => {
      navigate(to, { replace, state });
    },
    [navigate]
  );
}
