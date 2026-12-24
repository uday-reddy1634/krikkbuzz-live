import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { authApi, getStoredToken, setStoredToken } from '../services/api';
import { ROLES } from '../utils/constants';

const USER_STORAGE_KEY = 'krikkbuzz_user';
const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveStoredUser(user) {
  try {
    if (user) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  } catch {
    // Ignore storage failures
  }
}

function decodeJwtPayload(token) {
  if (!token) return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function isTokenExpired(token) {
  const payload = decodeJwtPayload(token);
  if (!payload || !payload.exp) return false;
  return Date.now() >= payload.exp * 1000;
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => {
    const saved = getStoredToken();
    if (saved && isTokenExpired(saved)) {
      setStoredToken(null);
      saveStoredUser(null);
      return null;
    }
    return saved;
  });

  const [user, setUser] = useState(() => {
    const savedToken = getStoredToken();
    if (!savedToken || isTokenExpired(savedToken)) return null;
    return readStoredUser();
  });

  useEffect(() => {
    if (token && isTokenExpired(token)) {
      setStoredToken(null);
      saveStoredUser(null);
      setToken(null);
      setUser(null);
    }
  }, [token]);

  const persistAuth = useCallback((nextToken, nextUser) => {
    const resolvedUser = nextUser || decodeJwtPayload(nextToken) || null;
    setStoredToken(nextToken);
    saveStoredUser(resolvedUser);
    setToken(nextToken);
    setUser(resolvedUser);
    return resolvedUser;
  }, []);

  const login = useCallback(
    async ({ email, password }) => {
      const data = await authApi.login({ email, password });
      const jwt = data?.token || data?.accessToken;
      const userObj = data?.user || (data?.role ? { name: data.name, email: data.email, role: data.role, id: data.id || data._id } : null);
      if (!jwt) {
        throw new Error('Server response did not include an authentication token.');
      }
      persistAuth(jwt, userObj);
      return userObj || decodeJwtPayload(jwt);
    },
    [persistAuth]
  );

  const signup = useCallback(
    async ({ name, email, password }) => {
      // Public signup strictly excludes any role field.
      const data = await authApi.signup({ name, email, password });
      const jwt = data?.token || data?.accessToken;
      if (jwt) {
        const userObj = data?.user || { name: data?.name || name, email: data?.email || email, role: data?.role || ROLES.FAN, id: data?.id || data?._id };
        persistAuth(jwt, userObj);
        return { authenticated: true, user: userObj };
      }
      return { authenticated: false, data };
    },
    [persistAuth]
  );

  const logout = useCallback(() => {
    setStoredToken(null);
    saveStoredUser(null);
    setToken(null);
    setUser(null);
  }, []);

  const isAuthenticated = Boolean(token && user);
  const role = user?.role ? String(user.role).toLowerCase() : null;
  const isAdmin = isAuthenticated && role === ROLES.ADMIN;
  const isFan = isAuthenticated && role === ROLES.FAN;

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        role,
        isAuthenticated,
        isAdmin,
        isFan,
        login,
        signup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
