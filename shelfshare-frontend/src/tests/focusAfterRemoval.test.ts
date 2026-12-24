// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { focusAfterRemoval } from "../utils/focusAfterRemoval.ts";

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = "";
});

it("focuses the target, or the page content when it is missing", () => {
  vi.useFakeTimers();
  document.body.innerHTML = '<main id="main-content"><h1>Shelf</h1></main>';

  focusAfterRemoval("#main-content h1");
  vi.runAllTimers();
  expect(document.activeElement?.tagName).toBe("H1");

  focusAfterRemoval("#missing");
  vi.runAllTimers();
  expect(document.activeElement?.id).toBe("main-content");
});