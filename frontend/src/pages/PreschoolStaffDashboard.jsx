import { useState, useEffect } from 'react';
import axios from 'axios';
import DashboardLayout from '../layouts/DashboardLayout';
import Can from '../components/Can';

export default function PreschoolStaffDashboard() {
  const [activeTab, setActiveTab] = useState('admissions');
  const [admissions, setAdmissions] = useState([]);

  const modules = [{ key: 'admissions', label: 'Preschool Admissions' }];

  useEffect(() => {
    axios.get('/api/preschool/admissions').then((res) => setAdmissions(res.data)).catch(() => {});
  }, []);

  return (
    <DashboardLayout roleTitle="PRESCHOOL STAFF" modules={modules} activeTab={activeTab} setActiveTab={setActiveTab}>
      <Can permission="preschool.admissions.view">
        <div className="card">
          <h3>Protected Child & Parent Admissions</h3>
          <table className="table">
            <thead><tr><th>Child Name</th><th>Program</th><th>Parent</th><th>Contact</th><th>Status</th></tr></thead>
            <tbody>
              {admissions.map((ad) => (
                <tr key={ad._id}><td>{ad.childName}</td><td>{ad.program}</td><td>{ad.parentName}</td><td>{ad.parentEmail}</td><td>{ad.status}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Can>
    </DashboardLayout>
  );
}