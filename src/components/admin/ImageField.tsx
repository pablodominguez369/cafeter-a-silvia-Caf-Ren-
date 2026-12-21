"use client";

import { useRef, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { mediaUrl, MEDIA_BUCKET } from "@/lib/media";

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };

/**
 * Uploads an image straight to Supabase Storage (bucket "media") with the
 * admin's session (Storage RLS: admins only) and stores the object path in a
 * hidden input named `name`.
 */
export function ImageField({
  name,
  folder,
  defaultValue,
  label = "Imagen",
  allowRemove = true,
  onUploaded,
}: {
  name: string;
  folder: "products" | "promotions" | "gallery" | "site";
  defaultValue?: string | null;
  label?: string;
  allowRemove?: boolean;
  onUploaded?: (info: { path: string; width: number; height: number }) => void;
}) {
  const [path, setPath] = useState(defaultValue ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const preview = mediaUrl(path);

  async function upload(file: File) {
    setError(null);
    const ext = TYPES[file.type];
    if (!ext) return setError("Formato no admitido. Usa JPG, PNG, WebP o AVIF.");
    if (file.size > MAX_BYTES) return setError("La imagen supera 5 MB. Redúcela antes de subirla.");
    setBusy(true);
    try {
      const dims = await readSize(file);
      const objectPath = `${folder}/${crypto.randomUUID()}.${ext}`;
      const { error: upError } = await createSupabaseBrowserClient()
        .storage.from(MEDIA_BUCKET)
        .upload(objectPath, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
      if (upError) throw upError;
      setPath(objectPath);
      onUploaded?.({ path: objectPath, ...dims });
    } catch (e) {
      setError(`No se pudo subir la imagen: ${e instanceof Error ? e.message : "error desconocido"}`);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <p className="field-label">{label}</p>
      <input type="hidden" name={name} value={path} />
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex h-24 w-32 items-center justify-center overflow-hidden rounded-lg border border-beige-300 bg-cream-100">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="px-2 text-center text-xs text-espresso-500">Sin imagen</span>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <label className="admin-btn admin-btn-secondary cursor-pointer">
            {busy ? "Subiendo…" : path ? "Cambiar imagen" : "Subir imagen"}
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="sr-only"
              disabled={busy}
              onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
            />
          </label>
          {allowRemove && path && (
            <button type="button" className="text-left text-xs font-semibold text-danger-600 underline" onClick={() => setPath("")}>
              Quitar imagen
            </button>
          )}
        </div>
      </div>
      <p className="field-hint">JPG, PNG, WebP o AVIF · máx. 5 MB · usa solo fotos reales de Café René o con licencia.</p>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}

function readSize(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      resolve({ width: 0, height: 0 });
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}
