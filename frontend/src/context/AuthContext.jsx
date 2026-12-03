import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, { setUnauthorizedHandler, TOKEN_KEY } from '../lib/api';

const AuthContext = createContext(null);

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || localStorage.getItem('token'));
  const [user, setUser] = useState(null);
  // The token whose /user request has finished (successfully or not).
  const [resolvedToken, setResolvedToken] = useState(null);
  const loading = Boolean(token) && resolvedToken !== token;

  const clear = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem('token'); // key used by the previous version of the site
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    // Carry over a session from the previous storage key.
    const legacy = localStorage.getItem('token');
    if (legacy && !localStorage.getItem(TOKEN_KEY)) localStorage.setItem(TOKEN_KEY, legacy);
    setUnauthorizedHandler(clear);
  }, [clear]);

  useEffect(() => {
    let cancelled = false;
    if (!token) return undefined;
    api
      .get('/user')
      .then((r) => !cancelled && setUser(r.data))
      .catch(() => !cancelled && clear())
      .finally(() => !cancelled && setResolvedToken(token));
    return () => {
      cancelled = true;
    };
  }, [token, clear]);

  const login = useCallback((newToken, userData) => {
    localStorage.setItem(TOKEN_KEY, newToken);
    setUser(userData);
    setToken(newToken);
    setResolvedToken(newToken);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/logout');
    } catch {
      // The token may already be invalid; signing out locally is enough.
    }
    clear();
  }, [clear]);

  const value = useMemo(
    () => ({ user, setUser, token, isLoggedIn: Boolean(token && user), isAdmin: Boolean(user?.is_admin), loading, login, logout }),
    [user, token, loading, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
