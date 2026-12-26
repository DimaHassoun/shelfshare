// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import useViewHeadingFocus from "../hooks/useViewHeadingFocus.ts";

afterEach(cleanup);

function Views({ view }: { view: string }) {
  useViewHeadingFocus(view);
  return <h2 key={view} data-view-heading tabIndex={-1}>{view}</h2>;
}

it("focuses the heading only after the view changes", () => {
  const { rerender } = render(<Views view="choice" />);
  expect(document.activeElement).toBe(document.body);

  rerender(<Views view="form" />);
  expect(document.activeElement?.textContent).toBe("form");
});