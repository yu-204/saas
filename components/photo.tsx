import { UploadedImage } from "./uploaded-image";
import type { Property } from "@/lib/security/buyer";
export function Photo({
  image,
  eager = false,
  large = false,
}: {
  image: Property["images"][number];
  eager?: boolean;
  large?: boolean;
}) {
  if (image.src.startsWith("/media/"))
    return (
      <UploadedImage
        key={image.src}
        src={image.src}
        alt={image.alt}
        large={large || eager}
        className="size-full object-cover"
      />
    );
  const small = image.src.replace(".webp", "-sm.webp");
  const medium = image.src.replace("-0.webp", "-0-md.webp");
  // Static WebP sizes are already optimised and work without a remote loader.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="size-full object-cover"
      src={image.src}
      srcSet={
        small +
        " 480w, " +
        (medium !== image.src ? medium + " 768w, " : "") +
        image.src +
        " 1024w"
      }
      sizes={
        large
          ? "(max-width: 900px) 100vw, 900px"
          : "(max-width:767px) 91vw, (max-width:1023px) 45vw, 380px"
      }
      loading={eager ? "eager" : "lazy"}
      alt={image.alt}
      width={1024}
      height={512}
    />
  );
}
