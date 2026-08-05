"use client";

import { useState } from "react";
import Image from "next/image";
import { Upload, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { hasSupabaseEnv } from "@/lib/env";

type Img = { id: string; storage_path: string; sort_order: number };

function publicUrl(path: string) {
  if (!hasSupabaseEnv()) return "";
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/listing-images/${path}`;
}

export function ImageUpload({
  listingId,
  existingImages,
}: {
  listingId: string;
  existingImages: Img[];
}) {
  const [images, setImages] = useState<Img[]>(existingImages);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onUpload(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    setUploading(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("You must be signed in to upload.");

      const nextSort =
        images.reduce((m, i) => Math.max(m, i.sort_order), -1) + 1;
      const created: Img[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const ext = file.name.split(".").pop() || "jpg";
        const path = `${user.id}/${listingId}/${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("listing-images")
          .upload(path, file, { upsert: false });
        if (upErr) throw upErr;

        const { data, error: dbErr } = await supabase
          .from("listing_images")
          .insert({
            listing_id: listingId,
            storage_path: path,
            sort_order: nextSort + i,
          })
          .select("id, storage_path, sort_order")
          .single();
        if (dbErr) throw dbErr;
        created.push(data);
      }
      setImages((prev) => [...prev, ...created]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function remove(img: Img) {
    setError(null);
    try {
      const supabase = createClient();
      await supabase.storage.from("listing-images").remove([img.storage_path]);
      const { error: delErr } = await supabase
        .from("listing_images")
        .delete()
        .eq("id", img.id);
      if (delErr) throw delErr;
      setImages((prev) => prev.filter((i) => i.id !== img.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    }
  }

  return (
    <div className="space-y-3 rounded-lg border border-[var(--border)] p-4">
      <Label>Photos</Label>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {images.map((img) => (
          <div
            key={img.id}
            className="group relative aspect-square overflow-hidden rounded-md bg-[var(--muted)]"
          >
            <Image
              src={publicUrl(img.storage_path)}
              alt=""
              fill
              className="object-cover"
              sizes="150px"
            />
            <Button
              type="button"
              size="icon"
              variant="destructive"
              className="absolute right-1 top-1 h-8 w-8 opacity-0 transition-opacity group-hover:opacity-100"
              onClick={() => remove(img)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
        <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-dashed border-[var(--border)] bg-[var(--muted)]/40 text-sm text-[var(--muted-foreground)] transition-colors hover:border-[var(--primary)] hover:text-[var(--primary)]">
          <Upload className="h-5 w-5" />
          {uploading ? "Uploading…" : "Add photos"}
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            disabled={uploading}
            onChange={(e) => onUpload(e.target.files)}
          />
        </label>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
