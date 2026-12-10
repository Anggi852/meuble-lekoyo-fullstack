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
import Faqs from './pages/admin/Faqs';
import Testimonials from './pages/admin/Testimonials';
import Chats from './pages/admin/Chats';
import Analytics from './pages/admin/Analytics';
import Sales from './pages/admin/Sales';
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
          <Route path="faqs" element={<Faqs />} />
          <Route path="testimonials" element={<Testimonials />} />
          <Route path="chats" element={<Chats />} />
          <Route path="activities" element={<Activities />} />
          <Route path="sales" element={<Sales />} />
          <Route path="analytics" element={<Analytics />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppProvider>
  );
}

export default App;