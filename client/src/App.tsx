import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AdminDashboard } from './pages/AdminDashboard';
import { HomePage } from './pages/HomePage';
import { AdminProducts } from './pages/AdminProducts';
import { AdminMemberDetail, AdminMembers } from './pages/AdminMembers';
import { AdminMemberLevels } from './pages/AdminMemberLevels';
import { AdminTasks } from './pages/AdminTasks';
import { LoginPage } from './pages/LoginPage';
import { TaskDetailPage, TasksPage } from './pages/memberTasks';
import { ProfilePage, RechargePage, WalletPage, WithdrawPage } from './pages/MemberFinance';
import { AdminRecharges, AdminWithdraws } from './pages/AdminFinance';
import { CustomerServicePage } from './pages/CustomerService';
import { AdminMessages } from './pages/AdminMessages';
import { AdminSettings } from './pages/AdminSettings';
import { AdminBanners, AdminPopups, AdminTextPages } from './pages/AdminContent';
import { TextPage } from './pages/TextPage';

function AppRoutes() {
  const location = useLocation();
  if (location.pathname === '/') return <Navigate to="/home" replace />;
  return (
    <Routes>
      <Route path="/login" element={<LoginPage role="member" />} />
      <Route path="/admin/login" element={<LoginPage role="admin" />} />
      <Route path="/home" element={<ProtectedRoute role="member"><HomePage /></ProtectedRoute>} />
      <Route path="/pages/:slug" element={<TextPage />} />
      <Route path="/tasks" element={<ProtectedRoute role="member"><TasksPage /></ProtectedRoute>} />
      <Route path="/tasks/:id" element={<ProtectedRoute role="member"><TaskDetailPage /></ProtectedRoute>} />
      <Route path="/recharge" element={<ProtectedRoute role="member"><RechargePage /></ProtectedRoute>} />
      <Route path="/withdraw" element={<ProtectedRoute role="member"><WithdrawPage /></ProtectedRoute>} />
      <Route path="/wallet" element={<ProtectedRoute role="member"><WalletPage /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute role="member"><ProfilePage /></ProtectedRoute>} />
      <Route path="/customer-service" element={<ProtectedRoute role="member"><CustomerServicePage /></ProtectedRoute>} />
      <Route path="/admin/dashboard" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
      <Route path="/admin/products" element={<ProtectedRoute role="admin"><AdminProducts /></ProtectedRoute>} />
      <Route path="/admin/members" element={<ProtectedRoute role="admin"><AdminMembers /></ProtectedRoute>} />
      <Route path="/admin/member-levels" element={<ProtectedRoute role="admin"><AdminMemberLevels /></ProtectedRoute>} />
      <Route path="/admin/members/:id" element={<ProtectedRoute role="admin"><AdminMemberDetail /></ProtectedRoute>} />
      <Route path="/admin/tasks" element={<ProtectedRoute role="admin"><AdminTasks /></ProtectedRoute>} />
      <Route path="/admin/recharges" element={<ProtectedRoute role="admin"><AdminRecharges /></ProtectedRoute>} />
      <Route path="/admin/withdraws" element={<ProtectedRoute role="admin"><AdminWithdraws /></ProtectedRoute>} />
      <Route path="/admin/messages" element={<ProtectedRoute role="admin"><AdminMessages /></ProtectedRoute>} />
      <Route path="/admin/settings" element={<ProtectedRoute role="admin"><AdminSettings /></ProtectedRoute>} />
      <Route path="/admin/banners" element={<ProtectedRoute role="admin"><AdminBanners /></ProtectedRoute>} />
      <Route path="/admin/popups" element={<ProtectedRoute role="admin"><AdminPopups /></ProtectedRoute>} />
      <Route path="/admin/text-pages" element={<ProtectedRoute role="admin"><AdminTextPages /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
  );
}

export function App() {
  return <BrowserRouter><AppRoutes /></BrowserRouter>;
}
