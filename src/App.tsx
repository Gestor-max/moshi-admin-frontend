import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthContext';
import { LanguageProvider } from './LanguageContext';
import LandingPage from './LandingPage';
import Login from './Login';
import Register from './Register';
import Dashboard from './Dashboard';
import Profiles from './Profiles';
import ProfilesBoard from './ProfilesBoard';
import ProfilesPanel from './ProfilesPanel';
import ObservationProfiles from './ObservationProfiles';
import ArchivedProfiles from './ArchivedProfiles';
import ZombieProfiles from './ZombieProfiles';
import Tags from './Tags';
import Lotes from './Lotes';
import BulkOperations from './BulkOperations';
import GmapsReviews from './GmapsReviews';
import GmapsReviewsReport from './GmapsReviewsReport';
import NewProfile from './NewProfile';
import EditProfile from './EditProfile';
import ProfileActivities from './ProfileActivities';
import Proxies from './Proxies';
import NewProxy from './NewProxy';
import Locations from './Locations';
import LocationActivities from './LocationActivities';
import Schedules from './Schedules';
import Websites from './Websites';
import LinkedProfiles from './LinkedProfiles';
import Automations from './Automations';
import Profile from './Profile';
import Users from './Users';
import Customers from './Customers';
import CustomerListings from './CustomerListings';
import Orders from './Orders';
import OrderDetail from './OrderDetail';
import OrderListingDetail from './OrderListingDetail';
import OrdersCalendar from './OrdersCalendar';
import Layout from './Layout';
import './index.css';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, loading } = useAuth();

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', color: 'var(--text-muted)' }}>Cargando...</div>;
  if (!token) return <Navigate to="/login" />;

  return <Layout>{children}</Layout>;
};

const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, loading, isAdmin } = useAuth();

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', color: 'var(--text-muted)' }}>Cargando...</div>;
  if (!token) return <Navigate to="/login" />;
  if (!isAdmin) return <Navigate to="/dashboard" />;

  return <Layout>{children}</Layout>;
};

function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <Router>
          <Routes>
            {/* Ruta Pública Principal: Landing Page SaaS */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Rutas Privadas del Panel */}
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/profiles" element={<ProtectedRoute><Profiles /></ProtectedRoute>} />
            <Route path="/profiles/board" element={<ProtectedRoute><ProfilesBoard /></ProtectedRoute>} />
            <Route path="/profiles/panel" element={<ProtectedRoute><ProfilesPanel /></ProtectedRoute>} />
            <Route path="/profiles/observation" element={<ProtectedRoute><ObservationProfiles /></ProtectedRoute>} />
            <Route path="/profiles/archived" element={<ProtectedRoute><ArchivedProfiles /></ProtectedRoute>} />
            <Route path="/profiles/zombie" element={<ProtectedRoute><ZombieProfiles /></ProtectedRoute>} />
            <Route path="/tags" element={<ProtectedRoute><Tags /></ProtectedRoute>} />
            <Route path="/lotes" element={<ProtectedRoute><Lotes /></ProtectedRoute>} />
            <Route path="/bulk-operations" element={<ProtectedRoute><BulkOperations /></ProtectedRoute>} />
            <Route path="/gmaps-reviews" element={<ProtectedRoute><GmapsReviews /></ProtectedRoute>} />
            <Route path="/gmaps-reviews-report" element={<ProtectedRoute><GmapsReviewsReport /></ProtectedRoute>} />
            <Route path="/profiles/new" element={<ProtectedRoute><NewProfile /></ProtectedRoute>} />
            <Route path="/profiles/:profileId/edit" element={<ProtectedRoute><EditProfile /></ProtectedRoute>} />
            <Route path="/profiles/:profileId/activities" element={<ProtectedRoute><ProfileActivities /></ProtectedRoute>} />
            <Route path="/proxies" element={<ProtectedRoute><Proxies /></ProtectedRoute>} />
            <Route path="/proxies/new" element={<ProtectedRoute><NewProxy /></ProtectedRoute>} />
            <Route path="/customers" element={<ProtectedRoute><Customers /></ProtectedRoute>} />
            <Route path="/customers/:customerId" element={<ProtectedRoute><CustomerListings /></ProtectedRoute>} />
            <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
            <Route path="/orders-calendar" element={<ProtectedRoute><OrdersCalendar /></ProtectedRoute>} />
            <Route path="/orders/:orderId" element={<ProtectedRoute><OrderDetail /></ProtectedRoute>} />
            <Route path="/orders/:orderId/listings/:listingId" element={<ProtectedRoute><OrderListingDetail /></ProtectedRoute>} />
            <Route path="/locations" element={<ProtectedRoute><Locations /></ProtectedRoute>} />
            <Route path="/locations/:locationId/activities" element={<ProtectedRoute><LocationActivities /></ProtectedRoute>} />
            <Route path="/schedules" element={<ProtectedRoute><Schedules /></ProtectedRoute>} />
            <Route path="/linked-profiles" element={<ProtectedRoute><LinkedProfiles /></ProtectedRoute>} />
            <Route path="/automations" element={<ProtectedRoute><Automations /></ProtectedRoute>} />
            <Route path="/websites" element={<AdminRoute><Websites /></AdminRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/users" element={<AdminRoute><Users /></AdminRoute>} />

            {/* Redirección por defecto */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </AuthProvider>
    </LanguageProvider>
  );
}

export default App;
