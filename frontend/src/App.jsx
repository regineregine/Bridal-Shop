import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Layout, { PageFallback } from './components/layout/Layout';
import { useAuth } from './context/AuthContext';
import Home from './pages/Home';

const Shop = lazy(() => import('./pages/Shop'));
const ProductDetail = lazy(() => import('./pages/ProductDetail'));
const FindMyGown = lazy(() => import('./pages/FindMyGown'));
const BridalStudio = lazy(() => import('./pages/BridalStudio'));
const Compare = lazy(() => import('./pages/Compare'));
const Appointments = lazy(() => import('./pages/Appointments'));
const Bag = lazy(() => import('./pages/Bag'));
const Checkout = lazy(() => import('./pages/Checkout'));
const Orders = lazy(() => import('./pages/Orders'));
const OrderDetail = lazy(() => import('./pages/OrderDetail'));
const Account = lazy(() => import('./pages/Account'));
const SizeGuide = lazy(() => import('./pages/SizeGuide'));
const Contact = lazy(() => import('./pages/Contact'));
const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));
const NotFound = lazy(() => import('./pages/NotFound'));
const AdminApp = lazy(() => import('./admin/AdminApp'));

/** Sends signed-out visitors to sign in and brings them back afterwards. */
function RequireAuth({ children, admin = false }) {
  const { isLoggedIn, isAdmin, loading, token } = useAuth();
  const location = useLocation();
  if (loading || (token && !isLoggedIn)) return <PageFallback />;
  if (!isLoggedIn) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (admin && !isAdmin) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/admin/*"
        element={
          <RequireAuth admin>
            <Suspense fallback={<PageFallback />}>
              <AdminApp />
            </Suspense>
          </RequireAuth>
        }
      />
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="collections" element={<Shop />} />
        <Route path="product/:id" element={<ProductDetail />} />
        <Route path="find-my-gown" element={<FindMyGown />} />
        <Route path="studio" element={<BridalStudio />} />
        <Route path="compare" element={<Compare />} />
        <Route path="appointments" element={<Appointments />} />
        <Route path="bag" element={<Bag />} />
        <Route path="checkout" element={<RequireAuth><Checkout /></RequireAuth>} />
        <Route path="orders" element={<RequireAuth><Orders /></RequireAuth>} />
        <Route path="orders/:id" element={<RequireAuth><OrderDetail /></RequireAuth>} />
        <Route path="account" element={<RequireAuth><Account /></RequireAuth>} />
        <Route path="size-guide" element={<SizeGuide />} />
        <Route path="contact" element={<Contact />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="reset-password" element={<ResetPassword />} />

        {/* Addresses from the previous version of the site */}
        <Route path="shop" element={<Navigate to="/collections" replace />} />
        <Route path="cart" element={<Navigate to="/bag" replace />} />
        <Route path="place-order" element={<Navigate to="/checkout" replace />} />
        <Route path="profile" element={<Navigate to="/account" replace />} />
        <Route path="reservation" element={<Navigate to="/appointments" replace />} />

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
