//imports
import { useEffect, useRef, useState } from "react";
import { Check, ImagePlus, Move, RotateCcw, X } from "lucide-react";
import { moveFrame, resizeFrame } from "./cropFrame.ts";
import styles from "./UpdateUploadImage.module.css";
import Modal from "../Modal/Modal.tsx";

// The output width stays fixed; its height is derived from the selected crop aspect ratio.
const CROP_WIDTH = 512;
const INITIAL_FRAME_WIDTH = 180;
const MIN_FRAME_WIDTH = 80;
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_IMAGE_PIXELS = 25_000_000; // 25 megapixels

const ALLOWED_IMAGE_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
];
const STAGE_WIDTH = 360;
const STAGE_HEIGHT = 300;
const CORNERS = ["nw", "ne", "sw", "se"] as const;

// props type definition
type Props = {
    onSave: (image: string) => void;
    onCancel: () => void;
    imageType: "profile" | "book";
};

type Size = { width: number; height: number };
type Point = { x: number; y: number };
type Corner = (typeof CORNERS)[number];

// Crop frame: top-left position and separate width and height.
type Frame = Point & {
    width: number;
    height: number;
};
// Displayed image inside the stage: scale relative to the original.
type Geometry = Size & { scale: number; left: number; top: number };

function getDefaultFrame(aspectRatio: number): Frame {
    const height = INITIAL_FRAME_WIDTH / aspectRatio;
    return {
        x: (STAGE_WIDTH - INITIAL_FRAME_WIDTH) / 2,
        y: (STAGE_HEIGHT - height) / 2,
        width: INITIAL_FRAME_WIDTH,
        height,
    };
}

/** Fits the image inside the stage (keeping aspect ratio) and centers it. */
function getGeometry(image: Size, stage: Size): Geometry {
    if (!image.width || !image.height) return { scale: 1, ...stage, left: 0, top: 0 };
    const scale = Math.min(stage.width / image.width, stage.height / image.height);
    const width = image.width * scale;
    const height = image.height * scale;
    return { scale, width, height, left: (stage.width - width) / 2, top: (stage.height - height) / 2 };
}

function centerFrame(frame: Frame, image: Size, stage: Size): Frame {
    const geometry = getGeometry(image, stage);
    return {
        ...frame,
        x: Math.max(geometry.left, Math.min(geometry.left + geometry.width - frame.width, geometry.left + (geometry.width - frame.width) / 2)),
        y: Math.max(geometry.top, Math.min(geometry.top + geometry.height - frame.height, geometry.top + (geometry.height - frame.height) / 2)),
    };
}

/** Tracks the pointer on the window until the gesture ends or is cancelled. */
function trackPointer(onMove: (event: PointerEvent) => void) {
    const end = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", end);
        window.removeEventListener("pointercancel", end);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
}

export default function UpdateUploadImage({ onSave, onCancel, imageType }: Props) {
    const imageLabel = imageType === "book" ? "book" : "profile";
    const cropAspectRatio = imageType === "book" ? 3 / 4 : 1;
    // Temporary object URL of the selected image.
    const [source, setSource] = useState<string>();
    // Current crop frame position and dimensions.
    const [frame, setFrame] = useState<Frame>(() => getDefaultFrame(cropAspectRatio));
    // Original image dimensions and available preview area.
    const [imageSize, setImageSize] = useState<Size>({ width: 0, height: 0 });
    const [stageSize, setStageSize] = useState<Size>({ width: STAGE_WIDTH, height: STAGE_HEIGHT });
    // Upload validation error.
    const [error, setError] = useState("");
    // References to the image and preview container.
    const imageRef = useRef<HTMLImageElement>(null);
    const stageRef = useRef<HTMLDivElement>(null);
    const frameRef = useRef<HTMLDivElement>(null);
    // Spoken only after keyboard changes, so pointer dragging does not flood the screen reader.
    const [announcement, setAnnouncement] = useState("");

    const loaded = imageSize.width > 0 && imageSize.height > 0;
    const geometry = getGeometry(imageSize, stageSize);

    /** Keeps a frame position inside the displayed image (no-op until the image loads). */
    function clamp(position: Point, width: number, height: number): Point {
        if (!loaded) return position;

        return {
            x: Math.max(geometry.left, Math.min(geometry.left + geometry.width - width, position.x)),
            y: Math.max(geometry.top, Math.min(geometry.top + geometry.height - height, position.y)),
        };
    }

    // Release the object URL when the source changes or the component unmounts.
    useEffect(() => () => { if (source?.startsWith("blob:")) URL.revokeObjectURL(source); }, [source]);

    // Track the stage's size so the image geometry adapts to the available space.
    useEffect(() => {
        const stage = stageRef.current;
        if (!stage) return;
        const update = () => {
            const size = { width: stage.clientWidth, height: stage.clientHeight };
            setStageSize(size);
            const image = imageRef.current;
            if (image?.naturalWidth && image.naturalHeight) {
                setFrame((current) => centerFrame(current, { width: image.naturalWidth, height: image.naturalHeight }, size));
            }
        };
        const observer = new ResizeObserver(update);
        observer.observe(stage);
        return () => observer.disconnect();
    }, [source]);

    // Validates the selected file and creates a temporary URL for preview.
    function selectImage(file: File | undefined) {
        if (!file) return;
        if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
            return setError("Only JPG, PNG, and WEBP images are supported.");
        }

        if (file.size > MAX_FILE_SIZE) {
            return setError("Images must be smaller than 10 MB.");
        }
        setError("");
        setFrame(getDefaultFrame(cropAspectRatio));
        setImageSize({ width: 0, height: 0 });
        setSource(URL.createObjectURL(file));
    }

    /** Draws the selected frame at the correct profile or book aspect ratio. */
    function saveCrop() {
        const image = imageRef.current;
        const context = document.createElement("canvas").getContext("2d");

        if (!source || !image || !context) return;

        const sourceWidth = frame.width / geometry.scale;
        const sourceHeight = frame.height / geometry.scale;

        const sourceX = Math.max(
            0,
            Math.min(image.naturalWidth - sourceWidth, (frame.x - geometry.left) / geometry.scale)
        );

        const sourceY = Math.max(
            0,
            Math.min(image.naturalHeight - sourceHeight, (frame.y - geometry.top) / geometry.scale)
        );

        const canvas = context.canvas;
        canvas.width = CROP_WIDTH;
        canvas.height = Math.round(CROP_WIDTH / cropAspectRatio);

        context.drawImage(
            image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, canvas.width, canvas.height
        );
        onSave(canvas.toDataURL("image/jpeg", 0.88));
    }

    /** Moves the frame, keeping it inside the image. */
    function startDrag(event: React.PointerEvent<HTMLDivElement>) {
        if (!source || !stageRef.current) return;

        event.preventDefault();

        const bounds = stageRef.current.getBoundingClientRect();

        const offset = {
            x: event.clientX - bounds.left - frame.x,
            y: event.clientY - bounds.top - frame.y,
        };
        trackPointer((e) => {
            setFrame({
                ...frame,
                ...clamp(
                    {
                        x: e.clientX - bounds.left - offset.x,
                        y: e.clientY - bounds.top - offset.y,
                    },
                    frame.width,
                    frame.height
                ),
            });
        });
    }

    // Resizes the frame from a corner while preserving its selected aspect ratio.
    // The opposite corner remains fixed.
    function startResize(event: React.PointerEvent<HTMLElement>, corner: Corner) {
        event.stopPropagation();
        event.preventDefault();

        if (!stageRef.current) return;

        const bounds = stageRef.current.getBoundingClientRect();

        const dx = corner.includes("e") ? 1 : -1;
        const dy = corner.includes("s") ? 1 : -1;

        // The opposite corner stays fixed.
        const anchor = {
            x: dx > 0 ? frame.x : frame.x + frame.width,
            y: dy > 0 ? frame.y : frame.y + frame.height,
        };

        // Maximum width allowed by the image boundaries.
        const maxWidth = Math.min(
            dx > 0 ? geometry.left + geometry.width - anchor.x : anchor.x - geometry.left,
            (dy > 0 ? geometry.top + geometry.height - anchor.y : anchor.y - geometry.top) * cropAspectRatio
        );

        const minWidth = Math.min(MIN_FRAME_WIDTH, maxWidth);

        trackPointer((e) => {
            const pointerWidth = dx * (e.clientX - bounds.left - anchor.x);
            const pointerHeight = dy * (e.clientY - bounds.top - anchor.y);

            // Converts vertical movement into the equivalent width for the selected ratio.
            const proposedWidth = Math.min(pointerWidth, pointerHeight * cropAspectRatio);

            const width = Math.max(minWidth, Math.min(maxWidth, proposedWidth));
            const height = width / cropAspectRatio;

            setFrame({
                width,
                height,
                x: dx > 0 ? anchor.x : anchor.x - width,
                y: dy > 0 ? anchor.y : anchor.y - height,
            });
        });
    }

    /** Arrows move the frame (Shift for fine steps); + and - resize it. */
    function handleFrameKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
        if (!loaded || event.altKey || event.ctrlKey || event.metaKey) return;

        const step = event.shiftKey ? 1 : 10;
        const moves: Record<string, [number, number]> = {
            ArrowLeft: [-step, 0],
            ArrowRight: [step, 0],
            ArrowUp: [0, -step],
            ArrowDown: [0, step],
        };
        const move = moves[event.key];
        const grow = event.key === "+" || event.key === "=" ? 1 : event.key === "-" || event.key === "_" ? -1 : 0;
        if (!move && !grow) return;
        event.preventDefault();

        const next = move
            ? moveFrame(frame, geometry, ...move)
            : resizeFrame(frame, geometry, grow * 10, cropAspectRatio, MIN_FRAME_WIDTH);
        setFrame(next);

        const percent = (value: number) => Math.round(value * 100);
        setAnnouncement(
            `Frame width ${percent(next.width / geometry.width)}%, `
            + `left ${percent((next.x - geometry.left) / geometry.width)}%, `
            + `top ${percent((next.y - geometry.top) / geometry.height)}%`
        );
    }
    return (
        <Modal onClose={onCancel} size="compact" layer="nested" panelClassName={styles.dialog} ariaLabelledBy="image-dialog-title">
            <div className={styles.heading}>
                <div>
                    <p className={styles.kicker}>{imageLabel} image</p>
                    <h2 id="image-dialog-title">Choose your frame</h2>
                </div>
                <button className={styles.iconButton} type="button" onClick={onCancel} aria-label="Close">
                    <X size={18} />
                </button>
            </div>

            {!source ? (
                <label className={styles.uploadBox}>
                    <ImagePlus size={28} />
                    <strong>Upload a {imageLabel} photo</strong>
                    <span>JPG, PNG, or WEBP up to 10 MB</span>
                    <input autoFocus type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={(event) => selectImage(event.target.files?.[0])} />
                </label>
            ) : (
                <>
                    <div ref={stageRef} className={styles.cropArea}>
                        <img
                            ref={imageRef}
                            src={source}
                            alt={`Uploaded ${imageLabel} image`}
                            onLoad={(event) => {
                                const image = event.currentTarget;
                                const size = { width: image.naturalWidth, height: image.naturalHeight };

                                // Reject images with excessive pixel dimensions.
                                if (size.width * size.height > MAX_IMAGE_PIXELS) {
                                    setImageSize({ width: 0, height: 0 });
                                    setError("Image dimensions are too large. Please choose a smaller image.");
                                    return;
                                }

                                const stage = stageRef.current;
                                const stageDimensions = stage
                                    ? { width: stage.clientWidth, height: stage.clientHeight }
                                    : stageSize;
                                setError("");
                                setImageSize(size);
                                setStageSize(stageDimensions);
                                setFrame((current) => centerFrame(current, size, stageDimensions));
                                frameRef.current?.focus();
                            }}
                            onError={() => {
                                setImageSize({ width: 0, height: 0 });
                                setError("Unable to load this image. Please choose another file.");
                            }}
                            style={loaded ? { width: geometry.width, height: geometry.height, left: geometry.left, top: geometry.top } : undefined}
                        />
                        <div
                            className={styles.cropGuide}
                            style={{ width: frame.width, height: frame.height, left: frame.x, top: frame.y }}
                            onPointerDown={startDrag}
                            ref={frameRef}
                            role="application"
                            tabIndex={0}
                            aria-label="Crop frame"
                            aria-describedby="crop-hint"
                            onKeyDown={handleFrameKeyDown}
                        >
                            {CORNERS.map((corner) => (
                                <span
                                    key={corner}
                                    className={`${styles.resizeHandle} ${styles[corner]}`}
                                    onPointerDown={(event) => startResize(event, corner)}
                                />
                            ))}
                        </div>
                    </div>
                    <div className={styles.cropHint} id="crop-hint">
                        <Move size={14} aria-hidden="true" /> Drag the frame or a corner, or use the arrow keys to move and + or - to resize
                    </div>
                    <p className={styles.srOnly} role="status">{announcement}</p>
                    <div className={styles.actions}>
                        <button type="button" className={styles.secondaryButton} onClick={() => { setSource(undefined); setError(""); }}>
                            <RotateCcw size={15} /> Choose another
                        </button>
                        <button type="button" className={styles.primaryButton} onClick={saveCrop} disabled={!loaded}>
                            <Check size={15} /> Save photo
                        </button>
                    </div>
                </>
            )}

            {error && <p className={styles.error} role="alert">{error}</p>}
            <button type="button" className={styles.cancelButton} onClick={onCancel}>Cancel</button>
        </Modal>
    );
}