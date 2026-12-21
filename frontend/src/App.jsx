import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Home from './pages/Home';
import DynamicPage from './pages/DynamicPage';
import Login from './pages/Login';
import ContactPage from './pages/ContactPage';
import SuperAdminDashboard from './pages/SuperAdminDashboard';
import ChurchStaffDashboard from './pages/ChurchStaffDashboard';
import PreschoolStaffDashboard from './pages/PreschoolStaffDashboard';
import MemberDashboard from './pages/MemberDashboard';
import ChurchEventsPage from './pages/ChurchEventsPage';
import EventDetailPage from './pages/EventDetailPage';
import TeamMemberDetail from './pages/TeamMemberDetail';
import { PostDetail, SearchPage } from './pages/ContentDetail';

const RoleGuard = ({ allowedRoles, children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div style={{ padding: '40px' }}>Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'SUPER_ADMIN' && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  return children;
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/page/church-events" element={<Navigate to="/events" replace />} />
          <Route path="/page/:slug" element={<DynamicPage />} />
          <Route path="/team/:slug" element={<TeamMemberDetail />} />
          <Route path="/posts/:id" element={<PostDetail />} />
          <Route path="/events" element={<ChurchEventsPage />} />
          <Route path="/events/:id" element={<EventDetailPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/login" element={<Login />} />

          <Route
            path="/admin"
            element={<RoleGuard allowedRoles={['SUPER_ADMIN']}><SuperAdminDashboard /></RoleGuard>}
          />
          <Route
            path="/church-staff"
            element={<RoleGuard allowedRoles={['CHURCH_STAFF']}><ChurchStaffDashboard /></RoleGuard>}
          />
          <Route
            path="/preschool-staff"
            element={<RoleGuard allowedRoles={['PRESCHOOL_STAFF']}><PreschoolStaffDashboard /></RoleGuard>}
          />
          <Route
            path="/member"
            element={<RoleGuard allowedRoles={['MEMBER']}><MemberDashboard /></RoleGuard>}
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}