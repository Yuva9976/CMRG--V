// src/App.jsx
import 'antd/dist/reset.css';
import './index.css';
import './admin.css';
import './tailwind.css';          // Tailwind utilities (no preflight — AntD safe)
import { ConfigProvider } from 'antd';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import DashboardLayout from './components/DashboardLayout/DashboardLayout';
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Profile from './pages/Profile';
import DashboardHome from './pages/DashboardHome';

import ProposalForm from './components/ProposalForm/ProposalForm';
import MyApplications from './pages/MyApplications';
import AdminDashboard from './components/AdminDashboard/AdminDashboard';
import ExpertDashboard from './pages/ExpertDashboard';
import ScreeningDashboard from './pages/ScreeningDashboard';
import GovernmentDashboard from './pages/GovernmentDashboard';
import ApplicantMonitoring from './pages/ApplicantMonitoring';
import AdminMonitoring from './pages/AdminMonitoring';
import SuccessStories from './pages/SuccessStories';

// ─── Protected Route Component ───────────────────────────────────────────────
const ProtectedRoute = ({ children, allowedRoles }) => {
  const user = JSON.parse(localStorage.getItem('cmrg_user'));
  const token = localStorage.getItem('cmrg_token');

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

const theme = {
  token: {
    colorPrimary: '#1a56db',
    colorLink: '#1a56db',
    borderRadius: 8,
    fontFamily: "'EB Garamond', serif",
    colorBgBase: '#ffffff',
  },
};

export default function App() {
  return (
    <ConfigProvider theme={theme}>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route path="/success-stories" element={<SuccessStories />} />

          {/* Authenticated Routes with Dashboard Layout */}
          <Route element={<DashboardLayout />}>
            <Route path="/applicant" element={<ProtectedRoute allowedRoles={['Faculty_PI', 'Student_PI']}><DashboardHome /></ProtectedRoute>} /> {/* Renamed from /dashboard */}
            <Route path="/apply" element={<ProtectedRoute allowedRoles={['Faculty_PI', 'Student_PI']}><ProposalForm /></ProtectedRoute>} />
            <Route path="/my-apps" element={<ProtectedRoute allowedRoles={['Faculty_PI', 'Student_PI']}><MyApplications /></ProtectedRoute>} />

            <Route path="/admin" element={<ProtectedRoute allowedRoles={['Admin']}><AdminDashboard /></ProtectedRoute>} />
            <Route path="/monitoring/admin" element={<ProtectedRoute allowedRoles={['Admin']}><AdminMonitoring /></ProtectedRoute>} />

            <Route path="/expert" element={<ProtectedRoute allowedRoles={['Expert']}><ExpertDashboard /></ProtectedRoute>} />

            <Route path="/screening" element={<ProtectedRoute allowedRoles={['Screening_Committee']}><ScreeningDashboard /></ProtectedRoute>} />

            <Route path="/government" element={<ProtectedRoute allowedRoles={['Government_Committee']}><GovernmentDashboard /></ProtectedRoute>} />

            <Route path="/monitoring/applicant" element={<ProtectedRoute allowedRoles={['Faculty_PI', 'Student_PI']}><ApplicantMonitoring /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          </Route>


          {/* Redirect any unknown routes to Landing Page */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ConfigProvider>
  );
}
