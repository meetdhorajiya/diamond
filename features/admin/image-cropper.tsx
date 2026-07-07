"use client";

import * as React from "react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ImageCropperProps {
  file: File | null;
  open: boolean;
  onCancel: () => void;
  onCropped: (file: File) => void;
}

interface Size {
  w: number;
  h: number;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

type Corner = "nw" | "ne" | "sw" | "se";
type DragMode = "move" | Corner;

// Output aspect ratio (width / height). Matches the 3:4 product display.
const ASPECT = 3 / 4;
const MAX_OUTPUT_HEIGHT = 1600;
const MIN_BOX = 48;

/** Where the object-contain image actually sits inside the stage. */
function computeImageRect(natural: Size, stage: Size): Rect {
  const imgA = natural.w / natural.h;
  const stgA = stage.w / stage.h;
  let w: number;
  let h: number;
  if (imgA > stgA) {
    w = stage.w;
    h = stage.w / imgA;
  } else {
    h = stage.h;
    w = stage.h * imgA;
  }
  return { x: (stage.w - w) / 2, y: (stage.h - h) / 2, w, h };
}

/** A centred 3:4 crop box that fills most of the image rect. */
function initialBox(rect: Rect): Rect {
  let w = rect.h * ASPECT;
  let h = rect.h;
  if (w > rect.w) {
    w = rect.w;
    h = rect.w / ASPECT;
  }
  w *= 0.9;
  h *= 0.9;
  return { x: rect.x + (rect.w - w) / 2, y: rect.y + (rect.h - h) / 2, w, h };
}

/** Keep a box inside the image rect, preserving the locked aspect ratio. */
function clampBox(box: Rect, rect: Rect): Rect {
  let w = Math.min(box.w, rect.w);
  let h = w / ASPECT;
  if (h > rect.h) {
    h = rect.h;
    w = h * ASPECT;
  }
  const x = Math.min(Math.max(box.x, rect.x), rect.x + rect.w - w);
  const y = Math.min(Math.max(box.y, rect.y), rect.y + rect.h - h);
  return { x, y, w, h };
}

/** Resize from a corner, anchoring the opposite corner and locking aspect. */
function resizeBox(box: Rect, corner: Corner, dx: number, dy: number, rect: Rect): Rect {
  const left = box.x;
  const top = box.y;
  const right = box.x + box.w;
  const bottom = box.y + box.h;

  const signX = corner === "ne" || corner === "se" ? 1 : -1;
  const signY = corner === "sw" || corner === "se" ? 1 : -1;
  const anchorX = signX > 0 ? left : right;
  const anchorY = signY > 0 ? top : bottom;

  const draggedX = signX > 0 ? right : left;
  const draggedY = signY > 0 ? bottom : top;
  let px = draggedX + dx;
  let py = draggedY + dy;
  px = Math.min(Math.max(px, rect.x), rect.x + rect.w);
  py = Math.min(Math.max(py, rect.y), rect.y + rect.h);

  const rawW = Math.abs(px - anchorX);
  const rawH = Math.abs(py - anchorY);
  let w = Math.max(rawW, rawH * ASPECT);

  const maxW = signX > 0 ? rect.x + rect.w - anchorX : anchorX - rect.x;
  const maxH = signY > 0 ? rect.y + rect.h - anchorY : anchorY - rect.y;
  w = Math.min(w, maxW, maxH * ASPECT);
  if (w < MIN_BOX) w = Math.min(MIN_BOX, maxW, maxH * ASPECT);
  const h = w / ASPECT;

  return {
    x: signX > 0 ? anchorX : anchorX - w,
    y: signY > 0 ? anchorY : anchorY - h,
    w,
    h,
  };
}

/** Modal that crops one image to 3:4 with an adjustable crop box before upload. */
export function ImageCropper({ file, open, onCancel, onCropped }: ImageCropperProps) {
  const imgRef = React.useRef<HTMLImageElement>(null);
  const stageElRef = React.useRef<HTMLDivElement | null>(null);
  const observerRef = React.useRef<ResizeObserver | null>(null);
  const dragRef = React.useRef<{ mode: DragMode; startX: number; startY: number; box: Rect; rect: Rect } | null>(
    null,
  );

  const [src, setSrc] = React.useState<string | null>(null);
  const [natural, setNatural] = React.useState<Size | null>(null);
  const [stage, setStage] = React.useState<Size | null>(null);
  const [box, setBox] = React.useState<Rect | null>(null);

  // Load the selected file into an object URL. Natural size is read from the
  // rendered <img> onLoad below.
  React.useEffect(() => {
    if (!file) {
      setSrc(null);
      setNatural(null);
      setBox(null);
      return;
    }
    setNatural(null);
    setBox(null);
    const url = URL.createObjectURL(file);
    setSrc(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  // Measure the stage via a callback ref so it runs the moment the dialog
  // content is in the DOM (Radix mounts the portal a tick after `open` flips).
  const stageRef = React.useCallback((node: HTMLDivElement | null) => {
    observerRef.current?.disconnect();
    observerRef.current = null;
    stageElRef.current = node;
    if (!node) {
      setStage(null);
      return;
    }
    const measure = () => {
      const rect = node.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStage({ w: rect.width, h: rect.height });
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    observerRef.current = observer;
  }, []);

  const imageRect = React.useMemo(
    () => (natural && stage ? computeImageRect(natural, stage) : null),
    [natural, stage],
  );

  const ready = imageRect !== null && box !== null;

  // Initialise the crop box once the image rect is known, and keep it in bounds
  // if the stage is later resized.
  React.useEffect(() => {
    if (!imageRect) return;
    setBox((prev) => (prev ? clampBox(prev, imageRect) : initialBox(imageRect)));
  }, [imageRect]);

  function handleImageLoad(e: React.SyntheticEvent<HTMLImageElement>) {
    const img = e.currentTarget;
    setNatural({ w: img.naturalWidth, h: img.naturalHeight });
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!box || !imageRect) return;
    const target = e.target as HTMLElement;
    const handle = target.dataset.handle as Corner | undefined;
    const mode: DragMode | null = handle ?? (target.closest("[data-cropbox]") ? "move" : null);
    if (!mode) return;
    stageElRef.current?.setPointerCapture(e.pointerId);
    dragRef.current = { mode, startX: e.clientX, startY: e.clientY, box, rect: imageRect };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (drag.mode === "move") {
      setBox(clampBox({ ...drag.box, x: drag.box.x + dx, y: drag.box.y + dy }, drag.rect));
    } else {
      setBox(resizeBox(drag.box, drag.mode, dx, dy, drag.rect));
    }
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }

  function handleApply() {
    const imgEl = imgRef.current;
    if (!imgEl || !box || !imageRect || !natural) return;

    const displayScale = imageRect.w / natural.w;
    const sx = Math.max(0, (box.x - imageRect.x) / displayScale);
    const sy = Math.max(0, (box.y - imageRect.y) / displayScale);
    const sWidth = Math.min(box.w / displayScale, natural.w - sx);
    const sHeight = Math.min(box.h / displayScale, natural.h - sy);

    const outH = Math.min(MAX_OUTPUT_HEIGHT, Math.round(sHeight));
    const outW = Math.round(outH * ASPECT);

    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(imgEl, sx, sy, sWidth, sHeight, 0, 0, outW, outH);

    const finish = (blob: Blob | null, type: string, ext: string) => {
      if (!blob) return;
      const cropped = new File([blob], `crop-${Date.now()}.${ext}`, { type });
      onCropped(cropped);
    };

    canvas.toBlob(
      (blob) => {
        if (blob) {
          finish(blob, "image/webp", "webp");
        } else {
          canvas.toBlob((jpg) => finish(jpg, "image/jpeg", "jpg"), "image/jpeg", 0.92);
        }
      },
      "image/webp",
      0.9,
    );
  }

  const handleBase =
    "absolute size-4 rounded-sm border-2 border-white bg-primary shadow";

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Crop image</DialogTitle>
        </DialogHeader>

        <p className="text-sm text-muted-foreground">
          Drag the crop box to move it, drag a corner to resize.
        </p>

        <div
          ref={stageRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative mx-auto h-[60vh] max-h-[440px] min-h-[280px] w-full max-w-[380px] touch-none select-none overflow-hidden rounded-lg border border-border bg-muted/40"
        >
          {src && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              ref={imgRef}
              src={src}
              alt="Crop preview"
              draggable={false}
              onLoad={handleImageLoad}
              className="pointer-events-none absolute inset-0 size-full object-contain"
            />
          )}

          {ready && box && (
            <div
              data-cropbox
              className="absolute cursor-move border border-white/90 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]"
              style={{ left: box.x, top: box.y, width: box.w, height: box.h }}
            >
              {/* Rule-of-thirds grid */}
              <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                <div className="absolute inset-y-0 left-1/3 w-px bg-white/50" />
                <div className="absolute inset-y-0 left-2/3 w-px bg-white/50" />
                <div className="absolute inset-x-0 top-1/3 h-px bg-white/50" />
                <div className="absolute inset-x-0 top-2/3 h-px bg-white/50" />
              </div>

              {/* Corner resize handles */}
              <div
                data-handle="nw"
                className={cn(handleBase, "left-0 top-0 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize")}
              />
              <div
                data-handle="ne"
                className={cn(handleBase, "right-0 top-0 translate-x-1/2 -translate-y-1/2 cursor-nesw-resize")}
              />
              <div
                data-handle="sw"
                className={cn(handleBase, "bottom-0 left-0 -translate-x-1/2 translate-y-1/2 cursor-nesw-resize")}
              />
              <div
                data-handle="se"
                className={cn(handleBase, "bottom-0 right-0 translate-x-1/2 translate-y-1/2 cursor-nwse-resize")}
              />
            </div>
          )}

          {!ready && (
            <div className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
              Loading image...
            </div>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="button" onClick={handleApply} disabled={!ready}>
            Apply crop
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
