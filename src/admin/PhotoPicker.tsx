import { ArrowLeft, ArrowRight, Camera, ImagePlus, Trash2 } from "lucide-react";
import { MAX_PHOTOS, type usePhotos } from "./usePhotos";

export default function PhotoPicker({ photos, problems, uploading, add, retry, remove, move }: ReturnType<typeof usePhotos>) {
  const full = photos.length >= MAX_PHOTOS;
  const pick = (input: HTMLInputElement) => {
    add(Array.from(input.files ?? []));
    input.value = "";
  };
  return (
    <fieldset className="adm-photos">
      <legend>Photos</legend>
      <p className="adm-muted">Up to {MAX_PHOTOS}. The first photo is the cover.</p>
      {photos.length > 0 && (
        <ul>
          {photos.map((p, i) => (
            <li key={p.id} className={p.error ? "is-error" : ""}>
              <div className="adm-frame">
                {p.preview && <img src={p.preview} alt={`Photo ${i + 1}`} />}
                {i === 0 && <span className="adm-badge">Cover</span>}
                {!p.image && !p.error && <span className="adm-busy">Uploading…</span>}
              </div>
              {p.error && (
                <p className="adm-error" role="alert">
                  {p.error} <button type="button" className="btn btn-ghost" onClick={() => retry(p)}>Retry</button>
                </p>
              )}
              <div className="adm-tools">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move photo ${i + 1} earlier`}>
                  <ArrowLeft size={18} aria-hidden="true" />
                </button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === photos.length - 1} aria-label={`Move photo ${i + 1} later`}>
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
                <button type="button" onClick={() => remove(p.id)} aria-label={`Remove photo ${i + 1}`}>
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="adm-pickers">
        <label className={`btn btn-ghost adm-add ${full ? "is-off" : ""}`}>
          <ImagePlus size={18} aria-hidden="true" /> Add photos
          {/* "image/*" opens the gallery on Android. A list of types opens the file browser. */}
          <input type="file" className="sr-only" accept="image/*" multiple disabled={full} onChange={(e) => pick(e.target)} />
        </label>
        {/* Newer Android galleries offer no camera, so it gets its own button on touch screens. */}
        <label className={`btn btn-ghost adm-add adm-camera ${full ? "is-off" : ""}`}>
          <Camera size={18} aria-hidden="true" /> Take photo
          <input type="file" className="sr-only" accept="image/*" capture="environment" disabled={full} onChange={(e) => pick(e.target)} />
        </label>
      </div>
      <p className="adm-muted" role="status">
        {uploading ? `Uploading ${uploading} ${uploading === 1 ? "photo" : "photos"}. Wait before saving.` : ""}
      </p>
      {problems.map((text) => <p key={text} className="adm-error" role="alert">{text}</p>)}
    </fieldset>
  );
}
