import { useCallback } from "react";
import { useNavigate } from "react-router-dom";

export function useViewNavigate() {
  const navigate = useNavigate();

  return useCallback(
    (to, { replace = false, state } = {}) => {
      navigate(to, { replace, state });
    },
    [navigate]
  );
}
