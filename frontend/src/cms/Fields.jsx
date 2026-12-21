import { useState } from "react";
import axios from "axios";
import ImageUpload from "../components/ImageUpload";

export const defaults = (fields) =>
  Object.fromEntries(fields.map((f) => [f.key, structuredClone(f.default)]));

export const move = (list, index, offset) => {
  const n = index + offset;
  if (n < 0 || n >= list.length) return list;
  const copy = [...list];
  [copy[index], copy[n]] = [copy[n], copy[index]];
  return copy;
};

function ImageField({ field, value, onChange }) {
  const [library, setLibrary] = useState(null);
  const [error, setError] = useState("");
  return (
    <div className="cms-image-field">
      <label>
        {field.label}
        <input
          className="form-control"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder="/images/... or https://..."
        />
      </label>
      <ImageUpload label="Upload image" value={value} onChange={onChange} />
      <button
        type="button"
        className="btn btn-outline"
        onClick={() => {
          if (library) {
            setLibrary(null);
            return;
          }
          setError("");
          axios
            .get("/api/upload")
            .then((r) =>
              setLibrary(
                (Array.isArray(r.data) ? r.data : []).filter(
                  (x) => !/\.(pdf|mp4|webm|mov)$/i.test(x.name),
                ),
              ),
            )
            .catch((e) =>
              setError(e.response?.data?.message || "Library unavailable"),
            );
        }}
      >
        {library ? "Close library" : "Choose uploaded image"}
      </button>
      {error && <p role="alert">{error}</p>}
      {library && (
        <div className="cms-media-grid">
          {library.map((x) => (
            <button
              type="button"
              key={x.name}
              onClick={() => {
                onChange(x.url);
                setLibrary(null);
              }}
            >
              <img src={x.url} alt={x.name} />
              <span>{x.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function VideoField({ field, value, onChange }) {
  const [uploading, setUploading] = useState(false);
  const [library, setLibrary] = useState(null);
  const [error, setError] = useState("");

  async function handleVideoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    const body = new FormData();
    body.append("image", file); // Matches upload.single("image") in uploadRoutes.js
    try {
      const res = await axios.post("/api/upload", body);
      const uploadedUrl = res.data?.url || res.data?.imageUrl || "";
      if (uploadedUrl) {
        onChange(uploadedUrl);
      } else {
        setError("Upload succeeded but no URL was returned.");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Video upload failed.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  return (
    <div className="cms-image-field">
      <label>
        {field.label}
        <input
          className="form-control"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder="/uploads/... or https://youtube.com/..."
        />
      </label>

      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "6px" }}>
        <label
          className="btn btn-outline"
          style={{ cursor: uploading ? "wait" : "pointer", margin: 0 }}
        >
          {uploading ? "Uploading Video…" : "Upload Video (MP4/WebM/MOV)"}
          <input
            type="file"
            accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
            disabled={uploading}
            style={{ display: "none" }}
            onChange={handleVideoUpload}
          />
        </label>

        <button
          type="button"
          className="btn btn-outline"
          onClick={() => {
            if (library) {
              setLibrary(null);
              return;
            }
            setError("");
            axios
              .get("/api/upload")
              .then((r) =>
                setLibrary(
                  (Array.isArray(r.data) ? r.data : []).filter((x) =>
                    /\.(mp4|webm|mov)$/i.test(x.name),
                  ),
                ),
              )
              .catch((e) =>
                setError(e.response?.data?.message || "Library unavailable"),
              );
          }}
        >
          {library ? "Close video library" : "Choose uploaded video"}
        </button>
      </div>

      {error && <p role="alert">{error}</p>}

      {library && (
        <div className="cms-media-grid">
          {library.length === 0 ? (
            <p>No videos uploaded yet.</p>
          ) : (
            library.map((x) => (
              <button
                type="button"
                key={x.name}
                onClick={() => {
                  onChange(x.url);
                  setLibrary(null);
                }}
              >
                <span style={{ fontSize: "1.5rem" }}>🎬</span>
                <span>{x.name}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function PdfField({ field, value, onChange }) {
  const [uploading, setUploading] = useState(false);
  const [library, setLibrary] = useState(null);
  const [error, setError] = useState("");

  async function handlePdfUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    const body = new FormData();
    body.append("image", file); // Matches upload.single("image") in uploadRoutes.js
    try {
      const res = await axios.post("/api/upload", body);
      const uploadedUrl = res.data?.url || res.data?.imageUrl || "";
      if (uploadedUrl) {
        onChange(uploadedUrl);
      } else {
        setError("Upload succeeded but no URL was returned.");
      }
    } catch (err) {
      setError(err.response?.data?.message || "PDF upload failed.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  return (
    <div className="cms-image-field">
      <label>
        {field.label}
        <input
          className="form-control"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder="/uploads/... or https://..."
        />
      </label>

      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "6px" }}>
        <label
          className="btn btn-outline"
          style={{ cursor: uploading ? "wait" : "pointer", margin: 0 }}
        >
          {uploading ? "Uploading PDF…" : "Upload PDF"}
          <input
            type="file"
            accept="application/pdf,.pdf"
            disabled={uploading}
            style={{ display: "none" }}
            onChange={handlePdfUpload}
          />
        </label>

        <button
          type="button"
          className="btn btn-outline"
          onClick={() => {
            if (library) {
              setLibrary(null);
              return;
            }
            setError("");
            axios
              .get("/api/upload")
              .then((r) =>
                setLibrary(
                  (Array.isArray(r.data) ? r.data : []).filter((x) =>
                    x.name.toLowerCase().endsWith(".pdf"),
                  ),
                ),
              )
              .catch((e) =>
                setError(e.response?.data?.message || "Library unavailable"),
              );
          }}
        >
          {library ? "Close PDF library" : "Choose uploaded PDF"}
        </button>

        {value && (
          <a
            href={value}
            target="_blank"
            rel="noreferrer"
            className="btn btn-outline"
          >
            Preview PDF
          </a>
        )}
      </div>

      {error && <p role="alert">{error}</p>}

      {library && (
        <div className="cms-media-grid">
          {library.length === 0 ? (
            <p>No PDFs uploaded yet.</p>
          ) : (
            library.map((x) => (
              <button
                type="button"
                key={x.name}
                onClick={() => {
                  onChange(x.url);
                  setLibrary(null);
                }}
              >
                <span style={{ fontSize: "1.5rem" }}>📄</span>
                <span>{x.name}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export function Fields({ fields, value, onChange }) {
  return (
    <div className="cms-fields">
      {fields.map((f) => {
        const v = value?.[f.key] ?? structuredClone(f.default);
        const set = (x) => onChange({ ...value, [f.key]: x });

        if (f.type === "repeater")
          return (
            <fieldset key={f.key} className="cms-repeater">
              <legend>{f.label}</legend>
              {v.map((item, i) => (
                <div className="cms-repeat-item" key={i}>
                  <div className="cms-row-tools">
                    <strong>
                      {item.title ||
                        item.label ||
                        item.day ||
                        item.key ||
                        "Item " + (i + 1)}
                    </strong>
                    <button
                      type="button"
                      disabled={!i}
                      onClick={() => set(move(v, i, -1))}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={i === v.length - 1}
                      onClick={() => set(move(v, i, 1))}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => set(v.filter((_, j) => j !== i))}
                    >
                      Remove
                    </button>
                  </div>
                  <Fields
                    fields={f.fields}
                    value={item}
                    onChange={(x) =>
                      set(v.map((old, j) => (j === i ? x : old)))
                    }
                  />
                </div>
              ))}
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => set([...v, defaults(f.fields)])}
              >
                + Add item
              </button>
            </fieldset>
          );

        if (f.type === "image")
          return <ImageField key={f.key} field={f} value={v} onChange={set} />;

        if (f.key === "videoUrl" || f.type === "video")
          return <VideoField key={f.key} field={f} value={v} onChange={set} />;

        if (f.key === "mediaUrl" || f.type === "file")
          return <PdfField key={f.key} field={f} value={v} onChange={set} />;

        return (
          <label
            className={
              "form-group cms-field " +
              (f.type === "textarea" ? "cms-full" : "")
            }
            key={f.key}
          >
            {f.label}
            {f.type === "textarea" ? (
              <textarea
                className="form-control"
                rows={4}
                value={v}
                onChange={(e) => set(e.target.value)}
              />
            ) : f.type === "boolean" ? (
              <input
                type="checkbox"
                checked={v}
                onChange={(e) => set(e.target.checked)}
              />
            ) : f.type === "select" ? (
              <select
                className="form-control"
                value={v}
                onChange={(e) => set(e.target.value)}
              >
                {f.options.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            ) : (
              <input
                className="form-control"
                type={
                  f.type === "number"
                    ? "number"
                    : f.type === "color"
                      ? "color"
                      : "text"
                }
                min={f.min}
                max={f.max}
                value={v}
                onChange={(e) =>
                  set(
                    f.type === "number"
                      ? Number(e.target.value)
                      : e.target.value,
                  )
                }
              />
            )}
          </label>
        );
      })}
    </div>
  );
}