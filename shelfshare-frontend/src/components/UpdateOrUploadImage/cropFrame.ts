export type Frame = { x: number; y: number; width: number; height: number };
export type Bounds = { left: number; top: number; width: number; height: number };

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** Moves the crop frame, keeping it inside the displayed image. */
export function moveFrame(frame: Frame, bounds: Bounds, dx: number, dy: number): Frame {
    return {
        ...frame,
        x: clamp(frame.x + dx, bounds.left, bounds.left + bounds.width - frame.width),
        y: clamp(frame.y + dy, bounds.top, bounds.top + bounds.height - frame.height),
    };
}

/** Resizes the crop frame around its center, keeping the aspect ratio and the image bounds. */
export function resizeFrame(frame: Frame, bounds: Bounds, delta: number, aspectRatio: number, minWidth: number): Frame {
    const maxWidth = Math.min(bounds.width, bounds.height * aspectRatio);
    const width = clamp(frame.width + delta, Math.min(minWidth, maxWidth), maxWidth);
    const height = width / aspectRatio;
    const centered = {
        x: frame.x - (width - frame.width) / 2,
        y: frame.y - (height - frame.height) / 2,
        width,
        height,
    };
    return moveFrame(centered, bounds, 0, 0);
}