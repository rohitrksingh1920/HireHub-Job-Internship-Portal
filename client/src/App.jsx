import { Navigate, Route, Routes } from 'react-router-dom';
import { PublicLayout, DashLayout } from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Jobs from './pages/Jobs';
import JobDetail from './pages/JobDetail';
import CompanyPage from './pages/CompanyPage';
import NotFound from './pages/NotFound';
import { ForgotPassword, Login, Register, ResetPassword } from './pages/Auth';
import Notifications from './pages/Notifications';
import Settings from './pages/Settings';
import CandidateDashboard from './pages/candidate/Dashboard';
import CandidateProfile from './pages/candidate/Profile';
import Applications from './pages/candidate/Applications';
import EmployerDashboard from './pages/employer/Dashboard';
import Company from './pages/employer/Company';
import EmployerJobs from './pages/employer/Jobs';
import JobForm from './pages/employer/JobForm';
import Applicants from './pages/employer/Applicants';
import { AdminCompanies, AdminOverview, AdminReports, AdminUsers } from './pages/admin/Admin';

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/jobs" element={<Jobs />} />
        <Route path="/jobs/:id" element={<JobDetail />} />
        <Route path="/companies/:id" element={<CompanyPage />} />
      </Route>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password/:token" element={<ResetPassword />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<DashLayout />}>
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/settings" element={<Settings />} />
          <Route element={<ProtectedRoute roles={['candidate']} />}>
            <Route path="/candidate" element={<CandidateDashboard />} />
            <Route path="/candidate/profile" element={<CandidateProfile />} />
            <Route path="/candidate/applications" element={<Applications />} />
          </Route>
          <Route element={<ProtectedRoute roles={['employer']} />}>
            <Route path="/employer" element={<EmployerDashboard />} />
            <Route path="/employer/company" element={<Company />} />
            <Route path="/employer/jobs" element={<EmployerJobs />} />
            <Route path="/employer/jobs/new" element={<JobForm />} />
            <Route path="/employer/jobs/:id/edit" element={<JobForm />} />
            <Route path="/employer/jobs/:id/applicants" element={<Applicants />} />
          </Route>
          <Route element={<ProtectedRoute roles={['admin']} />}>
            <Route path="/admin" element={<AdminOverview />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/companies" element={<AdminCompanies />} />
            <Route path="/admin/reports" element={<AdminReports />} />
          </Route>
        </Route>
      </Route>
      <Route path="/home" element={<Navigate to="/" replace />} />
      <Route element={<PublicLayout />}><Route path="*" element={<NotFound />} /></Route>
    </Routes>
  );
}
