import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { FinanceManagePage } from '@/pages/FinanceManagePage';
import { HomePage } from '@/pages/HomePage';
import { LoginPage } from '@/pages/LoginPage';
import { PaymentHistoryPage } from '@/pages/PaymentHistoryPage';
import { StudentPortalPage } from '@/pages/StudentPortalPage';
import { StudentsManagePage } from '@/pages/StudentsManagePage';
import { useAuthStore } from '@/stores/useAuthStore';

function RoleHome() {
  const user = useAuthStore((s) => s.user);
  if (user?.role === 'STUDENT') {
    return <StudentPortalPage />;
  }
  return <HomePage />;
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<RoleHome />} />
        <Route
          path="/students"
          element={
            <ProtectedRoute allowedRoles={['STAFF']}>
              <StudentsManagePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/finance-manage"
          element={
            <ProtectedRoute allowedRoles={['STAFF']}>
              <FinanceManagePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/invoices"
          element={
            <ProtectedRoute allowedRoles={['STAFF']}>
              <PaymentHistoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/analytics"
          element={
            <ProtectedRoute allowedRoles={['STAFF']}>
              <AnalyticsPage />
            </ProtectedRoute>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
