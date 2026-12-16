// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import useCityFilter from "../hooks/useCityFilter.ts";
import { buildCityOptions } from "../utils/cityOptions.ts";

const options = buildCityOptions([
  { code: 4000, nameEn: "Haifa", nameHe: "חיפה" },
  { code: 3000, nameEn: "Jerusalem", nameHe: "ירושלים" },
]);

describe("useCityFilter", () => {
  it("shows the label of the code that is already in the URL", () => {
    const { result } = renderHook(() => useCityFilter(4000, options, vi.fn()));
    expect(result.current.text).toBe("Haifa · חיפה");
  });

  it("reports a code only when the typed text resolves to a listed city", () => {
    const onChange = vi.fn();
    const { result } = renderHook(() => useCityFilter(undefined, options, onChange));

    act(() => result.current.onTextChange("Hai"));
    expect(onChange).not.toHaveBeenCalled();
    expect(result.current.text).toBe("Hai"); // the user can keep typing

    act(() => result.current.onTextChange("Haifa · חיפה"));
    expect(onChange).toHaveBeenCalledWith(4000);
  });

  it("clears the filter when the text is emptied, but not when there was none", () => {
    const onChange = vi.fn();
    const withCode = renderHook(() => useCityFilter(4000, options, onChange));
    act(() => withCode.result.current.onTextChange(""));
    expect(onChange).toHaveBeenCalledWith(undefined);

    onChange.mockClear();
    const without = renderHook(() => useCityFilter(undefined, options, onChange));
    act(() => without.result.current.onTextChange(""));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("clears the text when the URL value is removed (clear filters, back button)", () => {
    const { result, rerender } = renderHook(({ code }) => useCityFilter(code, options, vi.fn()), {
      initialProps: { code: 4000 as number | undefined },
    });
    expect(result.current.text).toBe("Haifa · חיפה");
    rerender({ code: undefined });
    expect(result.current.text).toBe("");
  });
});