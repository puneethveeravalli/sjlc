import { useState, useEffect } from 'react';
import axios from 'axios';
import DashboardLayout from '../layouts/DashboardLayout';
import Can from '../components/Can';

export default function ChurchStaffDashboard() {
  const [activeTab, setActiveTab] = useState('events');
  const [events, setEvents] = useState([]);
  const [eventForm, setEventForm] = useState({ title: '', description: '', eventDate: '' });

  const modules = [{ key: 'events', label: 'Church Events' }];

  const loadEvents = () => {
    axios.get('/api/church/events').then((res) => setEvents(res.data)).catch(() => {});
  };

  useEffect(() => { loadEvents(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    await axios.post('/api/church/events', eventForm);
    setEventForm({ title: '', description: '', eventDate: '' });
    loadEvents();
  };

  return (
    <DashboardLayout roleTitle="CHURCH STAFF" modules={modules} activeTab={activeTab} setActiveTab={setActiveTab}>
      <Can permission="church.events.add">
        <div className="card" style={{ marginBottom: '20px' }}>
          <h3>Add Church Event</h3>
          <form onSubmit={handleAdd} style={{ marginTop: '12px' }}>
            <div className="form-group">
              <label>Title</label>
              <input className="form-control" required value={eventForm.title} onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Date</label>
              <input className="form-control" type="date" required value={eventForm.eventDate} onChange={(e) => setEventForm({ ...eventForm, eventDate: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Description</label>
              <input className="form-control" required value={eventForm.description} onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary">Save Event</button>
          </form>
        </div>
      </Can>
      <div className="card">
        <h3>Church Events</h3>
        <table className="table">
          <thead><tr><th>Title</th><th>Date</th><th>Status</th></tr></thead>
          <tbody>
            {events.map((ev) => (
              <tr key={ev._id}><td>{ev.title}</td><td>{new Date(ev.eventDate).toLocaleDateString()}</td><td>{ev.isPublished ? 'Published' : 'Draft'}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
}