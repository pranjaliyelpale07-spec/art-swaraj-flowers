import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './Context/ToastContext';
import { AuthProvider } from './Context/AuthContext';
import { StoreProvider } from './Context/StoreContext';
import { CartProvider } from './Context/CartContext';
import ScrollToTop from './Components/ScrollToTop';
import ClickBubbles from './Components/ClickBubbles';
import Navbar from './Components/Navbar';
import Footer from './Components/Footer';
import {
  AdminProtectedRoute,
  CustomerProtectedRoute,
} from './Components/ProtectedRoute';
import Home from './Pages/Home';
import Shop from './Pages/Shop';
import ProductDetails from './Pages/ProductDetails';
import Cart from './Pages/Cart';
import Checkout from './Pages/Checkout';
import About from './Pages/About';
import Contact from './Pages/Contact';
import Auth from './Pages/Auth';
import Account from './Pages/Account';
import AdminLogin from './Pages/AdminLogin';
import AdminDashboard from './Pages/AdminDashboard';

function StorefrontLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-white text-[#352A2A]">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <StoreProvider>
            <CartProvider>
              <ScrollToTop />
              <ClickBubbles />
              <Routes>
                <Route
                  path="/"
                  element={
                    <StorefrontLayout>
                      <Home />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/shop"
                  element={
                    <StorefrontLayout>
                      <Shop />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/product/:id"
                  element={
                    <StorefrontLayout>
                      <ProductDetails />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/cart"
                  element={
                    <StorefrontLayout>
                      <Cart />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/checkout"
                  element={
                    <StorefrontLayout>
                      <CustomerProtectedRoute>
                        <Checkout />
                      </CustomerProtectedRoute>
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/account"
                  element={
                    <StorefrontLayout>
                      <CustomerProtectedRoute>
                        <Account />
                      </CustomerProtectedRoute>
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/auth"
                  element={
                    <StorefrontLayout>
                      <Auth />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/about"
                  element={
                    <StorefrontLayout>
                      <About />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/contact"
                  element={
                    <StorefrontLayout>
                      <Contact />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/admin/login"
                  element={
                    <StorefrontLayout>
                      <AdminLogin />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/admin/sangli/login"
                  element={
                    <StorefrontLayout>
                      <AdminLogin initialBranch="sangli" />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/admin/goa/login"
                  element={
                    <StorefrontLayout>
                      <AdminLogin initialBranch="goa" />
                    </StorefrontLayout>
                  }
                />
                <Route
                  path="/admin/sangli"
                  element={
                    <AdminProtectedRoute requiredBranch="sangli">
                      <AdminDashboard branchOverride="sangli" />
                    </AdminProtectedRoute>
                  }
                />
                <Route
                  path="/admin/goa"
                  element={
                    <AdminProtectedRoute requiredBranch="goa">
                      <AdminDashboard branchOverride="goa" />
                    </AdminProtectedRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <AdminProtectedRoute>
                      <AdminDashboard />
                    </AdminProtectedRoute>
                  }
                />
                <Route
                  path="*"
                  element={
                    <StorefrontLayout>
                      <Home />
                    </StorefrontLayout>
                  }
                />
              </Routes>
            </CartProvider>
          </StoreProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
