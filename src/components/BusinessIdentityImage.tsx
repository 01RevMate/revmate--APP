import { useState } from "react";
import { Store } from "lucide-react";

/** Brand identity always wins over a gallery photo. A failed logo can fall
 * back to an approved photo, and a failed photo to the shop icon. */
export function BusinessIdentityImage({
  logo,
  photo,
  iconClass = "size-8",
}: {
  logo?: string | null;
  photo?: string | null;
  iconClass?: string;
}) {
  const [failed, setFailed] = useState<string[]>([]);
  const identity = logo && !failed.includes(logo) ? logo : null;
  const image = identity || (photo && !failed.includes(photo) ? photo : null);
  return image ? (
    <img
      key={image}
      src={image}
      alt=""
      loading="lazy"
      className={`size-full ${identity ? "object-contain p-2" : "object-cover"}`}
      onError={() => setFailed((previous) => [...previous, image])}
    />
  ) : (
    <Store className={`${iconClass} text-muted-foreground`} aria-hidden />
  );
}
