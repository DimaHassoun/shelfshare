// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import BookForm from "../components/AddOrEditBook/BookForm.tsx";

afterEach(cleanup);

const noop = () => {};

it("links the form error to its field and focuses it", () => {
  render(
    <BookForm actionType="edit" error="Description is required."
      draft={{ title: "Dune", author: "Herbert", genre: [], description: "", condition: "Good", status: "display", createdAt: "" }}
      onSubmit={noop} onCancel={noop} onFieldChange={noop} onGenreToggle={noop}
      onStatusChange={noop} onPriceChange={noop} onPhotoChange={noop} onErrorClear={noop} />,
  );

  const field = screen.getByPlaceholderText("What should its next reader know?");
  expect(field.getAttribute("aria-invalid")).toBe("true");
  expect(document.activeElement).toBe(field);
});