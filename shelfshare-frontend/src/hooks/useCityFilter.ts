import { useState } from "react";
import { findCityOption, type CityOption } from "../utils/cityOptions.ts";

/**
 * Typed city text that must resolve to a listed city before it becomes a filter.
 * cityCode is the value in the URL; onChange is called with the new code, or undefined to clear.
 */
export default function useCityFilter(
  cityCode: number | undefined,
  options: CityOption[],
  onChange: (code: number | undefined) => void,
) {
  const [text, setText] = useState("");
  const [synced, setSynced] = useState("");

  // Render-time sync, so back/forward and "clear filters" update the input.
  const key = `${cityCode ?? ""}|${options.length}`;
  if (key !== synced) {
    setSynced(key);
    if (cityCode === undefined) setText("");
    else {
      const option = options.find((o) => o.code === cityCode);
      if (option) setText(option.label);
    }
  }

  function onTextChange(next: string) {
    setText(next);
    if (!next.trim()) {
      if (cityCode !== undefined) onChange(undefined);
      return;
    }
    const match = findCityOption(options, next);
    if (match && match.code !== cityCode) onChange(match.code);
  }

  /** Drops half-typed text that never became a filter. */
  const reset = () => setText("");

  return { text, onTextChange, reset };
}