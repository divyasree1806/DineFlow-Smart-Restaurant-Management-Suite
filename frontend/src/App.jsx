import { Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import ChatbotWidget from "./components/ChatbotWidget.jsx";
import HomePage from "./pages/HomePage.jsx";
import MenuPage from "./pages/MenuPage.jsx";
import CartPage from "./pages/CartPage.jsx";
import CheckoutPage from "./pages/CheckoutPage.jsx";
import OrderSuccessPage from "./pages/OrderSuccessPage.jsx";
import ReservationsPage from "./pages/ReservationsPage.jsx";
import ContactPage from "./pages/ContactPage.jsx";
import PortalLoginPage from "./pages/auth/PortalLoginPage.jsx";
import RegisterPage from "./pages/auth/RegisterPage.jsx";
import ForgotPasswordPage from "./pages/auth/ForgotPasswordPage.jsx";
import ResetPasswordPage from "./pages/auth/ResetPasswordPage.jsx";
import CustomerDashboard from "./pages/customer/CustomerDashboard.jsx";
import ProfilePage from "./pages/customer/ProfilePage.jsx";
import AddressesPage from "./pages/customer/AddressesPage.jsx";
import MyOrdersPage from "./pages/customer/MyOrdersPage.jsx";
import OrderDetailsPage from "./pages/customer/OrderDetailsPage.jsx";
import AdminDashboard from "./pages/admin/AdminDashboard.jsx";
import WaiterDashboard from "./pages/waiter/WaiterDashboard.jsx";
import KitchenDashboard from "./pages/kitchen/KitchenDashboard.jsx";
import DeliveryDashboard from "./pages/delivery/DeliveryDashboard.jsx";
import SystemStatusPage from "./pages/SystemStatusPage.jsx";
import { useCart } from "./context/CartContext.jsx";

function App() {
  const { totalQuantity } = useCart();

  return (
    <div className="min-h-screen flex flex-col bg-charcoal-950 text-white">
      <Toaster position="top-right" containerStyle={{ top: 88 }} />
      <Navbar cartCount={totalQuantity} />

      <div className="flex-1">
        <Routes>
          {/* Public Customer Pages */}
          <Route path="/" element={<HomePage />} />
          <Route path="/menu" element={<MenuPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/reservations" element={<ReservationsPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/status" element={<SystemStatusPage />} />

          {/* Five Separate Role-Based Login Portals */}
          <Route path="/login" element={<PortalLoginPage portalRole="customer" />} />
          <Route path="/admin/login" element={<PortalLoginPage portalRole="admin" />} />
          <Route path="/waiter/login" element={<PortalLoginPage portalRole="waiter" />} />
          <Route path="/kitchen/login" element={<PortalLoginPage portalRole="kitchen" />} />
          <Route path="/delivery/login" element={<PortalLoginPage portalRole="delivery" />} />

          {/* Customer Self-Registration & Password Recovery (Customer role ONLY) */}
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

          {/* Customer Portal Protected Routes */}
          <Route
            path="/customer/dashboard"
            element={
              <ProtectedRoute>
                <CustomerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <CustomerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/addresses"
            element={
              <ProtectedRoute>
                <AddressesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/checkout"
            element={
              <ProtectedRoute>
                <CheckoutPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/order-success/:orderId"
            element={
              <ProtectedRoute>
                <OrderSuccessPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders"
            element={
              <ProtectedRoute>
                <MyOrdersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders/:id"
            element={
              <ProtectedRoute>
                <OrderDetailsPage />
              </ProtectedRoute>
            }
          />

          {/* Role-Protected Administrator Dashboard */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          {/* Role-Protected Waiter Dashboard */}
          <Route
            path="/waiter/dashboard"
            element={
              <ProtectedRoute allowedRoles={["waiter", "admin"]}>
                <WaiterDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/waiter"
            element={
              <ProtectedRoute allowedRoles={["waiter", "admin"]}>
                <WaiterDashboard />
              </ProtectedRoute>
            }
          />

          {/* Role-Protected Kitchen Staff Dashboard */}
          <Route
            path="/kitchen/dashboard"
            element={
              <ProtectedRoute allowedRoles={["kitchen", "admin"]}>
                <KitchenDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/kitchen"
            element={
              <ProtectedRoute allowedRoles={["kitchen", "admin"]}>
                <KitchenDashboard />
              </ProtectedRoute>
            }
          />

          {/* Role-Protected Delivery Staff Dashboard */}
          <Route
            path="/delivery/dashboard"
            element={
              <ProtectedRoute allowedRoles={["delivery", "admin"]}>
                <DeliveryDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/delivery"
            element={
              <ProtectedRoute allowedRoles={["delivery", "admin"]}>
                <DeliveryDashboard />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<HomePage />} />
        </Routes>
      </div>

      <Footer />

      {/* Single Global AI Chatbot Instance across all customer-facing pages */}
      <ChatbotWidget />
    </div>
  );
}

export default App;
