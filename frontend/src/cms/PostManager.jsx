import { useEffect, useState } from 'react';
import axios from 'axios';
import { Fields } from './Fields';
import { message } from './CmsWorkspace';
import { showSuccess, showError, confirmAction } from '../utils/alerts';

const categories = [
  'SERMON',
  'BLOG',
  'NEWSLETTER',
  'ANNOUNCEMENT',
  'CURRICULUM',
  'BULLETIN',
  'STAFF',
  'RESOURCE',
];

const field = (key, label, type = 'text', defaultValue = '', options) => ({
  key,
  label,
  type,
  default: defaultValue,
  options,
});

const commonFields = [
  field('title', 'Title'),
  field('slug', 'Slug (optional)'),
  field('publishedDate', 'Published Date (YYYY-MM-DD, e.g. 2026-12-20)'),
  field('isPublished', 'Published (Show on public website)', 'boolean', true),
  field('membersOnly', 'Members only', 'boolean', false),
  field('featured', 'Featured', 'boolean', false),
];

const FIELDS_BY_CATEGORY = {
  SERMON: [
    field('title', 'Sermon Title'),
    field('subtitle', 'Subtitle (e.g. The Third Sunday in Advent)'),
    field('publishedDate', 'Sermon Date (YYYY-MM-DD)'),
    field('speakerOrAuthor', 'Preacher'),
    field('scripture', 'Scripture (e.g. 1 Thessalonians 5:16-24)'),
    field('series', 'Series (e.g. Advent: Hope, Peace, Joy, and Love)'),
    field('topic', 'Topic (optional)'),
    field('summary', 'Short Summary', 'textarea'),
    field('body', 'Full Sermon Text', 'textarea'),
    field('imageUrl', 'Sermon Thumbnail Image', 'image'),
    field('mediaUrl', 'Audio / Video URL (optional)', 'link'),
    field('slug', 'Slug (optional)'),
    field('isPublished', 'Published (Show on public website)', 'boolean', true),
    field('membersOnly', 'Members only', 'boolean', false),
    field('featured', 'Featured on Home Page', 'boolean', false),
  ],
  BLOG: [
    field('title', 'Blog Title'),
    field('publishedDate', 'Publish Date (YYYY-MM-DD)'),
    field('speakerOrAuthor', 'Author'),
    field('topic', 'Tag / Category (optional)'),
    field('summary', 'Short Excerpt / Summary', 'textarea'),
    field('body', 'Full Blog Content', 'textarea'),
    field('imageUrl', 'Featured Image', 'image'),
    field('slug', 'Slug (optional)'),
    field('isPublished', 'Published (Show on public website)', 'boolean', true),
    field('membersOnly', 'Members only', 'boolean', false),
    field('featured', 'Featured', 'boolean', false),
  ],
  NEWSLETTER: [
    field('title', 'Newsletter Title / Issue Name'),
    field('subtitle', 'Edition / Month (e.g. December 2026)'),
    field('publishedDate', 'Issue Date (YYYY-MM-DD)'),
    field('summary', 'Short Summary', 'textarea'),
    field('mediaUrl', 'PDF / Newsletter Link (optional)', 'link'),
    field('imageUrl', 'Cover Image', 'image'),
    field('body', 'Newsletter Content', 'textarea'),
    field('slug', 'Slug (optional)'),
    field('isPublished', 'Published (Show on public website)', 'boolean', true),
    field('membersOnly', 'Members only', 'boolean', false),
  ],
  DEFAULT: [
    field('title', 'Title'),
    field('slug', 'Slug (optional)'),
    field('publishedDate', 'Published Date (YYYY-MM-DD)'),
    field('speakerOrAuthor', 'Author'),
    field('summary', 'Summary', 'textarea'),
    field('body', 'Body', 'textarea'),
    field('imageUrl', 'Image', 'image'),
    field('mediaUrl', 'Resource URL', 'link'),
    field('isPublished', 'Published (Show on public website)', 'boolean', true),
    field('membersOnly', 'Members only', 'boolean', false),
    field('featured', 'Featured', 'boolean', false),
  ],
};

const getFieldsFor = (category) =>
  FIELDS_BY_CATEGORY[category] || FIELDS_BY_CATEGORY.DEFAULT;

const blank = (category = 'SERMON') => ({
  category,
  ...Object.fromEntries(getFieldsFor(category).map((f) => [f.key, f.default])),
});

export default function PostManager() {
  const [dept, setDept] = useState('church');
  const [activeCategory, setActiveCategory] = useState('SERMON');
  const [rows, setRows] = useState([]);
  const [value, setValue] = useState(() => blank('SERMON'));
  const [id, setId] = useState(null);
  const [msg, setMsg] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [busy, setBusy] = useState(false);

  const url = '/api/' + dept + '/posts';
  const activeFields = getFieldsFor(activeCategory);

  const load = () =>
    axios
      .get(url, { params: { page, limit: 20, category: activeCategory } })
      .then((r) => {
        setRows(r.data);
        setTotal(Number(r.headers['x-total-count'] || r.data.length));
      })
      .catch((e) => setMsg(message(e)));

  useEffect(() => {
    load();
    setId(null);
    setValue(blank(activeCategory));
  }, [dept, activeCategory, page]);

  async function save() {
    setBusy(true);
    try {
      const payload = { ...value, category: activeCategory };
      if (!payload.slug) delete payload.slug;
      if (!payload.publishedDate) delete payload.publishedDate;

      if (id) {
        await axios.put(url + '/' + id, payload);
        await showSuccess('Updated!', `"${payload.title}" has been saved.`);
      } else {
        await axios.post(url, payload);
        await showSuccess(
          payload.isPublished ? 'Published!' : 'Saved as Draft',
          payload.isPublished
            ? `"${payload.title}" is now live.`
            : `"${payload.title}" saved as a draft.`
        );
      }

      setId(null);
      setValue(blank(activeCategory));
      await load();
      setMsg('Saved.');
    } catch (e) {
      const errMsg = message(e);
      setMsg(errMsg);
      showError('Save Failed', errMsg);
    } finally {
      setBusy(false);
    }
  }

  async function remove(r) {
    const ok = await confirmAction({
      title: `Delete "${r.title}"?`,
      text: 'This action cannot be undone.',
      confirmButtonText: 'Yes, delete',
      isDanger: true,
    });
    if (!ok) return;

    try {
      await axios.delete(url + '/' + r._id);
      await showSuccess('Deleted', `"${r.title}" has been removed.`);
      load();
    } catch (e) {
      const errMsg = message(e);
      setMsg(errMsg);
      showError('Delete Failed', errMsg);
    }
  }

  function startEdit(r) {
    setId(r._id);
    setValue({
      category: activeCategory,
      ...Object.fromEntries(
        activeFields.map((f) => {
          if (f.key === 'publishedDate' && r.publishedDate) {
            return [f.key, new Date(r.publishedDate).toISOString().split('T')[0]];
          }
          return [f.key, r[f.key] ?? f.default];
        })
      ),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="cms-workspace">
      <h1>Content collections</h1>

      {/* Separate Tabs for Sermons, Blogs, Newsletters & Others */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`btn ${activeCategory === cat ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => {
              setActiveCategory(cat);
              setPage(1);
            }}
          >
            {cat}
          </button>
        ))}
      </div>

      <label>
        Department{' '}
        <select
          value={dept}
          onChange={(e) => {
            setDept(e.target.value);
            setPage(1);
          }}
        >
          <option value="church">church</option>
          <option value="preschool">preschool</option>
        </select>
      </label>

      {msg && <p role="status">{msg}</p>}

      <div className="card">
        <h3>
          {id ? `Edit ${activeCategory}` : `Create ${activeCategory}`}
        </h3>
        <Fields value={value} fields={activeFields} onChange={setValue} />
        <button disabled={busy} className="btn btn-primary" onClick={save}>
          {busy ? 'Saving...' : id ? `Update ${activeCategory}` : `Save ${activeCategory}`}
        </button>{' '}
        <button
          className="btn btn-outline"
          onClick={() => {
            setId(null);
            setValue(blank(activeCategory));
          }}
        >
          New {activeCategory}
        </button>
      </div>

      <div className="card">
        {rows.length === 0 ? (
          <p>No {activeCategory.toLowerCase()} items yet.</p>
        ) : (
          rows.map((r) => (
            <div className="cms-row-tools" key={r._id}>
              <strong>{r.title}</strong>
              <small>
                {r.category} · {r.isPublished ? 'Published' : 'Draft'}
                {r.membersOnly ? ' · Members only' : ''}
              </small>
              <button onClick={() => startEdit(r)}>Edit</button>
              <button onClick={() => remove(r)}>Delete</button>
            </div>
          ))
        )}

        <div style={{ marginTop: '12px' }}>
          <button disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </button>{' '}
          Page {page}{' '}
          <button disabled={page * 20 >= total} onClick={() => setPage((p) => p + 1)}>
            Next
          </button>
        </div>
      </div>
    </div>
  );
}