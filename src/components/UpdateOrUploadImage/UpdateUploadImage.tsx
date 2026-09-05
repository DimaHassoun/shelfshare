import { useEffect, useRef, useState } from "react";
import { Check, ImagePlus, Move, RotateCcw, X } from "lucide-react";
import styles from "./UpdateUploadImage.module.css";

const CROP_SIZE = 512;
const INITIAL_FRAME_SIZE = 180;
const MIN_FRAME_SIZE = 80;
const STAGE_WIDTH = 360;
const STAGE_HEIGHT = 300;

type Props = {
    onSave: (image: string) => void;
    onCancel: () => void;
    imageType?: "profile" | "book";
};

type Size = { width: number; height: number };
type Point = { x: number; y: number };
type Corner = "nw" | "ne" | "sw" | "se";
type Geometry = { scale: number; width: number; height: number; left: number; top: number };

export default function UpdateUploadImage({ onSave, onCancel, imageType = "profile" }: Props) {
    const imageLabel = imageType === "book" ? "book" : "profile";
    const [source, setSource] = useState<string>();
    const [frameSize, setFrameSize] = useState(INITIAL_FRAME_SIZE);
    const [framePosition, setFramePosition] = useState<Point>({ x: 90, y: 60 });
    const [imageSize, setImageSize] = useState<Size>({ width: 0, height: 0 });
    const [stageSize, setStageSize] = useState<Size>({ width: STAGE_WIDTH, height: STAGE_HEIGHT });
    const [error, setError] = useState("");
    const imageRef = useRef<HTMLImageElement>(null);
    const stageRef = useRef<HTMLDivElement>(null);

    // Live state mirrored into refs so the window-level listeners (set up
    // once per gesture, outside React's render cycle) always read current
    // values without needing to be re-subscribed every render.
    const frameSizeRef = useRef(frameSize);
    const framePositionRef = useRef(framePosition);
    useEffect(() => { frameSizeRef.current = frameSize; }, [frameSize]);
    useEffect(() => { framePositionRef.current = framePosition; }, [framePosition]);

    useEffect(() => () => { if (source?.startsWith("blob:")) URL.revokeObjectURL(source); }, [source]);

    useEffect(() => {
        if (!stageRef.current) return;
        const updateStageSize = () => setStageSize({ width: stageRef.current!.clientWidth, height: stageRef.current!.clientHeight });
        updateStageSize();
        const observer = new ResizeObserver(updateStageSize);
        observer.observe(stageRef.current);
        return () => observer.disconnect();
    }, [source]);

    useEffect(() => {
        if (imageSize.width && imageSize.height) {
            const geometry = getImageGeometry();
            setFramePosition(getBoundedFramePosition({
                x: geometry.left + (geometry.width - frameSize) / 2,
                y: geometry.top + (geometry.height - frameSize) / 2,
            }, frameSize, geometry));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [imageSize, stageSize]);

    function selectImage(file: File | undefined) {
        if (!file) return;
        if (!file.type.startsWith("image/")) { setError("Choose an image file."); return; }
        if (file.size > 10 * 1024 * 1024) { setError("Images must be smaller than 10 MB."); return; }
        setError("");
        setFrameSize(INITIAL_FRAME_SIZE);
        setFramePosition({ x: (STAGE_WIDTH - INITIAL_FRAME_SIZE) / 2, y: (STAGE_HEIGHT - INITIAL_FRAME_SIZE) / 2 });
        setImageSize({ width: 0, height: 0 });
        setSource(URL.createObjectURL(file));
    }

    function handleImageLoad(event: React.SyntheticEvent<HTMLImageElement>) {
        setImageSize({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight });
    }

    function getImageGeometry(): Geometry {
        if (!imageSize.width || !imageSize.height) {
            return { scale: 1, width: stageSize.width, height: stageSize.height, left: 0, top: 0 };
        }
        const scale = Math.min(stageSize.width / imageSize.width, stageSize.height / imageSize.height);
        const width = imageSize.width * scale;
        const height = imageSize.height * scale;
        return { scale, width, height, left: (stageSize.width - width) / 2, top: (stageSize.height - height) / 2 };
    }

    function getBoundedFramePosition(position: Point, size: number, geometry: Geometry) {
        if (!imageSize.width || !imageSize.height) return position;
        return {
            x: Math.max(geometry.left, Math.min(geometry.left + geometry.width - size, position.x)),
            y: Math.max(geometry.top, Math.min(geometry.top + geometry.height - size, position.y)),
        };
    }

    function saveCrop() {
        if (!source || !imageRef.current) return;
        const image = imageRef.current;
        const geometry = getImageGeometry();
        const cropSize = frameSize / geometry.scale;
        const sourceX = Math.max(0, Math.min(image.naturalWidth - cropSize, (framePosition.x - geometry.left) / geometry.scale));
        const sourceY = Math.max(0, Math.min(image.naturalHeight - cropSize, (framePosition.y - geometry.top) / geometry.scale));
        const canvas = document.createElement("canvas");
        canvas.width = CROP_SIZE;
        canvas.height = CROP_SIZE;
        const context = canvas.getContext("2d");
        if (!context) return;
        context.drawImage(image, sourceX, sourceY, cropSize, cropSize, 0, 0, CROP_SIZE, CROP_SIZE);
        onSave(canvas.toDataURL("image/jpeg", 0.88));
    }

    // ---- Move gesture: plain window listeners, no pointer capture ----
    function startDrag(event: React.PointerEvent<HTMLDivElement>) {
        if (!source || !stageRef.current) return;
        event.preventDefault();
        const bounds = stageRef.current.getBoundingClientRect();
        const geometry = getImageGeometry(); // frozen for this gesture
        const offset = {
            x: event.clientX - bounds.left - framePositionRef.current.x,
            y: event.clientY - bounds.top - framePositionRef.current.y,
        };

        function onMove(moveEvent: PointerEvent) {
            const nextPosition = getBoundedFramePosition({
                x: moveEvent.clientX - bounds.left - offset.x,
                y: moveEvent.clientY - bounds.top - offset.y,
            }, frameSizeRef.current, geometry);
            setFramePosition(nextPosition);
        }
        function onEnd() {
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onEnd);
            window.removeEventListener("pointercancel", onEnd);
        }
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onEnd);
        window.addEventListener("pointercancel", onEnd);
    }

    // ---- Resize gesture: plain window listeners, no pointer capture ----
    function startResize(event: React.PointerEvent<HTMLElement>, corner: Corner) {
        event.stopPropagation();
        event.preventDefault();
        if (!stageRef.current) return;
        const bounds = stageRef.current.getBoundingClientRect();
        const geometry = getImageGeometry(); // frozen for this gesture
        const startSize = frameSizeRef.current;
        const startPosition = framePositionRef.current;
        const right = geometry.left + geometry.width;
        const bottom = geometry.top + geometry.height;

        function onMove(moveEvent: PointerEvent) {
            const pointer = { x: moveEvent.clientX - bounds.left, y: moveEvent.clientY - bounds.top };

            let anchor: Point;
            let proposedSize: number;
            if (corner === "nw") { anchor = { x: startPosition.x + startSize, y: startPosition.y + startSize }; proposedSize = Math.min(anchor.x - pointer.x, anchor.y - pointer.y); }
            else if (corner === "ne") { anchor = { x: startPosition.x, y: startPosition.y + startSize }; proposedSize = Math.min(pointer.x - anchor.x, anchor.y - pointer.y); }
            else if (corner === "sw") { anchor = { x: startPosition.x + startSize, y: startPosition.y }; proposedSize = Math.min(anchor.x - pointer.x, pointer.y - anchor.y); }
            else { anchor = startPosition; proposedSize = Math.min(pointer.x - anchor.x, pointer.y - anchor.y); }

            const maxSize = corner === "nw" ? Math.min(anchor.x - geometry.left, anchor.y - geometry.top)
                : corner === "ne" ? Math.min(right - anchor.x, anchor.y - geometry.top)
                : corner === "sw" ? Math.min(anchor.x - geometry.left, bottom - anchor.y)
                : Math.min(right - anchor.x, bottom - anchor.y);

            const minimumSize = Math.min(MIN_FRAME_SIZE, maxSize);
            const nextSize = Math.max(minimumSize, Math.min(maxSize, proposedSize));
            const nextPosition = corner === "nw" ? { x: anchor.x - nextSize, y: anchor.y - nextSize }
                : corner === "ne" ? { x: anchor.x, y: anchor.y - nextSize }
                : corner === "sw" ? { x: anchor.x - nextSize, y: anchor.y }
                : anchor;

            setFrameSize(nextSize);
            setFramePosition(nextPosition);
        }
        function onEnd() {
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onEnd);
            window.removeEventListener("pointercancel", onEnd);
        }
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onEnd);
        window.addEventListener("pointercancel", onEnd);
    }

    return (
        <div className={styles.dialogBackdrop} role="presentation">
            <section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="image-dialog-title">
                <div className={styles.heading}><div><p className={styles.kicker}>{imageLabel} image</p><h2 id="image-dialog-title">Choose your frame</h2></div><button className={styles.iconButton} type="button" onClick={onCancel} aria-label="Close"><X size={18} /></button></div>
                {!source ? (
                    <label className={styles.uploadBox}>
                        <ImagePlus size={28} /><strong>Upload a {imageLabel} photo</strong><span>JPG, PNG, or WEBP up to 10 MB</span>
                        <input type="file" accept="image/*" onChange={(event) => selectImage(event.target.files?.[0])} />
                    </label>
                ) : (
                    <>
                        <div ref={stageRef} className={styles.cropArea}>
                            <img ref={imageRef} src={source} alt="Uploaded profile image" onLoad={handleImageLoad} style={imageSize.width ? { width: getImageGeometry().width, height: getImageGeometry().height, left: getImageGeometry().left, top: getImageGeometry().top } : undefined} />
                            <div
                                className={styles.cropGuide}
                                style={{ width: frameSize, height: frameSize, left: framePosition.x, top: framePosition.y }}
                                onPointerDown={startDrag}
                            >
                                <span className={`${styles.resizeHandle} ${styles.nw}`} onPointerDown={(event) => startResize(event, "nw")} />
                                <span className={`${styles.resizeHandle} ${styles.ne}`} onPointerDown={(event) => startResize(event, "ne")} />
                                <span className={`${styles.resizeHandle} ${styles.sw}`} onPointerDown={(event) => startResize(event, "sw")} />
                                <span className={`${styles.resizeHandle} ${styles.se}`} onPointerDown={(event) => startResize(event, "se")} />
                            </div>
                        </div>
                        <div className={styles.cropHint}><Move size={14} /> Drag the frame to move it, or drag a corner to resize it</div>
                        <div className={styles.actions}><button type="button" className={styles.secondaryButton} onClick={() => { setSource(undefined); setError(""); }}><RotateCcw size={15} /> Choose another</button><button type="button" className={styles.primaryButton} onClick={saveCrop} disabled={!imageSize.width}><Check size={15} /> Save photo</button></div>
                    </>
                )}
                {error && <p className={styles.error} role="alert">{error}</p>}
                <button type="button" className={styles.cancelButton} onClick={onCancel}>Cancel</button>
            </section>
        </div>
    );
}