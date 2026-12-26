// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it } from "vitest";
import UserLibCard from "../components/UserLibCard/UserLibCard.tsx";

afterEach(cleanup);

it("offers the library as a link that names its owner", () => {
  render(
    <MemoryRouter>
      <UserLibCard card={{ username: "marta", freeBookCount: 1 }} />
    </MemoryRouter>,
  );

  const link = screen.getByRole("link", { name: "View library of marta" });
  expect(link.getAttribute("href")).toBe("/users/marta");
});