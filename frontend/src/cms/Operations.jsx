import { useEffect, useState } from 'react';
import axios from 'axios';
import { message } from './CmsWorkspace';
import { showSuccess, showError } from '../utils/alerts';

export function Integrations() {
  const [keys, setKeys] = useState([]);
  const [items, setItems] = useState({});
  const [msg, setMsg] = useState('');

  useEffect(() => {
    Promise.all([
      axios.get('/api/admin/integration-keys'),
      axios.get('/api/admin/integrations'),
    ])
      .then(([a, b]) => {
        setKeys(a.data);
        setItems(Object.fromEntries(b.data.map((x) => [x.key, x])));
      })
      .catch((e) => setMsg(message(e)));
  }, []);

  const get = (k) =>
    items[k] || {
      label: k.replaceAll('_', ' '),
      url: '',
      departmentCode: 'general',
      enabled: false,
    };

  const change = (k, obj) =>
    setItems((old) => ({ ...old, [k]: { ...get(k), ...obj } }));

  return (
    <div className="cms-workspace">
      <h1>External integrations</h1>
      <p>
        Configure verified public provider links, not credentials. Use the
        corresponding URL in a page link or navigation destination.
      </p>
      {msg && <p role="status">{msg}</p>}
      {keys.map((k) => {
        const v = get(k);
        return (
          <div key={k} className="card">
            <h3>{k.replaceAll('_', ' ')}</h3>
            <label>
              Label
              <input
                className="form-control"
                value={v.label}
                onChange={(e) => change(k, { label: e.target.value })}
              />
            </label>
            <label>
              HTTPS URL
              <input
                className="form-control"
                value={v.url}
                onChange={(e) => change(k, { url: e.target.value })}
              />
            </label>
            <label>
              Department
              <select
                className="form-control"
                value={v.departmentCode}
                onChange={(e) => change(k, { departmentCode: e.target.value })}
              >
                <option>general</option>
                <option>church</option>
                <option>preschool</option>
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={v.enabled}
                onChange={(e) => change(k, { enabled: e.target.checked })}
              />{' '}
              Enabled
            </label>
            <button
              className="btn btn-primary"
              onClick={async () => {
                try {
                  const r = await axios.put('/api/admin/integrations/' + k, v);
                  change(k, r.data);
                  setMsg('Integration saved.');
                } catch (e) {
                  setMsg(message(e));
                }
              }}
            >
              Save
            </button>
          </div>
        );
      })}
    </div>
  );
}

function StatusBadge({ status }) {
  const s = String(status || 'NEW').toUpperCase();
  const cls =
    s === 'NEW' || s === 'INQUIRY'
      ? 'sub-badge sub-badge--new'
      : s === 'REVIEWED' || s === 'PRAYED_FOR' || s === 'REGISTERED'
        ? 'sub-badge sub-badge--reviewed'
        : s === 'WAITLIST'
          ? 'sub-badge sub-badge--waitlist'
          : 'sub-badge sub-badge--archived';

  return <span className={cls}>{s.replaceAll('_', ' ')}</span>;
}

export function SubmissionManager() {
  const [type, setType] = useState('church/forms');
  const [rows, setRows] = useState([]);
  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState('');
  const [notes, setNotes] = useState('');
  const [msg, setMsg] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const states = type.endsWith('prayers')
    ? ['NEW', 'PRAYED_FOR', 'ARCHIVED']
    : type.endsWith('admissions')
      ? ['INQUIRY', 'WAITLIST', 'REGISTERED', 'ARCHIVED']
      : ['NEW', 'REVIEWED', 'ARCHIVED'];

  const path = '/api/' + type;

  const load = () =>
    axios
      .get(path, { params: { page, limit: 20 } })
      .then((r) => {
        setRows(r.data);
        setTotal(Number(r.headers['x-total-count'] || r.data.length));
      })
      .catch((e) => setMsg(message(e)));

  useEffect(() => {
    load();
    setSelected(null);
  }, [type, page]);

  const formatDate = (d) =>
    d
      ? new Date(d).toLocaleString(undefined, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : '—';

  const getName = (r) =>
    r.applicantName || r.requesterName || r.parentName || '—';

  const getTopic = (r) =>
    r.details?.topic || r.program || r.formType || '—';

  return (
    <div className="cms-workspace sub-manager">
      <div className="sub-header">
        <div>
          <h1>Contact &amp; Form Messages</h1>
          <p className="sub-subtitle">
            {total} {total === 1 ? 'submission' : 'submissions'} found
          </p>
        </div>

        <label className="sub-filter">
          <span>Collection</span>
          <select
            className="form-control"
            value={type}
            onChange={(e) => {
              setType(e.target.value);
              setPage(1);
            }}
          >
            <option value="church/forms">Church forms</option>
            <option value="preschool/forms">School forms</option>
            <option value="church/prayers">Prayer requests</option>
            <option value="preschool/admissions">School inquiries</option>
          </select>
        </label>
      </div>

      {msg && (
        <p className="sub-notice" role="status">
          {msg}
        </p>
      )}

      {/* Main Submissions Table */}
      <div className="card sub-table-card">
        <div className="sub-table-wrap">
          <table className="sub-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Topic / Type</th>
                <th>Date</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="sub-empty">
                    No submissions in this collection yet.
                  </td>
                </tr>
              ) : (
                rows.map((r) => {
                  const isActive = selected?._id === r._id;
                  return (
                    <tr
                      key={r._id}
                      className={isActive ? 'sub-row-active' : ''}
                    >
                      <td className="sub-cell-name">{getName(r)}</td>
                      <td>
                        {r.email ? (
                          <a href={`mailto:${r.email}`} className="sub-link">
                            {r.email}
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        {r.phone ? (
                          <a href={`tel:${r.phone}`} className="sub-link">
                            {r.phone}
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>{getTopic(r)}</td>
                      <td className="sub-cell-date">
                        {formatDate(r.createdAt)}
                      </td>
                      <td>
                        <StatusBadge status={r.status} />
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className={
                            isActive
                              ? 'btn btn-primary sub-btn-sm'
                              : 'btn btn-outline sub-btn-sm'
                          }
                          onClick={() => {
                            setSelected(r);
                            setStatus(r.status);
                            setNotes(r.notes || '');
                            setMsg('');
                          }}
                        >
                          {isActive ? 'Viewing' : 'Review'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="sub-pagination">
          <button
            type="button"
            className="btn btn-outline sub-btn-sm"
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
          >
            ← Previous
          </button>
          <span className="sub-page-info">
            Page <strong>{page}</strong>
          </span>
          <button
            type="button"
            className="btn btn-outline sub-btn-sm"
            disabled={page * 20 >= total}
            onClick={() => setPage((p) => p + 1)}
          >
            Next →
          </button>
        </div>
      </div>

      {/* Selected Submission Details Table */}
      {selected && (
        <div className="card sub-detail-card">
          <div className="sub-detail-header">
            <div>
              <h3>Submission details</h3>
              <p className="sub-subtitle">
                From <strong>{getName(selected)}</strong> ·{' '}
                {formatDate(selected.createdAt)}
              </p>
            </div>
            <StatusBadge status={selected.status} />
          </div>

          <div className="sub-table-wrap">
            <table className="sub-detail-table">
              <tbody>
                <tr>
                  <th>Name</th>
                  <td>{getName(selected)}</td>
                </tr>
                {selected.email && (
                  <tr>
                    <th>Email</th>
                    <td>
                      <a href={`mailto:${selected.email}`} className="sub-link">
                        {selected.email}
                      </a>
                    </td>
                  </tr>
                )}
                {selected.phone && (
                  <tr>
                    <th>Phone</th>
                    <td>
                      <a href={`tel:${selected.phone}`} className="sub-link">
                        {selected.phone}
                      </a>
                    </td>
                  </tr>
                )}
                {selected.formType && (
                  <tr>
                    <th>Form Type</th>
                    <td>{selected.formType}</td>
                  </tr>
                )}
                {selected.departmentCode && (
                  <tr>
                    <th>Department</th>
                    <td style={{ textTransform: 'capitalize' }}>
                      {selected.departmentCode}
                    </td>
                  </tr>
                )}
                {selected.program && (
                  <tr>
                    <th>Program</th>
                    <td>{selected.program}</td>
                  </tr>
                )}

                {selected.details &&
                  typeof selected.details === 'object' &&
                  Object.entries(selected.details).map(([k, v]) => (
                    <tr key={k}>
                      <th style={{ textTransform: 'capitalize' }}>
                        {k.replaceAll('_', ' ')}
                      </th>
                      <td className="sub-message-cell">
                        {typeof v === 'object' && v !== null
                          ? JSON.stringify(v)
                          : String(v)}
                      </td>
                    </tr>
                  ))}

                <tr>
                  <th>Submitted</th>
                  <td>{formatDate(selected.createdAt)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="sub-actions-panel">
            <div className="sub-actions-grid">
              <label className="form-group">
                <span>Status</span>
                <select
                  className="form-control"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  {states.map((s) => (
                    <option key={s} value={s}>
                      {s.replaceAll('_', ' ')}
                    </option>
                  ))}
                </select>
              </label>

              {!type.endsWith('prayers') && (
                <label className="form-group">
                  <span>Internal Notes</span>
                  <textarea
                    className="form-control"
                    rows={3}
                    placeholder="Add follow-up notes for your team…"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </label>
              )}
            </div>

            <div className="sub-actions-footer">
              <button
                type="button"
                className="btn btn-primary"
                onClick={async () => {
                  try {
                    const r = await axios.put(path + '/' + selected._id, {
                      status,
                      notes,
                    });
                    setSelected(r.data);
                    await load();
                    await showSuccess(
                      'Status Updated!',
                      `Saved as "${status.replaceAll('_', ' ')}"${notes ? ' with notes.' : '.'}`
                    );
                  } catch (e) {
                    const errMsg = message(e);
                    setMsg(errMsg);
                    showError('Update Failed', errMsg);
                  }
                }}
              >
                Save status
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setSelected(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}