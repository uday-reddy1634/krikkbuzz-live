import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom';

import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';

import LiveMatchPage from './pages/LiveMatchPage';
import PredictionsPage from './pages/PredictionsPage';
import LeaderboardPage from './pages/LeaderboardPage';
import AiAssistantPage from './pages/AiAssistantPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

import { ROLES } from './utils/constants';

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>

            <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 transition-colors dark:bg-navy-950 dark:text-slate-100">

              {/* Navigation */}
              <Navbar />

              {/* Main page content */}
              <main className="min-w-0 flex-1">

                <Routes>

                  <Route
                    path="/"
                    element={<LiveMatchPage />}
                  />

                  <Route
                    path="/predictions"
                    element={<PredictionsPage />}
                  />

                  <Route
                    path="/leaderboard"
                    element={<LeaderboardPage />}
                  />

                  <Route
                    path="/ai-assistant"
                    element={<AiAssistantPage />}
                  />

                  <Route
                    path="/login"
                    element={<LoginPage />}
                  />

                  <Route
                    path="/signup"
                    element={<SignupPage />}
                  />

                  {/* Protected admin route */}
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute
                        allowedRoles={[ROLES.ADMIN]}
                      >
                        <AdminDashboardPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Invalid route redirect */}
                  <Route
                    path="*"
                    element={<Navigate to="/" replace />}
                  />

                </Routes>

              </main>

              {/* Global footer */}
              <Footer />

            </div>

          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}