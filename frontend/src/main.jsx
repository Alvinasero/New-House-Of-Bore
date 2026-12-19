import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import ErrorBoundary from './components/common/ErrorBoundary.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { CheckoutProvider } from './context/CheckoutContext.jsx';
import { AdminProvider } from './context/AdminContext.jsx';
import './styles/admin.css';
import './styles/variables.css';
import './styles/typography.css';
import './styles/global.css';
import './styles/components.css';
import './styles/responsive.css';
import './styles/navigation.css';
import './styles/homepage.css';
import './styles/catalogue.css';
import './styles/product-details.css';
import './styles/cart.css';
import './styles/auth.css';
import './styles/account.css';
import './styles/accountOrders.css';
import './styles/checkout.css';
import './styles/payment.css';
import './styles/brand-polish.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
    <AuthProvider>
      <CartProvider>
        <CheckoutProvider>
          <BrowserRouter><AdminProvider><App /></AdminProvider></BrowserRouter>
        </CheckoutProvider>
      </CartProvider>
    </AuthProvider>
    </ErrorBoundary>
  </React.StrictMode>,
);
