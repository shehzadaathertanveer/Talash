import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout.jsx';
import MainLayout from '../layouts/MainLayout.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';

// Route-level code splitting keeps the first paint fast; the map (Leaflet) only
// downloads with the pages that actually render a map.
const AddPlace = lazy(() => import('../pages/AddPlace.jsx'));
const Dashboard = lazy(() => import('../pages/Dashboard.jsx'));
const Home = lazy(() => import('../pages/Home.jsx'));
const Login = lazy(() => import('../pages/Login.jsx'));
const NotFound = lazy(() => import('../pages/NotFound.jsx'));
const PlaceDetails = lazy(() => import('../pages/PlaceDetails.jsx'));
const Register = lazy(() => import('../pages/Register.jsx'));

const PageLoader = () => (
  <div className="grid min-h-[55vh] place-items-center" role="status" aria-label="Loading page">
    <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/15 border-t-lime-300" />
  </div>
);

const AppRoutes = () => (
  <Suspense fallback={<PageLoader />}>
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<Home />} />
        <Route path="places/:id" element={<PlaceDetails />} />

        <Route element={<AuthLayout />}>
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path="places/new" element={<AddPlace />} />
          <Route path="dashboard" element={<Dashboard />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  </Suspense>
);

export default AppRoutes;
