import { useEffect, useState } from "react";
import axios from "axios";
import { Fields, defaults, move } from "./Fields";
import SectionRenderer from "./SectionRenderer";
import { showSuccess, showError, confirmAction } from "../utils/alerts";

const api = "/api/cms";

export const message = (e) =>
  e.response?.data?.message || e.message || "Request failed";

export function PageTree({ schema, pages, active, onSelect }) {
  const [open, setOpen] = useState({ PLAN_YOUR_VISIT: true });
  const groups = schema?.groups || [];
  const home = pages.find((p) => p.slug === "home");

  return (
    <div className="cms-tree">
      <button
        className={"dash-link " + (active === "cms:overview" ? "active" : "")}
        onClick={() => onSelect("cms:overview")}
      >
        Website pages <span>{pages.length}</span>
      </button>

      {home && (
        <button
          className={
            "dash-link " + (active === "cms:page:" + home._id ? "active" : "")
          }
          onClick={() => onSelect("cms:page:" + home._id)}
        >
          Home
        </button>
      )}

      {groups
        .filter((g) => g.key !== "HOME")
        .map((g) => {
          const rows = pages
            .filter((p) => p.draftGroup === g.key)
            .sort(
              (a, b) =>
                a.draftOrder - b.draftOrder ||
                a.draftTitle.localeCompare(b.draftTitle)
            );
          return (
            <div key={g.key}>
              <button
                className="dash-link cms-tree-group"
                aria-expanded={!!open[g.key]}
                onClick={() => setOpen((o) => ({ ...o, [g.key]: !o[g.key] }))}
              >
                {open[g.key] ? "▾" : "▸"} {g.label} <span>{rows.length}</span>
              </button>
              {open[g.key] && (
                <div className="cms-tree-children">
                  {rows.map((p) => (
                    <button
                      key={p._id}
                      className={
                        "dash-link " +
                        (active === "cms:page:" + p._id ? "active" : "")
                      }
                      style={{
                        paddingLeft: p.draftParent ? 22 : 10,
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                      onClick={() => onSelect("cms:page:" + p._id)}
                    >
                      {p.draftParent && (
                        <span className="cms-subpage-arrow" aria-hidden="true">
                          ↳
                        </span>
                      )}
                      <span>{p.draftTitle}</span>
                      {!p.isPublished && <small>Draft</small>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}

      <button
        className={"dash-link " + (active === "cms:site" ? "active" : "")}
        onClick={() => onSelect("cms:site")}
      >
        Header, navigation &amp; footer
      </button>
      {/* Hidden: managed directly inside Pages
      <button
        className={"dash-link " + (active === "cms:posts" ? "active" : "")}
        onClick={() => onSelect("cms:posts")}
      >
        Sermons, blogs &amp; newsletters
      </button>
      */}
      <button
        className={"dash-link " + (active === "cms:media" ? "active" : "")}
        onClick={() => onSelect("cms:media")}
      >
        Media library
      </button>
    </div>
  );
}

export function CmsOverview({ schema, pages, refresh, onSelect }) {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [create, setCreate] = useState(false);
  const [draft, setDraft] = useState(null);

  async function run(fn, successTitle, successText) {
    setBusy(true);
    setMsg("");
    try {
      await fn();
      if (successTitle) {
        await showSuccess(successTitle, successText || "");
      }
    } catch (e) {
      const errMsg = message(e);
      setMsg(errMsg);
      showError("Action Failed", errMsg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="cms-workspace">
      <div className="cms-heading">
        <div>
          <h1>Website pages</h1>
          <p>
            {pages.length} pages · {pages.filter((p) => p.isPublished).length}{" "}
            published
          </p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => {
            setDraft({ ...defaults(schema.pageFields), sections: [] });
            setCreate(true);
          }}
          disabled={!schema}
        >
          + New page
        </button>
      </div>

      {msg && <p role="status">{msg}</p>}

      <div className="card">
        <h3>Page catalog</h3>
        <p>
          Initialize missing pages from the approved navigation structure
          without overwriting existing CMS edits.
        </p>
        <button
          className="btn btn-outline"
          disabled={busy}
          onClick={() =>
            run(
              async () => {
                await axios.post(api + "/initialize");
                await refresh();
              },
              "Catalog Initialized!",
              "Missing pages have been created safely."
            )
          }
        >
          Initialize / repair page catalog
        </button>
      </div>

      {create && (
        <div className="card">
          <h3>Create new page</h3>
          <Fields
            fields={schema.pageFields}
            value={draft}
            onChange={setDraft}
          />
          <button
            className="btn btn-primary"
            disabled={busy}
            onClick={() =>
              run(
                async () => {
                  const r = await axios.post(api + "/pages", draft);
                  await refresh();
                  setCreate(false);
                  onSelect("cms:page:" + r.data.id);
                },
                "Page Created!",
                "Your new draft page is ready to edit."
              )
            }
          >
            Create draft
          </button>{" "}
          <button className="btn btn-outline" onClick={() => setCreate(false)}>
            Cancel
          </button>
        </div>
      )}

      {schema?.groups.map((g) => (
        <div className="card" key={g.key}>
          <h3>{g.label}</h3>
          <div className="cms-page-list">
            {pages
              .filter((p) => p.draftGroup === g.key)
              .sort((a, b) => a.draftOrder - b.draftOrder)
              .map((p) => (
                <button
                  key={p._id}
                  onClick={() => onSelect("cms:page:" + p._id)}
                >
                  <span>{p.draftTitle}</span>
                  <small>{p.isPublished ? "Published" : "Draft"}</small>
                  <span>→</span>
                </button>
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function PageEditor({ id, schema, refresh, onSelect, onDirty }) {
  const [doc, setDoc] = useState(null);
  const [draft, setDraft] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [type, setType] = useState("TEXT");
  const [preview, setPreview] = useState(false);

  const dirty = !!(
    doc &&
    draft &&
    JSON.stringify(doc.draft) !== JSON.stringify(draft)
  );

  useEffect(() => {
    onDirty?.(dirty);
    const fn = (e) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", fn);
    return () => {
      window.removeEventListener("beforeunload", fn);
      onDirty?.(false);
    };
  }, [dirty, onDirty]);

  useEffect(() => {
    let live = true;
    setDoc(null);
    setMsg("");
    axios
      .get(api + "/pages/" + id)
      .then((r) => {
        if (live) {
          setDoc(r.data);
          setDraft(r.data.draft);
        }
      })
      .catch((e) => live && setMsg(message(e)));
    return () => {
      live = false;
    };
  }, [id]);

  async function run(fn, successTitle, successText) {
    setBusy(true);
    setMsg("");
    try {
      const r = await fn();
      if (r && r.data) {
        setDoc(r.data);
        setDraft(r.data.draft);
      }
      await refresh();
      if (successTitle) {
        await showSuccess(successTitle, successText || "");
      }
    } catch (e) {
      const errMsg = message(e);
      setMsg(errMsg);
      showError("Action Failed", errMsg);
    } finally {
      setBusy(false);
    }
  }

  if (!doc || !schema) return <p role="status">{msg || "Loading editor…"}</p>;

  const setSections = (sections) => setDraft((d) => ({ ...d, sections }));
  const changeSection = (i, x) =>
    setSections(draft.sections.map((old, j) => (i === j ? x : old)));

  return (
    <div className="cms-workspace">
      <div className="cms-heading">
        <div>
          <small>
            {schema.groups.find((g) => g.key === draft.sectionGroup)?.label} /{" "}
            {draft.title}
          </small>
          <h1>{draft.title}</h1>
          <span className="cms-status">
            {doc.isPublished ? "Published" : "Unpublished"}
            {dirty ? " · Unsaved changes" : ""}
          </span>
        </div>

        <div className="cms-toolbar">
          <button
            className="btn btn-outline"
            onClick={() => setPreview(!preview)}
          >
            {preview ? "Edit page" : "Preview draft"}
          </button>

          <button
            className="btn btn-outline"
            disabled={busy || !dirty}
            onClick={() =>
              run(
                () =>
                  axios.put(api + "/pages/" + id + "/draft", {
                    version: doc.version,
                    draft,
                  }),
                "Draft Saved!",
                "Your changes are saved. Click Publish when you're ready to go live."
              )
            }
          >
            Save draft
          </button>

          <button
            className="btn btn-primary"
            disabled={busy || dirty}
            onClick={() =>
              run(
                () =>
                  axios.post(api + "/pages/" + id + "/publish", {
                    version: doc.version,
                  }),
                "Published!",
                `"${draft.title}" is now live on the website.`
              )
            }
          >
            Publish saved draft
          </button>
        </div>
      </div>

      {msg && (
        <p className="cms-notice" role="status">
          {msg}
        </p>
      )}

      {preview ? (
        <div className="cms-preview">
          <SectionRenderer sections={draft.sections} />
        </div>
      ) : (
        <>
          <details className="card cms-panel">
            <summary>Page details &amp; navigation</summary>
            <Fields
              fields={schema.pageFields}
              value={draft}
              onChange={setDraft}
            />
          </details>

          <div className="cms-heading">
            <h2>Page sections</h2>
            <small>Edit, hide, reorder or remove individual sections.</small>
          </div>

          {draft.sections.map((s, i) => (
            <details key={s.id} className="card cms-panel">
              <summary>
                {i + 1}. {s.label}{" "}
                <small>{s.enabled ? "Visible" : "Hidden"}</small>
              </summary>

              <div className="cms-row-tools">
                <label>
                  Section name{" "}
                  <input
                    className="form-control"
                    value={s.label}
                    onChange={(e) =>
                      changeSection(i, { ...s, label: e.target.value })
                    }
                  />
                </label>

                <label>
                  <input
                    type="checkbox"
                    checked={s.enabled}
                    onChange={(e) =>
                      changeSection(i, { ...s, enabled: e.target.checked })
                    }
                  />{" "}
                  Visible
                </label>

                <button
                  disabled={i === 0}
                  onClick={() => setSections(move(draft.sections, i, -1))}
                >
                  ↑ Up
                </button>
                <button
                  disabled={i === draft.sections.length - 1}
                  onClick={() => setSections(move(draft.sections, i, 1))}
                >
                  ↓ Down
                </button>
                <button
                  onClick={() =>
                    setSections([
                      ...draft.sections.slice(0, i + 1),
                      { ...structuredClone(s), id: crypto.randomUUID() },
                      ...draft.sections.slice(i + 1),
                    ])
                  }
                >
                  Duplicate
                </button>
                <button
                  onClick={async () => {
                    const ok = await confirmAction({
                      title: "Remove section?",
                      text: `Remove "${s.label}" from this draft?`,
                      confirmButtonText: "Yes, remove",
                      isDanger: true,
                    });
                    if (ok) {
                      setSections(draft.sections.filter((_, j) => i !== j));
                    }
                  }}
                >
                  Remove
                </button>
              </div>

              <Fields
                fields={schema.sectionTypes[s.type].fields}
                value={s.data}
                onChange={(data) => changeSection(i, { ...s, data })}
              />
            </details>
          ))}

          <div className="card cms-toolbar">
            <select
              className="form-control"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              {Object.entries(schema.sectionTypes).map(([k, v]) => (
                <option value={k} key={k}>
                  {v.label}
                </option>
              ))}
            </select>
            <button
              className="btn btn-primary"
              onClick={() =>
                setSections([
                  ...draft.sections,
                  {
                    id: crypto.randomUUID(),
                    type,
                    label: schema.sectionTypes[type].label,
                    enabled: true,
                    data: defaults(schema.sectionTypes[type].fields),
                  },
                ])
              }
            >
              + Add section
            </button>
          </div>
        </>
      )}

      <div className="card">
        <h3>Publication history</h3>
        {doc.history.length === 0 ? (
          <p>No previous publication yet.</p>
        ) : (
          doc.history.map((h, i) => (
            <div key={i} className="cms-row-tools">
              <span>
                {new Date(h.at).toLocaleString()} · {h.action}
              </span>
              <button
                disabled={busy || dirty}
                onClick={() =>
                  run(
                    () =>
                      axios.post(api + "/pages/" + id + "/restore", {
                        version: doc.version,
                        index: i,
                      }),
                    "Restored!",
                    "That previous version has been restored to your draft."
                  )
                }
              >
                Restore to draft
              </button>
            </div>
          ))
        )}

        <div className="cms-toolbar">
          {doc.isPublished && (
            <button
              className="btn btn-outline"
              disabled={busy || dirty}
              onClick={async () => {
                const ok = await confirmAction({
                  title: "Unpublish this page?",
                  text: "Visitors will no longer see this page on the live site.",
                  confirmButtonText: "Yes, unpublish",
                  isDanger: true,
                });
                if (!ok) return;
                run(
                  () =>
                    axios.post(api + "/pages/" + id + "/unpublish", {
                      version: doc.version,
                    }),
                  "Unpublished",
                  "The page has been removed from the live website."
                );
              }}
            >
              Unpublish
            </button>
          )}

          {!doc.isPublished && draft.slug !== "home" && (
            <button
              className="btn btn-danger"
              disabled={busy || dirty}
              onClick={async () => {
                const ok = await confirmAction({
                  title: "Delete page permanently?",
                  text: "This unpublished page cannot be recovered.",
                  confirmButtonText: "Yes, delete",
                  isDanger: true,
                });
                if (!ok) return;
                run(
                  async () => {
                    await axios.delete(api + "/pages/" + id, {
                      data: { version: doc.version },
                    });
                    onSelect("cms:overview");
                    return null;
                  },
                  "Deleted",
                  "The unpublished page has been deleted."
                );
              }}
            >
              Delete draft
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function SiteEditor({ schema, onDirty }) {
  const [doc, setDoc] = useState(null);
  const [draft, setDraft] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    axios
      .get(api + "/site")
      .then((r) => {
        setDoc(r.data);
        setDraft(r.data.draft);
      })
      .catch((e) => setMsg(message(e)));
  }, []);

  const dirty = !!(doc && JSON.stringify(doc.draft) !== JSON.stringify(draft));

  useEffect(() => {
    onDirty?.(dirty);
    return () => onDirty?.(false);
  }, [dirty, onDirty]);

  async function run(fn, successTitle, successText) {
    setBusy(true);
    setMsg("");
    try {
      const r = await fn();
      setDoc(r.data);
      setDraft(r.data.draft);
      if (successTitle) {
        await showSuccess(successTitle, successText || "");
      }
    } catch (e) {
      const errMsg = message(e);
      setMsg(errMsg);
      showError("Action Failed", errMsg);
    } finally {
      setBusy(false);
    }
  }

  if (!doc || !schema) return <p>{msg || "Loading settings…"}</p>;

  const socialKeys = [
    "socialCcb",
    "socialFacebook",
    "socialYouTube",
    "socialInstagram",
    "socialEmail",
  ];
  const contactKeys = [
    "contactHeading",
    "contactSubtitle",
    "contactAddress",
    "contactPhone",
    "contactEmail",
    "contactOfficeHours",
    "contactNote",
  ];

  const generalFields = schema.siteFields.filter(
    (f) => !socialKeys.includes(f.key) && !contactKeys.includes(f.key)
  );
  const socialFields = schema.siteFields.filter((f) =>
    socialKeys.includes(f.key)
  );
  const contactFields = schema.siteFields.filter((f) =>
    contactKeys.includes(f.key)
  );

  return (
    <div className="cms-workspace">
      <div className="cms-heading">
        <h1>Header, navigation &amp; footer</h1>
        <div className="cms-toolbar">
          <button
            disabled={!dirty || busy}
            className="btn btn-outline"
            onClick={() =>
              run(
                () =>
                  axios.put(api + "/site/draft", {
                    version: doc.version,
                    draft,
                  }),
                "Draft Saved!",
                "Header, navigation, and footer draft saved."
              )
            }
          >
            Save draft
          </button>

          <button
            disabled={dirty || busy}
            className="btn btn-primary"
            onClick={() =>
              run(
                () =>
                  axios.post(api + "/site/publish", { version: doc.version }),
                "Published!",
                "Your site settings are now live on the website."
              )
            }
          >
            Publish settings
          </button>
        </div>
      </div>

      {msg && <p role="status">{msg}</p>}

      <div className="card">
        <h3>General Header, Navigation &amp; Footer</h3>
        <Fields value={draft} fields={generalFields} onChange={setDraft} />
      </div>

      <div className="card">
        <h3>Footer Social Links</h3>
        <Fields value={draft} fields={socialFields} onChange={setDraft} />
      </div>

      <div className="card">
        <h3>Contact Page Left Panel</h3>
        <Fields value={draft} fields={contactFields} onChange={setDraft} />
      </div>

      <div className="card">
        <h3>Settings history</h3>
        {doc.history.map((h, i) => (
          <div className="cms-row-tools" key={i}>
            <span>{new Date(h.at).toLocaleString()}</span>
            <button
              disabled={busy || dirty}
              onClick={() =>
                run(
                  () =>
                    axios.post(api + "/site/restore", {
                      version: doc.version,
                      index: i,
                    }),
                  "Restored!",
                  "Previous site settings restored to draft."
                )
              }
            >
              Restore draft
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MediaLibrary() {
  const [items, setItems] = useState([]);
  const [msg, setMsg] = useState("");

  const refresh = () =>
    axios
      .get("/api/upload")
      .then((r) => setItems(r.data))
      .catch((e) => setMsg(message(e)));

  useEffect(() => {
    refresh();
  }, []);

  async function upload(e) {
    const file = e.target.files[0];
    if (!file) return;
    const body = new FormData();
    body.append("image", file);
    try {
      await axios.post("/api/upload", body);
      await refresh();
      await showSuccess("Uploaded!", "Image added to the media library.");
    } catch (e) {
      const errMsg = message(e);
      setMsg(errMsg);
      showError("Upload Failed", errMsg);
    }
  }

  return (
    <div className="cms-workspace">
      <h1>Media library</h1>
      <label>
        Upload image{" "}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={upload}
        />
      </label>
      {msg && <p role="status">{msg}</p>}
      <div className="cms-media-grid">
        {items.map((x) => (
          <div className="card" key={x.name}>
            <img src={x.url} alt={x.name} />
            <input readOnly value={x.url} className="form-control" />
            <button
              onClick={() =>
                navigator.clipboard
                  .writeText(x.url)
                  .then(() => showSuccess("Copied!", "Image URL copied to clipboard."))
                  .catch(() =>
                    showError("Copy Failed", "Copy the displayed URL manually.")
                  )
              }
            >
              Copy URL
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}