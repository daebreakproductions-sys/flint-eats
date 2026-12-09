import { Toaster } from "@/components/ui/toaster"
import { ThemeProvider } from "next-themes"
import { AnimatePresence } from "framer-motion"
import { QueryClientProvider, useQuery } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import AppLayout from '@/components/layout/AppLayout';
import SplashScreen from '@/components/layout/SplashScreen';
import Map from '@/pages/Map';
import Directory from '@/pages/Directory';
import Learn from '@/pages/Learn';
import Profile from '@/pages/Profile';
import Feed from '@/pages/Feed';
import Landing from '@/pages/Landing';
import AuthGateway from '@/pages/AuthGateway';
import { lazy, Suspense } from 'react';
import { PovProvider } from '@/lib/PovContext';

const Admin = lazy(() => import('@/pages/Admin'));
const GeocodingTool = lazy(() => import('@/pages/GeocodingTool'));
const DiagnosticTest = lazy(() => import('@/pages/DiagnosticTest'));
const BoardReport = lazy(() => import('@/pages/BoardReport'));

const PageSpinner = () => (
  <div className="flex justify-center items-center py-20">
    <div className="w-8 h-8 border-4 border-green-200 border-t-green-700 rounded-full animate-spin" />
  </div>
);

const AdminRoute = () => {
  const { data: user, isLoading } = useQuery({ queryKey: ["me"], queryFn: () => base44.auth.me() });
  if (isLoading) return <PageSpinner />;
  if (user?.role !== "admin") return <Navigate to="/Feed" replace />;
  return (
    <Suspense fallback={<PageSpinner />}>
      <Admin />
    </Suspense>
  );
};

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  let content;
  if (isLoadingPublicSettings || isLoadingAuth) {
    content = <SplashScreen key="splash" />;
  } else if (authError?.type === 'user_not_registered') {
    content = <UserNotRegisteredError key="app" />;
  } else if (authError?.type === 'auth_required') {
    // Allow public access to map, directory, and learn - auth only required for posting/interaction
    content = (
      <Routes key="app">
        <Route path="/" element={<Navigate to="/Map" replace />} />
        <Route path="/Landing" element={<Landing />} />
        <Route path="/AuthGateway" element={<AuthGateway />} />
        <Route element={<AppLayout />}>
          <Route path="/Map" element={<Map />} />
          <Route path="/Directory" element={<Directory />} />
          <Route path="/Learn" element={<Learn />} />
          <Route path="/Feed" element={<Landing />} />
          <Route path="/Profile" element={<Landing />} />
          <Route path="/Admin" element={<Landing />} />
        </Route>
        <Route path="*" element={<Navigate to="/Map" replace />} />
      </Routes>
    );
  } else if (!authError) {
    content = (
      <Routes key="app">
        <Route path="/" element={<Navigate to="/Feed" replace />} />
        <Route path="/Landing" element={<Landing />} />
        <Route path="/AuthGateway" element={<AuthGateway />} />
        <Route path="/GeocodingTool" element={<Suspense fallback={<PageSpinner />}><GeocodingTool /></Suspense>} />
        <Route path="/DiagnosticTest" element={<Suspense fallback={<PageSpinner />}><DiagnosticTest /></Suspense>} />
        <Route element={<AppLayout />}>
          <Route path="/Map" element={<Map />} />
          <Route path="/Directory" element={<Directory />} />
          <Route path="/Learn" element={<Learn />} />
          <Route path="/Admin" element={<AdminRoute />} />
          <Route path="/Profile" element={<Profile />} />
          <Route path="/Feed" element={<Feed />} />
          <Route path="/BoardReport" element={<Suspense fallback={<PageSpinner />}><BoardReport /></Suspense>} />
        </Route>
        <Route path="*" element={<PageNotFound />} />
      </Routes>
    );
  }

  return (
    <AnimatePresence mode="wait">
      {content}
    </AnimatePresence>
  );
};

function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <AuthProvider>
        <QueryClientProvider client={queryClientInstance}>
          <PovProvider>
            <Router>
              <AuthenticatedApp />
            </Router>
            <Toaster />
          </PovProvider>
        </QueryClientProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;