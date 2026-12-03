import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import './index.css';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { FavoritesProvider } from './context/FavoritesContext';
import { CompareProvider } from './context/CompareContext';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <FavoritesProvider>
            <CompareProvider>
              <App />
              <Toaster
                position="bottom-center"
                containerStyle={{ bottom: 88 }}
                toastOptions={{
                  duration: 3200,
                  style: {
                    background: '#292622',
                    color: '#FAF7F2',
                    borderRadius: '2px',
                    padding: '12px 16px',
                    fontSize: '14px',
                    fontFamily: "'DM Sans', sans-serif",
                  },
                  success: { iconTheme: { primary: '#C5AD8B', secondary: '#292622' } },
                  error: { iconTheme: { primary: '#e8a598', secondary: '#292622' }, duration: 4500 },
                }}
              />
            </CompareProvider>
          </FavoritesProvider>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
