import { useState, useEffect } from 'react';
import axios from 'axios';
import DashboardLayout from '../layouts/DashboardLayout';
import ImageUpload from '../components/ImageUpload';
import {PageTree,CmsOverview,PageEditor,SiteEditor,MediaLibrary,message} from '../cms/CmsWorkspace';
import PostManager from '../cms/PostManager';
import {Integrations,SubmissionManager} from '../cms/Operations';



export default function SuperAdminDashboard() {
  const [activeTab, setActiveTab] = useState('cms:overview');const [unsaved,setUnsaved]=useState(false);const selectTab=tab=>{if(tab!==activeTab&&unsaved&&!confirm('Discard unsaved CMS edits?'))return;setUnsaved(false);setActiveTab(tab);};
  const [schema,setSchema]=useState(null);const [cmsPages,setCmsPages]=useState([]);const [cmsError,setCmsError]=useState('');const [events, setEvents] = useState([]);

  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [logs, setLogs] = useState([]);

  // === EVENT FORM STATE ===
  const [editingEventId, setEditingEventId] = useState(null);
  const [eventForm, setEventForm] = useState({
    title: '',
    subtitle: '',
    eventDate: '',
    startTime: '4:00PM',
    endTime: '5:00PM',
    location: "St. John's Lutheran Church",
    mapUrl: 'https://maps.google.com/?q=5952+Franconia+Road+Alexandria+VA+22310',
    imageUrl: '/images/advent_christmas-2026.png',
    description: '',
    departmentCode: 'church',
    isPublished: true,
  });

  // === USER FORM STATE ===
  const [userForm, setUserForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    role: 'MEMBER',
    department: '',
    permissions: 'pages.view, pages.edit',
    isActive: true,
  });

  const adminModules = [
    { key: 'events', label: 'Manage Events' },
    { key: 'cms:integrations',label:'External Integrations' },
    { key: 'cms:submissions',label:'Private Submission Inbox' },
    { key: 'users', label: 'User & Permission Manager' },
    { key: 'departments', label: 'Departments' },
    { key: 'logs', label: 'Audit Logs' },
  ];

const refreshCms=async()=>{try{const [s,p]=await Promise.all([axios.get('/api/cms/schema'),axios.get('/api/cms/pages')]);setSchema(s.data);setCmsPages(p.data);setCmsError('')}catch(e){setCmsError(message(e))}};
const loadAll = async () => {
    try {
      const [eRes, uRes, dRes, lRes] = await Promise.all([
        axios.get('/api/church/events').catch(() => ({ data: [] })),
        axios.get('/api/admin/users').catch(() => ({ data: [] })),
        axios.get('/api/admin/departments').catch(() => ({ data: [] })),
        axios.get('/api/admin/audit-logs').catch(() => ({ data: [] })),
      ]);
      setEvents(eRes.data);

      setUsers(uRes.data);
      setDepartments(dRes.data);
      setLogs(lRes.data);
    } catch (err) {
      console.error('Error loading dashboard data:', err);
    }
  };

  useEffect(() => {
    loadAll();refreshCms();
  }, []);

  // === EVENT CRUD ===
  const resetEventForm = () => {
    setEditingEventId(null);
    setEventForm({
      title: '',
      subtitle: '',
      eventDate: '',
      startTime: '4:00PM',
      endTime: '5:00PM',
      location: "St. John's Lutheran Church",
      mapUrl: 'https://maps.google.com/?q=5952+Franconia+Road+Alexandria+VA+22310',
      imageUrl: '/images/advent_christmas-2026.png',
      description: '',
      departmentCode: 'church',
      isPublished: true,
    });
  };

  const handleSaveEvent = async (e) => {
    e.preventDefault();
    try {
    if (editingEventId) {
      await axios.put(`/api/church/events/${editingEventId}`, eventForm);
    } else {
      await axios.post('/api/church/events', eventForm);
    }
    resetEventForm();
    loadAll();
    } catch(e) {setCmsError(message(e));}
  };

  const startEditEvent = (ev) => {
    setEditingEventId(ev._id);
    setEventForm({
      title: ev.title || '',
      subtitle: ev.subtitle || '',
      eventDate: ev.eventDate ? new Date(ev.eventDate).toISOString().split('T')[0] : '',
      startTime: ev.startTime || '4:00PM',
      endTime: ev.endTime || '5:00PM',
      location: ev.location || "St. John's Lutheran Church",
      mapUrl: ev.mapUrl || 'https://maps.google.com/?q=5952+Franconia+Road+Alexandria+VA+22310',
      imageUrl: ev.imageUrl || '/images/advent_christmas-2026.png',
      description: ev.description || '',
      departmentCode: ev.departmentCode || 'church',
      isPublished: ev.isPublished !== undefined ? ev.isPublished : true,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const togglePublishEvent = async (ev) => {
    await axios.put(`/api/church/events/${ev._id}`, { isPublished: !ev.isPublished });
    loadAll();
  };

  const handleDeleteEvent = async (id) => {
    if (!confirm('Delete this event permanently?')) return;
    await axios.delete(`/api/church/events/${id}`);
    loadAll();
  };

  // === USER CRUD ===
  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
    const permArray = userForm.permissions
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    await axios.post('/api/admin/users', {
      ...userForm,
      permissions: userForm.role === 'SUPER_ADMIN' ? ['*'] : permArray,
      assignedModules: userForm.role === 'SUPER_ADMIN' ? ['*'] : ['pages', 'dashboard', 'profile'],
    });
    setUserForm({
      fullName: '',
      email: '',
      phone: '',
      password: '',
      role: 'MEMBER',
      department: '',
      permissions: 'pages.view, pages.edit',
      isActive: true,
    });
    loadAll();
    } catch(e) {setCmsError(message(e));}
  };

  const toggleUserStatus = async (u) => {
    await axios.put(`/api/admin/users/${u._id}`, { isActive: !u.isActive });
    loadAll();
  };

  return (
    <DashboardLayout roleTitle="SUPER ADMIN" modules={adminModules} activeTab={activeTab} setActiveTab={selectTab} navContent={<PageTree schema={schema} pages={cmsPages} active={activeTab} onSelect={selectTab}/>}>
      {cmsError&&<p role="alert">{cmsError}</p>}
      {activeTab==='cms:overview'&&<CmsOverview schema={schema} pages={cmsPages} refresh={refreshCms} onSelect={selectTab}/>}
      {activeTab.startsWith('cms:page:')&&<PageEditor key={activeTab} id={activeTab.split(':')[2]} schema={schema} refresh={refreshCms} onSelect={selectTab} onDirty={setUnsaved}/>}
      {activeTab==='cms:site'&&<SiteEditor schema={schema} onDirty={setUnsaved}/>}
      {activeTab==='cms:media'&&<MediaLibrary/>}
      {activeTab==='cms:posts'&&<PostManager/>}
      {activeTab==='cms:integrations'&&<Integrations/>}
      {activeTab==='cms:submissions'&&<SubmissionManager/>}
      {/* TAB 1: CHURCH EVENTS MANAGER */}
      {activeTab === 'events' && (
        <div>
          <div className="card" style={{ marginBottom: '24px' }}>
            <h3>{editingEventId ? 'Edit Church Event' : 'Add New Church Event'}</h3>
            <form onSubmit={handleSaveEvent} style={{ marginTop: '16px' }}>
              <div className="grid-2">
                <div className="form-group">
                  <label>Event Title *</label>
                  <input
                    className="form-control"
                    required
                    placeholder="e.g. Clear Harmonies Carolers"
                    value={eventForm.title}
                    onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Subtitle / Short Tagline</label>
                  <input
                    className="form-control"
                    placeholder="e.g. Celebrate the Joy of Christmas Through Music!"
                    value={eventForm.subtitle}
                    onChange={(e) => setEventForm({ ...eventForm, subtitle: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Event Date *</label>
                  <input
                    type="date"
                    className="form-control"
                    required
                    value={eventForm.eventDate}
                    onChange={(e) => setEventForm({ ...eventForm, eventDate: e.target.value })}
                  />
                </div>
                <div className="grid-2" style={{ gap: '12px' }}>
                  <div className="form-group">
                    <label>Start Time</label>
                    <input
                      className="form-control"
                      placeholder="4:00PM"
                      value={eventForm.startTime}
                      onChange={(e) => setEventForm({ ...eventForm, startTime: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label>End Time</label>
                    <input
                      className="form-control"
                      placeholder="5:00PM"
                      value={eventForm.endTime}
                      onChange={(e) => setEventForm({ ...eventForm, endTime: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label>Location</label>
                  <input
                    className="form-control"
                    value={eventForm.location}
                    onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Google Map URL</label>
                  <input
                    className="form-control"
                    value={eventForm.mapUrl}
                    onChange={(e) => setEventForm({ ...eventForm, mapUrl: e.target.value })}
                  />
                </div>
              </div>

              <ImageUpload
  label="Event Image (Choose from Device)"
  value={eventForm.imageUrl}
  onChange={(url) => setEventForm({ ...eventForm, imageUrl: url })}
/>

              <div className="form-group">
                <label>Full Description *</label>
                <textarea
                  className="form-control"
                  rows="5"
                  required
                  placeholder="Write the full event description shown on the Event Detail page..."
                  value={eventForm.description}
                  onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={eventForm.isPublished}
                    onChange={(e) => setEventForm({ ...eventForm, isPublished: e.target.checked })}
                  />
                  Publish immediately on Church Events page &amp; Calendar
                </label>
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="submit" className="btn btn-primary">
                  {editingEventId ? 'Update Event' : 'Add Event'}
                </button>
                {editingEventId && (
                  <button type="button" className="btn btn-outline" onClick={resetEventForm}>
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="card">
            <h3>All Church Events ({events.length})</h3>
            <table className="table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {events.map((ev) => (
                  <tr key={ev._id}>
                    <td><strong>{ev.title}</strong></td>
                    <td>{new Date(ev.eventDate).toLocaleDateString()}</td>
                    <td>{ev.startTime || '—'} - {ev.endTime || '—'}</td>
                    <td>{ev.location}</td>
                    <td>{ev.isPublished ? 'Published' : 'Draft'}</td>
                    <td style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button className="btn btn-gold" onClick={() => startEditEvent(ev)}>Edit</button>
                      <button className="btn btn-outline" onClick={() => togglePublishEvent(ev)}>
                        {ev.isPublished ? 'Unpublish' : 'Publish'}
                      </button>
                      <button className="btn btn-danger" onClick={() => handleDeleteEvent(ev._id)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: USER & PERMISSION MANAGER */}
      {activeTab === 'users' && (
        <div>
          <div className="card" style={{ marginBottom: '24px' }}>
            <h3>Create New User / Member</h3>
            <form onSubmit={handleCreateUser} style={{ marginTop: '12px' }}>
              <div className="grid-2">
                <div className="form-group">
                  <label>Full Name</label>
                  <input className="form-control" required value={userForm.fullName} onChange={(e) => setUserForm({ ...userForm, fullName: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input className="form-control" type="email" required value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Password</label>
                  <input className="form-control" type="password" required value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Role</label>
                  <select className="form-control" value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}>
                    <option value="MEMBER">MEMBER</option>
                    <option value="CHURCH_STAFF">CHURCH_STAFF</option>
                    <option value="PRESCHOOL_STAFF">PRESCHOOL_STAFF</option>
                    <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Department</label><select className="form-control" value={userForm.department} onChange={e=>setUserForm({...userForm,department:e.target.value})}><option value="">None</option>{departments.map(d=><option key={d._id} value={d._id}>{d.name}</option>)}</select>
                <label>Permissions (comma-separated, e.g. pages.view, pages.edit, pages.delete)</label>
                <input className="form-control" value={userForm.permissions} onChange={(e) => setUserForm({ ...userForm, permissions: e.target.value })} />
              </div>
              <button type="submit" className="btn btn-primary">Create User</button>
            </form>
          </div>

          <div className="card">
            <h3>All Users ({users.length})</h3>
            <table className="table">
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td>{u.fullName}</td>
                    <td>{u.email}</td>
                    <td><strong>{u.role}</strong></td>
                    <td>{u.isActive ? 'Active' : 'Disabled'}</td>
                    <td>
                      <button className="btn btn-outline" onClick={() => toggleUserStatus(u)}>
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: DEPARTMENTS */}
      {activeTab === 'departments' && (
        <div className="card">
          <h3>Departments</h3>
          <table className="table">
            <thead><tr><th>Name</th><th>Code</th><th>Description</th></tr></thead>
            <tbody>
              {departments.map((d) => <tr key={d._id}><td>{d.name}</td><td>{d.code}</td><td>{d.description}</td></tr>)}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 5: AUDIT LOGS */}
      {activeTab === 'logs' && (
        <div className="card">
          <h3>Audit Logs</h3>
          <table className="table">
            <thead><tr><th>Time</th><th>User</th><th>Action</th><th>Target</th></tr></thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l._id}>
                  <td>{new Date(l.createdAt).toLocaleString()}</td>
                  <td>{l.performedBy?.fullName}</td>
                  <td>{l.action}</td>
                  <td>{l.targetResource}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardLayout>
  );
}