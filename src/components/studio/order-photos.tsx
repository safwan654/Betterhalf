"use client";

import { useEffect, useState } from "react";
import { ImagePlus } from "lucide-react";
import { compressImage } from "@/lib/image-utils";
import { PhotoKind, Photos, savePhoto, watchPhotos } from "@/lib/studio";
import { Card, DeleteButton } from "./parts";

const KINDS: [PhotoKind, string][] = [["idea", "Customer's idea"], ["finished", "Finished"]];

export default function OrderPhotos({ household, orderId, canEdit, onProblem }: {
  household: string; orderId: string; canEdit: boolean; onProblem: (text: string) => void;
}) {
  const [photos, setPhotos] = useState<Photos>({});
  const [saving, setSaving] = useState<PhotoKind | null>(null);
  useEffect(() => watchPhotos(household, orderId, setPhotos), [household, orderId]);

  const put = async (kind: PhotoKind, file: File | null) => {
    setSaving(kind);
    try {
      await savePhoto(household, orderId, kind, file && await compressImage(file, 900, 900, 0.75));
    } catch {
      onProblem("That photo wasn't saved. Please try again.");
    }
    setSaving(null);
  };

  if (!canEdit && !photos.idea && !photos.finished) return null;
  return (
    <Card title="Photos">
      <div className="grid grid-cols-2 gap-3">
        {KINDS.filter(([kind]) => canEdit || photos[kind]).map(([kind, name]) => (
          <div key={kind} className="flex flex-col items-center gap-1 text-xs font-bold text-muted-ink">
            {photos[kind]
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={photos[kind]} alt={name} className="aspect-square w-full rounded-2xl bg-sunk object-contain" />
              : (
                <label className="flex aspect-square w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-line bg-sunk focus-within:border-brand-400">
                  <ImagePlus className="h-6 w-6" /> {saving === kind ? "Saving…" : "Add photo"}
                  <input type="file" accept="image/*" aria-label={`Add photo: ${name}`} disabled={!!saving} className="sr-only" onChange={e => { const file = e.target.files?.[0]; e.target.value = ""; if (file) put(kind, file); }} />
                </label>
              )}
            {name}
            {canEdit && photos[kind] && <DeleteButton onDelete={() => put(kind, null)} />}
          </div>
        ))}
      </div>
    </Card>
  );
}
