import { Routes, Route, Navigate } from 'react-router-dom';
import CustomerLayout from './components/CustomerLayout';
import AdminLayout from './components/admin/AdminLayout';
import Home from './pages/Home';
import Catalog from './pages/Catalog';
import ProductDetail from './pages/ProductDetail';
import Wishlist from './pages/Wishlist';
import Custom from './pages/Custom';
import About from './pages/About';
import Faq from './pages/Faq';
import AdminLogin from './pages/AdminLogin';
import Overview from './pages/admin/Overview';
import Orders from './pages/admin/Orders';
import Products from './pages/admin/Products';
import CustomGallery from './pages/admin/CustomGallery';
import Reports from './pages/admin/Reports';
import Content from './pages/admin/Content';
import ScrollToTop from './components/ScrollToTop';
import { AppProvider, useApp } from './context/AppContext';
import MyOrders from './pages/MyOrders';
import Activities from './pages/admin/Activities';
import Profile from './pages/Profile';
import IntroSplash from './components/IntroSplash';
// Pelindung ketat: pelanggan yang sudah login tidak akan pernah masuk ke area /admin
function RequireOwner({ children }) {
  const { user, isOwner } = useApp();
  if (isOwner) return children;
  if (user) return <Navigate to="/" replace />;
  return <Navigate to="/admin/login" replace />;
}

function App() {
  return (
    <AppProvider>
      <IntroSplash />
      <ScrollToTop />
      <Routes>
        {/* Sisi pelanggan */}
        <Route element={<CustomerLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/catalog" element={<Catalog />} />
          <Route path="/my-orders" element={<MyOrders />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/custom" element={<Custom />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/tentang" element={<About />} />
          <Route path="/faq" element={<Faq />} />
        </Route>

        {/* Rute /login diarahkan ke akun pelanggan, bukan portal owner */}
        <Route path="/login" element={<Navigate to="/my-orders" replace />} />

        {/* Gerbang & Dashboard khusus Owner */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route
          path="/admin"
          element={
            <RequireOwner>
              <AdminLayout />
            </RequireOwner>
          }
        >
          <Route index element={<Overview />} />
          <Route path="orders" element={<Orders />} />
          <Route path="products" element={<Products />} />
          <Route path="custom-gallery" element={<Navigate to="/admin/products?tab=custom" replace />} />
          <Route path="reports" element={<Reports />} />
          <Route path="content" element={<Content />} />
          <Route path="activities" element={<Activities />} />
          {/* Alamat lama tetap berlaku, diarahkan ke tab yang sesuai */}
          <Route path="sales" element={<Navigate to="/admin/reports" replace />} />
          <Route path="analytics" element={<Navigate to="/admin/reports?tab=analitik" replace />} />
          <Route path="chats" element={<Navigate to="/admin/reports?tab=chat" replace />} />
          <Route path="faqs" element={<Navigate to="/admin/content" replace />} />
          <Route path="testimonials" element={<Navigate to="/admin/content?tab=testimoni" replace />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppProvider>
  );
}

export default App;