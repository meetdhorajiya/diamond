"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";

export function CmsEditor({
  pageKey,
  initialTitle,
  initialContent,
  canSave,
}: {
  pageKey: string;
  initialTitle: string;
  initialContent: string;
  canSave: boolean;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(initialTitle);
  const [content, setContent] = useState(initialContent);
  const [saving, setSaving] = useState(false);

  const dirty = title !== initialTitle || content !== initialContent;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSave) {
      toast.error("Saving is disabled in demo mode.");
      return;
    }
    if (!title.trim() || !content.trim()) {
      toast.error("Please fill in both the title and the content.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/cms", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: pageKey, title: title.trim(), content: content.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        toast.error(data.error ?? "Could not save the page.");
        return;
      }
      toast.success("Page saved");
      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardContent className="py-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="cms-title" className="text-base">
              Page title
            </Label>
            <Input
              id="cms-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              required
              className="text-base"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cms-content" className="text-base">
              Page content
            </Label>
            <Textarea
              id="cms-content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={16}
              maxLength={20000}
              required
              className="min-h-64 text-base leading-relaxed"
            />
            <p className="text-sm text-muted-foreground">
              Write in plain text. Leave a blank line between paragraphs.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button type="submit" size="lg" disabled={saving || !canSave || !dirty}>
              {saving ? (
                <Loader2 className="size-5 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="size-5" aria-hidden="true" />
              )}
              Save changes
            </Button>
            {dirty && !saving && (
              <span className="text-sm text-muted-foreground">Unsaved changes</span>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
