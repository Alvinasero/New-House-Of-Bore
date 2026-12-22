import React, { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';
import DesignSystemPreview from './pages/DesignSystemPreview.jsx';
import StoreLayout from './layouts/StoreLayout.jsx';
import PlaceholderPage from './pages/PlaceholderPage.jsx';
import ShopPage from './pages/ShopPage.jsx';
import ProductDetailsPage from './pages/ProductDetailsPage.jsx';
import CartPage from './pages/CartPage.jsx';
import LoginPage from './pages/auth/LoginPage.jsx';
import RegisterPage from './pages/auth/RegisterPage.jsx';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage.jsx';
import ResetPasswordPage from './pages/auth/ResetPasswordPage.jsx';
import ProtectedRoute from './components/account/ProtectedRoute.jsx';
import AccountLayout from './layouts/AccountLayout.jsx';
import AccountOverview from './pages/account/AccountOverview.jsx';
import AccountOrdersPage from './pages/account/AccountOrdersPage.jsx';
import OrderDetailsPage from './pages/account/OrderDetailsPage.jsx';
import OrderTrackingPage from './pages/account/OrderTrackingPage.jsx';
import ProfilePage from './pages/account/ProfilePage.jsx';
import AddressesPage from './pages/account/AddressesPage.jsx';
import CommunicationPage from './pages/account/CommunicationPage.jsx';
import CheckoutLayout from './layouts/CheckoutLayout.jsx';
import InformationStep from './pages/checkout/InformationStep.jsx';
import DeliveryStep from './pages/checkout/DeliveryStep.jsx';
import PaymentStep from './pages/checkout/PaymentStep.jsx';
import ReviewStep from './pages/checkout/ReviewStep.jsx';
import OrderConfirmationPage from './pages/checkout/OrderConfirmationPage.jsx';
import PaymentPage from './pages/checkout/PaymentPage.jsx';
import PaymentReturnPage from './pages/checkout/PaymentReturnPage.jsx';
import { AdminPermissionRoute, AdminProtectedRoute } from './components/admin/AdminRoute.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import { setPageMetadata, siteBaseUrl } from './utils/seo.js';
import homepageContent from './data/homepage.js';

const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage.jsx'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage.jsx'));
const AdminModulePage = lazy(() => import('./pages/admin/AdminModulePage.jsx'));
const AdminPreviewPage = lazy(() => import('./pages/admin/AdminPreviewPage.jsx'));
const AdminLayout = lazy(() => import('./layouts/AdminLayout.jsx'));
const adminLoading = <div className="admin-access-state" role="status">Loading administration…</div>;

const placeholderRoutes = [
  ['/categories/clothing', 'Clothing'], ['/categories/wearables', 'Wearables'],
  ['/about', 'About Us'], ['/contact', 'Contact'],
  ['/delivery', 'Delivery information'], ['/returns', 'Returns and exchanges'],
];

export default function App() {
  const {
     pathname 
    } = useLocation();

  useEffect(() => {
    const noIndex = /^\/(account|admin|checkout|payment|order-confirmation|login|register|forgot-password|reset-password)(\/|$)/.test(pathname)
      || pathname === '/design-system';
    const titles = {
      '/': 'House of Bore | Considered Everyday Fashion', '/shop': 'Shop All | House of Bore',
      '/search': 'Search the Collection | House of Bore', '/men': 'Menswear | House of Bore',
      '/women': 'Womenswear | House of Bore', '/accessories': 'Accessories | House of Bore',
      '/shoes': 'Shoes | House of Bore', '/about': 'About House of Bore', '/contact': 'Contact House of Bore',
      '/delivery': 'Delivery Information | House of Bore', '/returns': 'Returns and Exchanges | House of Bore',
      '/cart': 'Your Bag | House of Bore', '/login': 'Sign In | House of Bore',
      '/register': 'Create Account | House of Bore', '/forgot-password': 'Password Assistance | House of Bore', '/reset-password': 'Reset Password | House of Bore',
      '/design-system': 'Design System Preview | House of Bore',
    };
    const descriptions = {
      '/': homepageContent.hero.description, '/shop': 'Explore the House of Bore clothing, footwear and accessories collection.',
      '/search': 'Search clothing, footwear and accessories from House of Bore.',
      '/men': 'Explore considered menswear from House of Bore.', '/women': 'Explore considered womenswear from House of Bore.',
      '/accessories': 'Explore accessories from House of Bore.', '/shoes': 'Explore footwear from House of Bore.',
      '/about': 'Learn about House of Bore and our considered approach to everyday dressing.',
      '/contact': 'Contact House of Bore customer care.', '/delivery': 'Find delivery information for House of Bore orders.',
      '/returns': 'Find returns and exchange information for House of Bore orders.',
    };
    const categoryAliases = {
      '/categories/men': '/men', '/categories/women': '/women',
      '/categories/shoes': '/shoes', '/categories/accessories': '/accessories',
    };
    const canonicalPath = categoryAliases[pathname] || pathname;
    const title = pathname.startsWith('/admin') ? 'Administration | House of Bore'
      : pathname.startsWith('/account') ? 'Your Account | House of Bore'
        : pathname.startsWith('/checkout') ? 'Checkout | House of Bore'
          : pathname.startsWith('/payment/return') ? 'Payment Status | House of Bore'
            : pathname.startsWith('/payment/') ? 'Payment | House of Bore'
              : pathname.startsWith('/order-confirmation/') ? 'Order Status | House of Bore'
                : /^\/(product|products)\//.test(pathname) ? 'Product | House of Bore'
                  : titles[canonicalPath] || 'Page Not Found | House of Bore';
    setPageMetadata({ title, description: descriptions[canonicalPath] || 'Considered clothing, footwear and accessories for everyday living.', path: canonicalPath, image: pathname === '/' ? homepageContent.hero.image : undefined, noIndex,
      structuredData: pathname === '/' && !noIndex && siteBaseUrl() ? [{ '@context': 'https://schema.org', '@type': 'Organization', name: 'House of Bore', url: siteBaseUrl() }, { '@context': 'https://schema.org', '@type': 'WebSite', name: 'House of Bore', url: siteBaseUrl(), potentialAction: { '@type': 'SearchAction', target: `${siteBaseUrl()}/search?q={search_term_string}`, 'query-input': 'required name=search_term_string' } }] : [] });
  }, [pathname]);

  return (
    <Routes>
      <Route path="/admin/login" element={<Suspense fallback={adminLoading}><AdminLoginPage /></Suspense>} />
      {import.meta.env.DEV && <Route path="/admin/preview" element={<Suspense fallback={adminLoading}><AdminPreviewPage /></Suspense>} />}
      <Route element={<AdminProtectedRoute />}>
        <Route path="/admin" element={<Suspense fallback={adminLoading}><AdminLayout /></Suspense>}>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route element={<AdminPermissionRoute module="dashboard" />}><Route path="dashboard" element={<Suspense fallback={adminLoading}><AdminDashboardPage /></Suspense>} /></Route>
          {['products', 'categories', 'inventory', 'orders', 'payments', 'deliveries', 'customers', 'promotions', 'reports', 'notifications', 'activity', 'settings'].map((module) => <Route key={module} element={<AdminPermissionRoute module={module} />}><Route path={module} element={<Suspense fallback={adminLoading}><AdminModulePage /></Suspense>} /></Route>)}
        </Route>
      </Route>
      <Route element={<StoreLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/customer/login" element={<Navigate to="/login" replace />} />
        <Route path="/customer/account" element={<Navigate to="/account" replace />} />
        <Route path="/shop" element={<ShopPage />} />
        <Route path="/search" element={<ShopPage />} />
        <Route path="/men" element={<ShopPage categoryPreset="men" />} />
        <Route path="/women" element={<ShopPage categoryPreset="women" />} />
        <Route path="/accessories" element={<ShopPage categoryPreset="accessories" />} />
        <Route path="/shoes" element={<ShopPage categoryPreset="shoes" />} />
        <Route path="/cart" element={<CartPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/checkout" element={<CheckoutLayout />}>
            <Route index element={<Navigate to="/checkout/information" replace />} />
            <Route path="information" element={<InformationStep />} />
            <Route path="delivery" element={<DeliveryStep />} />
            <Route path="payment" element={<PaymentStep />} />
            <Route path="review" element={<ReviewStep />} />
          </Route>
          <Route path="/order-confirmation/:orderNumber" element={<OrderConfirmationPage />} />
        </Route>
        <Route path="/payment/return/:provider" element={<PaymentReturnPage />} />
        <Route path="/payment/:orderNumber" element={<PaymentPage />} />
        <Route path="/categories/men" element={<ShopPage categoryPreset="men" />} />
        <Route path="/categories/women" element={<ShopPage categoryPreset="women" />} />
        <Route path="/categories/accessories" element={<ShopPage categoryPreset="accessories" />} />
        <Route path="/categories/shoes" element={<ShopPage categoryPreset="shoes" />} />
        {placeholderRoutes.map(([path, title]) => <Route key={path} path={path} element={<PlaceholderPage title={title} />} />)}
        <Route path="/product/:slug" element={<ProductDetailsPage />} />
        <Route path="/products/:slug" element={<ProductDetailsPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/account" element={<AccountLayout />}>
            <Route index element={<AccountOverview />} />
            <Route path="orders" element={<AccountOrdersPage />} />
            <Route path="orders/:orderId" element={<OrderDetailsPage />} />
            <Route path="orders/:orderId/tracking" element={<OrderTrackingPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="addresses" element={<AddressesPage />} />
            <Route path="communication" element={<CommunicationPage />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route path="/design system" element={<Navigate to="/design-system" replace />} />
      <Route path="/design-system" element={<DesignSystemPreview />} />
    </Routes>
  );
}
