"use client";

import * as React from "react";
import Image from "next/image";
import { Loader2, Upload, X } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { MAX_PRODUCT_IMAGES, MAX_IMAGE_BYTES } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { ImageCropper } from "@/features/admin/image-cropper";

interface ImageUploaderProps {
  /** Current image URLs (controlled). */
  value: string[];
  onChange: (urls: string[]) => void;
}

const ACCEPT = "image/jpeg,image/png,image/webp";

/** Single-image uploader - crop each file to 3:4, post to /api/admin/upload, store URLs. */
export function ImageUploader({ value, onChange }: ImageUploaderProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = React.useState(false);
  const [cropFile, setCropFile] = React.useState<File | null>(null);

  const remaining = MAX_PRODUCT_IMAGES - value.length;

  /** POST a single file to the upload endpoint, return its URL or null on failure. */
  async function uploadFile(file: File): Promise<string | null> {
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: form });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      toast.error(data.error ?? "Could not upload image.");
      return null;
    }
    const data = (await res.json()) as { url: string };
    return data.url;
  }

  function handleSelect(files: FileList | null) {
    const file = files?.[0];
    if (inputRef.current) inputRef.current.value = "";
    if (!file) return;
    if (remaining <= 0) {
      toast.error(`You can upload up to ${MAX_PRODUCT_IMAGES} images.`);
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error(`"${file.name}" is larger than 5 MB.`);
      return;
    }
    setCropFile(file);
  }

  async function handleCropped(file: File) {
    setCropFile(null);
    setUploading(true);
    try {
      const url = await uploadFile(file);
      if (url) {
        onChange([...value, url].slice(0, MAX_PRODUCT_IMAGES));
      }
    } finally {
      setUploading(false);
    }
  }

  function openPicker() {
    if (remaining <= 0 || uploading) return;
    inputRef.current?.click();
  }

  function removeAt(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        {value.map((url, i) => (
          <div
            key={`${url}-${i}`}
            className="relative size-24 overflow-hidden rounded-lg border border-border bg-muted"
          >
            <Image
              src={url}
              alt={`Product image ${i + 1}`}
              fill
              sizes="96px"
              className="object-cover"
              unoptimized
            />
            <button
              type="button"
              onClick={() => removeAt(i)}
              aria-label={`Remove image ${i + 1}`}
              className="absolute right-1 top-1 flex size-6 items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm transition-colors hover:bg-destructive hover:text-destructive-foreground"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        ))}

        {remaining > 0 && (
          <button
            type="button"
            onClick={openPicker}
            disabled={uploading}
            className={cn(
              "flex size-24 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-border text-muted-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              uploading && "cursor-not-allowed opacity-60",
            )}
            aria-label="Upload image"
          >
            {uploading ? (
              <Loader2 className="size-6 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="size-6" aria-hidden="true" />
            )}
            <span className="text-xs">{uploading ? "Uploading" : "Upload"}</span>
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="hidden"
        onChange={(e) => handleSelect(e.target.files)}
      />

      <p className="text-sm text-muted-foreground">
        JPEG, PNG or WebP. Crop before upload. Up to {MAX_PRODUCT_IMAGES} images.{" "}
        {value.length}/{MAX_PRODUCT_IMAGES} added.
      </p>

      {value.length === 0 && (
        <Button type="button" variant="outline" size="lg" onClick={openPicker} disabled={uploading}>
          <Upload className="size-5" aria-hidden="true" />
          Choose image
        </Button>
      )}

      <ImageCropper
        file={cropFile}
        open={cropFile !== null}
        onCancel={() => setCropFile(null)}
        onCropped={(file) => void handleCropped(file)}
      />
    </div>
  );
}
