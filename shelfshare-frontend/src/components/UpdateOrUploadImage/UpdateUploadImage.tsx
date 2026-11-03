//imports
import { useEffect, useRef, useState } from "react";
import { Check, ImagePlus, Move, RotateCcw, X } from "lucide-react";
//styles
import styles from "./UpdateUploadImage.module.css";

// Exported image is CROP_SIZE x CROP_SIZE pixels.
const CROP_WIDTH = 512;
const CROP_HEIGHT = 683;
const INITIAL_FRAME_WIDTH = 180;
const INITIAL_FRAME_HEIGHT = 240;
const MIN_FRAME_WIDTH = 80;
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const STAGE_WIDTH = 360;
const STAGE_HEIGHT = 300;
const CORNERS = ["nw", "ne", "sw", "se"] as const;

// props type definition
type Props = {
    onSave: (image: string) => void;
    onCancel: () => void;
    imageType?: "profile" | "book";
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

const DEFAULT_FRAME: Frame = {
    x: (STAGE_WIDTH - INITIAL_FRAME_WIDTH) / 2,
    y: (STAGE_HEIGHT - INITIAL_FRAME_HEIGHT) / 2,
    width: INITIAL_FRAME_WIDTH,
    height: INITIAL_FRAME_HEIGHT,
};

/** Fits the image inside the stage (keeping aspect ratio) and centers it. */
function getGeometry(image: Size, stage: Size): Geometry {
    if (!image.width || !image.height) return { scale: 1, ...stage, left: 0, top: 0 };
    const scale = Math.min(stage.width / image.width, stage.height / image.height);
    const width = image.width * scale;
    const height = image.height * scale;
    return { scale, width, height, left: (stage.width - width) / 2, top: (stage.height - height) / 2 };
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

export default function UpdateUploadImage({ onSave, onCancel, imageType = "profile" }: Props) {
    const imageLabel = imageType === "book" ? "book" : "profile";
    // Temporary object URL of the selected image.
    const [source, setSource] = useState<string>();
    // Current crop frame position and dimensions.
    const [frame, setFrame] = useState<Frame>(DEFAULT_FRAME);
    // Original image dimensions and available preview area.
    const [imageSize, setImageSize] = useState<Size>({ width: 0, height: 0 });
    const [stageSize, setStageSize] = useState<Size>({ width: STAGE_WIDTH, height: STAGE_HEIGHT });
    // Upload validation error.
    const [error, setError] = useState("");
    // References to the image and preview container.
    const imageRef = useRef<HTMLImageElement>(null);
    const stageRef = useRef<HTMLDivElement>(null);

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
        const update = () => setStageSize({ width: stage.clientWidth, height: stage.clientHeight });
        update();
        const observer = new ResizeObserver(update);
        observer.observe(stage);
        return () => observer.disconnect();
    }, [source]);

    // Center the frame over the image when it loads or the stage is resized.
    useEffect(() => {
        if (!loaded) return;

        setFrame((f) => ({
            ...f,
            ...clamp(
                {
                    x: geometry.left + (geometry.width - f.width) / 2,
                    y: geometry.top + (geometry.height - f.height) / 2,
                },
                f.width, f.height),
        }));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [imageSize, stageSize]);

    // Validates the selected file and creates a temporary URL for preview.
    function selectImage(file: File | undefined) {
        if (!file) return;
        if (!file.type.startsWith("image/")) return setError("Choose an image file.");
        if (file.size > MAX_FILE_SIZE) return setError("Images must be smaller than 10 MB.");
        setError("");
        setFrame(DEFAULT_FRAME);
        setImageSize({ width: 0, height: 0 });
        setSource(URL.createObjectURL(file));
    }

    /** Draws the framed area onto a 512x512 canvas and passes it up as a JPEG data URL. */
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
        canvas.height = CROP_HEIGHT;

        context.drawImage(
            image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, CROP_WIDTH, CROP_HEIGHT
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

    // Resizes the frame from a corner while preserving its 3:4 ratio.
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
            (dy > 0 ? geometry.top + geometry.height - anchor.y : anchor.y - geometry.top) * 3 / 4
        );

        const minWidth = Math.min(MIN_FRAME_WIDTH, maxWidth);

        trackPointer((e) => {
            const pointerWidth = dx * (e.clientX - bounds.left - anchor.x);
            const pointerHeight = dy * (e.clientY - bounds.top - anchor.y);

            // Converts vertical movement into the equivalent 3:4 width.
            const proposedWidth = Math.min(pointerWidth, pointerHeight * 3 / 4);

            const width = Math.max(minWidth, Math.min(maxWidth, proposedWidth));
            const height = width * 4 / 3;

            setFrame({
                width,
                height,
                x: dx > 0 ? anchor.x : anchor.x - width,
                y: dy > 0 ? anchor.y : anchor.y - height,
            });
        });
    }

    return (
        <div className={styles.dialogBackdrop} role="presentation">
            <section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="image-dialog-title">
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
                        <input type="file" accept="image/*" onChange={(event) => selectImage(event.target.files?.[0])} />
                    </label>
                ) : (
                    <>
                        <div ref={stageRef} className={styles.cropArea}>
                            <img
                                ref={imageRef}
                                src={source}
                                alt="Uploaded profile image"
                                onLoad={(event) => setImageSize({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })}
                                style={loaded ? { width: geometry.width, height: geometry.height, left: geometry.left, top: geometry.top } : undefined}
                            />
                            <div
                                className={styles.cropGuide}
                                style={{ width: frame.width, height: frame.height, left: frame.x, top: frame.y }}
                                onPointerDown={startDrag}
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
                        <div className={styles.cropHint}>
                            <Move size={14} /> Drag the frame to move it, or drag a corner to resize it
                        </div>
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
            </section>
        </div>
    );
}