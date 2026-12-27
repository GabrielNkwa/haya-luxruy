import { useState } from "react";
import { mediaUrl } from "../../lib/format";
import type { ProductImage } from "../../types";

export function Gallery({ images, name }: { images: ProductImage[]; name: string }) {
  const [index, setIndex] = useState(0);
  const shown = images.slice(0, 8);
  const current = shown[index] ?? shown[0];
  return (
    <div className="gallery">
      <div className="photo">
        {current ? (
          <img key={current.key} src={mediaUrl(current.key)} alt={`${name}, photo ${index + 1} of ${shown.length}`} fetchPriority="high" />
        ) : (
          <img className="no-photo" src="/brand/logo.png" alt="No photo yet" />
        )}
      </div>
      {shown.length > 1 && (
        <ul>
          {shown.map((image, i) => (
            <li key={image.key}>
              <button type="button" aria-pressed={current === image} aria-label={`Show photo ${i + 1}`} onClick={() => setIndex(i)}>
                <img src={mediaUrl(image.thumb)} alt="" loading="lazy" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
