// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it } from "vitest";
import AccessibilityPage from "../pages/AccessibilityPage/AccessibilityPage.tsx";
import { CONTACT_EMAIL } from "../constants/contact.ts";

afterEach(cleanup);

it("has a heading and a way to report a problem", () => {
  render(<MemoryRouter><AccessibilityPage /></MemoryRouter>);

  expect(screen.getByRole("heading", { level: 1, name: "Accessibility statement" })).toBeTruthy();
  expect(screen.getByRole("link", { name: CONTACT_EMAIL }).getAttribute("href")).toBe(`mailto:${CONTACT_EMAIL}`);
});