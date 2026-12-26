import { expect, it } from "vitest";
import { moveFrame, resizeFrame } from "../components/UpdateOrUploadImage/cropFrame";


const bounds = { left: 30, top: 0, width: 300, height: 300 };
const frame = { x: 100, y: 50, width: 180, height: 180 };

it("keeps a moved frame inside the image", () => {
  expect(moveFrame(frame, bounds, -500, 500)).toMatchObject({ x: 30, y: 120 });
});

it("limits resizing to the image and the minimum width", () => {
  expect(resizeFrame(frame, bounds, 1000, 1, 80)).toEqual({ x: 30, y: 0, width: 300, height: 300 });
  expect(resizeFrame(frame, bounds, -1000, 1, 80)).toMatchObject({ width: 80, height: 80 });
});