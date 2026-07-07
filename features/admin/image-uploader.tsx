"use client";

import * as React from "react";
import Image from "next/image";
import { Loader2, Upload, X } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { MAX_PRODUCT_IMAGES, MAX_IMAGE_BYTES } from "@/lib/constants";
import { Button } from "@/components/ui/button";

interface ImageUploaderProps {
  /** Current image URLs (controlled). */
  value: string[];
  onChange: (urls: string[]) => void;
}

const ACCEPT = "image/jpeg,image/png,image/webp";

/** Multi-image uploader - posts each file to /api/admin/upload, stores URLs. */
export function ImageUploader({ value, onChange }: ImageUploaderProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = React.useState(false);

  const remaining = MAX_PRODUCT_IMAGES - value.length;

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const selected = Array.from(files).slice(0, remaining);
    if (files.length > remaining) {
      toast.error(`You can upload up to ${MAX_PRODUCT_IMAGES} images.`);
    }

    setUploading(true);
    const uploaded: string[] = [];
    try {
      for (const file of selected) {
        if (file.size > MAX_IMAGE_BYTES) {
          toast.error(`"${file.name}" is larger than 5 MB.`);
          continue;
        }
        const form = new FormData();
        form.append("file", file);
        const res = await fetch("/api/admin/upload", { method: "POST", body: form });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          toast.error(data.error ?? `Could not upload "${file.name}".`);
          continue;
        }
        const data = (await res.json()) as { url: string };
        uploaded.push(data.url);
      }
      if (uploaded.length > 0) {
        onChange([...value, ...uploaded].slice(0, MAX_PRODUCT_IMAGES));
      }
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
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
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className={cn(
              "flex size-24 flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-border text-muted-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              uploading && "cursor-not-allowed opacity-60",
            )}
            aria-label="Upload images"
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
        multiple
        className="hidden"
        onChange={(e) => void handleFiles(e.target.files)}
      />

      <p className="text-sm text-muted-foreground">
        JPEG, PNG or WebP. Up to {MAX_PRODUCT_IMAGES} images, 5 MB each.{" "}
        {value.length}/{MAX_PRODUCT_IMAGES} added.
      </p>

      {value.length === 0 && (
        <Button type="button" variant="outline" size="lg" onClick={() => inputRef.current?.click()} disabled={uploading}>
          <Upload className="size-5" aria-hidden="true" />
          Choose images
        </Button>
      )}
    </div>
  );
}
