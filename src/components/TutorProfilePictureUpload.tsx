"use client";

import { useRef, useState, useTransition, type FormEvent, type PointerEvent } from "react";
import { updateTutorProfilePicture } from "@/actions/tutor-profile";

const cropSize = 320;

export default function TutorProfilePictureUpload({
  currentPicture,
  name,
}: {
  currentPicture: string | null;
  name: string;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [drag, setDrag] = useState<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);

  function chooseImage(nextFile?: File) {
    setError("");
    if (!nextFile) return;
    if (!/^image\/(jpeg|png)$/.test(nextFile.type)) {
      setError("Choose a JPG or PNG image.");
      return;
    }
    const url = URL.createObjectURL(nextFile);
    const nextImage = new Image();
    nextImage.onload = () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setFile(nextFile);
      setImage(nextImage);
      setPreviewUrl(url);
      setZoom(1);
      setPan({ x: 0, y: 0 });
    };
    nextImage.onerror = () => {
      URL.revokeObjectURL(url);
      setError("This image could not be opened. Choose another JPG or PNG.");
    };
    nextImage.src = url;
  }

  const imageScale = image
    ? cropSize / (Math.min(image.naturalWidth, image.naturalHeight) / zoom)
    : 1;
  const maxPanX = image ? Math.max(0, (image.naturalWidth * imageScale - cropSize) / 2) : 0;
  const maxPanY = image ? Math.max(0, (image.naturalHeight * imageScale - cropSize) / 2) : 0;

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (!image) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({ x: event.clientX, y: event.clientY, panX: pan.x, panY: pan.y });
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    if (!drag) return;
    setPan({
      x: Math.max(-maxPanX, Math.min(maxPanX, drag.panX + event.clientX - drag.x)),
      y: Math.max(-maxPanY, Math.min(maxPanY, drag.panY + event.clientY - drag.y)),
    });
  }

  function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!image || !file) {
      setError("Choose an image to continue.");
      return;
    }

    const side = Math.min(image.naturalWidth, image.naturalHeight) / zoom;
    const sx = (image.naturalWidth - side) / 2 - pan.x / imageScale;
    const sy = (image.naturalHeight - side) / 2 - pan.y / imageScale;
    const canvas = document.createElement("canvas");
    canvas.width = 800;
    canvas.height = 800;
    const context = canvas.getContext("2d");
    if (!context) {
      setError("Your browser could not prepare this image.");
      return;
    }
    context.drawImage(image, sx, sy, side, side, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) {
        setError("Your browser could not prepare this image.");
        return;
      }
      const data = new FormData();
      data.set("profilePicture", new File([blob], "profile.jpg", { type: "image/jpeg" }));
      setImage(null);
      setFile(null);
      setPreviewUrl("");
      setDrag(null);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      startTransition(() => { void updateTutorProfilePicture(data); });
    }, "image/jpeg", 0.94);
  }

  function cancelCrop() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImage(null);
    setFile(null);
    setPreviewUrl("");
    setDrag(null);
    setError("");
    if (fileInput.current) fileInput.current.value = "";
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-5">
        {currentPicture ? (
          <img src={`/api/tutor/profile-picture/${currentPicture}`} alt={`${name} profile`} className="h-24 w-24 rounded-3xl border-4 border-white object-cover shadow-lg ring-1 ring-slate-200" />
        ) : (
          <span className="flex h-24 w-24 items-center justify-center rounded-3xl border-4 border-white bg-gradient-to-br from-teal-500 to-cyan-700 text-3xl font-bold text-white shadow-lg ring-1 ring-slate-200">{name.charAt(0).toUpperCase()}</span>
        )}
        <div className="min-w-52 flex-1">
          <h2 className="text-lg font-bold text-slate-900">Profile photo</h2>
          <p className="mt-1 text-sm leading-6 text-slate-500">A clear, centered photo helps families recognize you in tutor listings.</p>
          <input
            ref={fileInput}
            type="file"
            accept=".jpg,.jpeg,.png,image/jpeg,image/png"
            className="sr-only"
            onChange={(event) => chooseImage(event.target.files?.[0])}
          />
          <button type="button" onClick={() => fileInput.current?.click()} className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:border-teal-500 hover:text-teal-800">
            <span aria-hidden="true">↻</span>{currentPicture ? "Change photo" : "Add profile photo"}
          </button>
          {error && <p role="alert" className="mt-3 text-sm font-medium text-red-700">{error}</p>}
        </div>
      </div>

      {image && previewUrl && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm" role="presentation">
          <div role="dialog" aria-modal="true" aria-labelledby="photo-editor-title" className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div><p className="text-xs font-bold uppercase tracking-[.18em] text-teal-700">Profile photo editor</p><h2 id="photo-editor-title" className="mt-1 text-2xl font-bold text-slate-900">Frame your photo</h2><p className="mt-2 text-sm text-slate-500">Drag the image to position it. The circular guide shows how your profile photo will appear.</p></div>
              <button type="button" onClick={cancelCrop} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xl text-slate-600 hover:bg-slate-200" aria-label="Close photo editor">×</button>
            </div>

            <form onSubmit={upload} className="mt-6 grid items-center gap-7 md:grid-cols-[minmax(0,1fr)_220px]">
              <div className="flex justify-center rounded-2xl bg-slate-100 p-4 sm:p-8">
                <div
                  className="relative h-[min(78vw,320px)] w-[min(78vw,320px)] touch-none cursor-grab overflow-hidden rounded-2xl bg-slate-300 active:cursor-grabbing"
                  onPointerDown={startDrag}
                  onPointerMove={moveDrag}
                  onPointerUp={() => setDrag(null)}
                  onPointerCancel={() => setDrag(null)}
                  aria-label="Drag to position your profile photo"
                >
                  <img
                    src={previewUrl}
                    alt="Photo crop preview"
                    draggable={false}
                    className="pointer-events-none absolute max-w-none select-none"
                    style={{ width: image.naturalWidth * imageScale, height: image.naturalHeight * imageScale, left: `calc(50% + ${pan.x}px)`, top: `calc(50% + ${pan.y}px)`, transform: "translate(-50%, -50%)" }}
                  />
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full border-2 border-white shadow-[0_0_0_999px_rgb(15_23_42_/_35%)]" />
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-black/10" />
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <div className="mb-2 flex justify-between text-sm font-semibold text-slate-700"><label htmlFor="photo-zoom">Zoom</label><span>{zoom.toFixed(1)}×</span></div>
                  <input id="photo-zoom" type="range" min="1" max="2.5" step="0.05" value={zoom} onChange={(event) => { setZoom(Number(event.target.value)); setPan({ x: 0, y: 0 }); }} />
                  <p className="mt-1 text-xs font-normal text-slate-500">Drag to center your face inside the circle.</p>
                </div>
                <div className="flex gap-3 md:flex-col">
                  <button type="submit" disabled={isPending} className="btn flex-1 disabled:cursor-wait disabled:opacity-60">{isPending ? "Saving photo…" : "Save profile photo"}</button>
                  <button type="button" onClick={cancelCrop} disabled={isPending} className="btn btn-secondary flex-1">Cancel</button>
                </div>
                <p className="text-xs leading-5 text-slate-500">Your image is cropped to a square and saved as a high-quality JPEG.</p>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
