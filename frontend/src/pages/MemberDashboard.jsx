import { useState, useEffect } from 'react';
import axios from 'axios';
import DashboardLayout from '../layouts/DashboardLayout';

export default function MemberDashboard() {
  const [activeTab, setActiveTab] = useState('profile');
  const [profile, setProfile] = useState({ fullName: '', email: '', phone: '' });

  const modules = [{ key: 'profile', label: 'My Profile' }];

  useEffect(() => {
    axios.get('/api/member/profile').then((res) => setProfile(res.data)).catch(() => {});
  }, []);

  const handleUpdate = async (e) => {
    e.preventDefault();
    const { data } = await axios.put('/api/member/profile', { fullName: profile.fullName, phone: profile.phone });
    setProfile(data);
    alert('Profile updated!');
  };

  return (
    <DashboardLayout roleTitle="MEMBER PORTAL" modules={modules} activeTab={activeTab} setActiveTab={setActiveTab}>
      <div className="card" style={{ maxWidth: '500px' }}>
        <h3>My Profile</h3>
        <form onSubmit={handleUpdate} style={{ marginTop: '12px' }}>
          <div className="form-group">
            <label>Full Name</label>
            <input className="form-control" value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input className="form-control" value={profile.email} disabled />
          </div>
          <div className="form-group">
            <label>Phone</label>
            <input className="form-control" value={profile.phone || ''} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
          </div>
          <button type="submit" className="btn btn-primary">Save Changes</button>
        </form>
      </div>
    </DashboardLayout>
  );
}