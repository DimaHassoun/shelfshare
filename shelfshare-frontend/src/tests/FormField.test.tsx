// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import FormField from "../components/FormField/FormField.tsx";

afterEach(cleanup);

it("links the error to the input and keeps the name clean", () => {
  render(<FormField label="Email" error="Invalid email address" />);

  const input = screen.getByRole("textbox", { name: "Email" });
  const errorId = input.getAttribute("aria-describedby") ?? "";

  expect(input.getAttribute("aria-invalid")).toBe("true");
  expect(document.getElementById(errorId)?.textContent).toBe("Invalid email address");
});