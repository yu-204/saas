"use client";
import { useEffect, useRef, useState } from "react";
export function UploadedImage({
  src,
  alt,
  className,
  large = false,
}: {
  src: string;
  alt: string;
  className: string;
  large?: boolean;
}) {
  const ref = useRef<HTMLImageElement>(null);
  const [url, setUrl] = useState("");
  useEffect(() => {
    const image = ref.current!;
    const controller = new AbortController();
    let blobUrl = "";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const token = location.pathname.match(/^\/c\/([\w-]{43})$/)?.[1];
        // Never forward a link token to a URL supplied by the browser or an agency.
        if (!/^\/media\/[a-f0-9-]{36}$/.test(src)) return;
        fetch(src + (large ? "" : "?small"), {
          headers: token ? { Authorization: "Bearer " + token } : {},
          signal: controller.signal,
          redirect: "error",
          cache: "no-store",
        })
          .then((response) => (response.ok ? response.blob() : null))
          .then((blob) => {
            if (!blob || controller.signal.aborted) return;
            blobUrl = URL.createObjectURL(blob);
            setUrl(blobUrl);
          })
          .catch(() => {
            /* Leave the accessible fallback on revocation or network loss. */
          });
      },
      { rootMargin: "300px" },
    );
    observer.observe(image);
    return () => {
      observer.disconnect();
      controller.abort();
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [src, large]);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={ref} src={url || undefined} alt={alt} className={className} />
  );
}
