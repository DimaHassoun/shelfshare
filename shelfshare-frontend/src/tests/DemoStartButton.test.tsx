// @vitest-environment jsdom
import { configureStore } from "@reduxjs/toolkit";
import { cleanup, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, expect, it } from "vitest";
import configReducer from "../Store/sliceConfig.ts";
import DemoStartButton from "../components/DemoStartButton/DemoStartButton.tsx";

afterEach(cleanup);

function renderWith(demoMode: boolean) {
  const store = configureStore({
    reducer: { config: configReducer },
    preloadedState: { config: { status: "succeeded" as const, demoMode, deletionGraceHours: 2 } },
  });
  render(<Provider store={store}><DemoStartButton /></Provider>);
}

it("is absent outside demo mode", () => {
  renderWith(false);
  expect(screen.queryByRole("button")).toBeNull();
});

it("is offered in demo mode", () => {
  renderWith(true);
  expect(screen.getByRole("button", { name: "Try the demo" })).toBeTruthy();
});