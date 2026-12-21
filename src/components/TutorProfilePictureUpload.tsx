"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { updateTutorProfilePicture } from "@/actions/tutor-profile";

export default function TutorProfilePictureUpload({
  currentPicture,
  name,
}: {
  currentPicture: string | null;
  name: string;
}) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [preview, setPreview] = useState("");
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  function chooseImage(file?: File) {
    setError("");
    setImage(null);
    setPreview("");
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    if (!file) return;
    const url = URL.createObjectURL(file);
    const nextImage = new Image();
    nextImage.onload = () => {
      setImage(nextImage);
      setPreview(url);
    };
    nextImage.onerror = () => {
      URL.revokeObjectURL(url);
      setError("Choose a valid JPG or PNG image.");
    };
    nextImage.src = url;
  }

  function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!image || !inputRef.current?.files?.[0]) {
      setError("Choose an image before uploading.");
      return;
    }

    const side = Math.min(image.naturalWidth, image.naturalHeight) / zoom;
    const maxX = (image.naturalWidth - side) / 2;
    const maxY = (image.naturalHeight - side) / 2;
    const sx = maxX + (offsetX / 100) * maxX;
    const sy = maxY + (offsetY / 100) * maxY;
    const canvas = document.createElement("canvas");
    canvas.width = 600;
    canvas.height = 600;
    const context = canvas.getContext("2d");
    if (!context) {
      setError("Your browser could not prepare this image.");
      return;
    }
    context.drawImage(image, sx, sy, side, side, 0, 0, 600, 600);
    canvas.toBlob((blob) => {
      if (!blob) {
        setError("Your browser could not prepare this image.");
        return;
      }
      const data = new FormData();
      data.set("profilePicture", new File([blob], "profile.jpg", { type: "image/jpeg" }));
      startTransition(() => {
        void updateTutorProfilePicture(data);
      });
    }, "image/jpeg", 0.9);
  }

  return (
    <div className="mt-5 flex flex-wrap items-start gap-5">
      {currentPicture && !preview ? (
        <img src={`/api/tutor/profile-picture/${currentPicture}`} alt={`${name} profile`} className="h-24 w-24 rounded-2xl object-cover" />
      ) : !preview ? (
        <span className="flex h-24 w-24 items-center justify-center rounded-2xl bg-teal-100 text-3xl font-bold text-teal-800">{name.charAt(0).toUpperCase()}</span>
      ) : null}

      <div className="min-w-0 flex-1">
        <label>
          Choose profile picture
          <input ref={inputRef} type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" onChange={(event) => chooseImage(event.target.files?.[0])} />
        </label>

        {preview && image && (
          <form onSubmit={upload} className="mt-4 flex flex-wrap items-end gap-5">
            <div>
              <p className="mb-2 text-sm font-semibold">Adjust your crop</p>
              <div className="h-48 w-48 overflow-hidden rounded-full bg-slate-100">
                <img src={preview} alt="Profile crop preview" className="h-full w-full object-cover" style={{ objectPosition: `${50 + offsetX / 2}% ${50 + offsetY / 2}%`, transform: `scale(${zoom})` }} />
              </div>
            </div>
            <div className="min-w-52 flex-1 space-y-3">
              <label>Zoom<input type="range" min="1" max="2.5" step="0.05" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} /></label>
              <label>Horizontal position<input type="range" min="-100" max="100" value={offsetX} onChange={(event) => setOffsetX(Number(event.target.value))} /></label>
              <label>Vertical position<input type="range" min="-100" max="100" value={offsetY} onChange={(event) => setOffsetY(Number(event.target.value))} /></label>
              <button className="btn" type="submit" disabled={isPending}>{isPending ? "Uploading…" : "Upload adjusted picture"}</button>
            </div>
          </form>
        )}
        {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      </div>
    </div>
  );
}
