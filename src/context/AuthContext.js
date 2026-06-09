
import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AuthContext = createContext(null);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
};

// Helper: get key like "2026-05"
export const monthKey = (year, month) =>
  `${year}-${String(month + 1).padStart(2, '0')}`;

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => { checkAutoLogin(); }, []);

  const checkAutoLogin = async () => {
    try {
      const stored = await AsyncStorage.getItem('currentUser');
      if (stored) setUser(JSON.parse(stored));
    } catch (e) {
      console.error('Auto-login error:', e);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * getSalaryForMonth
   * Returns salary for given month/year.
   * If not explicitly set, carries forward from most recent past month.
   * Falls back to defaultSalary if nothing found.
   */
  const getSalaryForMonth = (salaryHistory = {}, defaultSalary = 0, year, month) => {
    const key = monthKey(year, month);
    if (salaryHistory[key] !== undefined) return salaryHistory[key];

    // Carry forward from most recent past month
    const keys = Object.keys(salaryHistory).sort();
    let carryForward = defaultSalary;
    for (const k of keys) {
      if (k <= key) carryForward = salaryHistory[k];
      else break;
    }
    return carryForward;
  };

  const signup = async (name, email, password, salary = 0) => {
    try {
      const stored = await AsyncStorage.getItem('users');
      const users = stored ? JSON.parse(stored) : [];

      if (users.find(u => u.email === email)) {
        return { success: false, message: 'Email already registered.' };
      }

      const now = new Date();
      const key = monthKey(now.getFullYear(), now.getMonth());

      const newUser = {
        id: Date.now().toString(),
        name,
        email,
        password,
        defaultSalary: salary,
        salaryHistory: { [key]: salary },
        createdAt: new Date().toISOString(),
      };

      users.push(newUser);
      await AsyncStorage.setItem('users', JSON.stringify(users));

      const { password: _, ...safeUser } = newUser;
      await AsyncStorage.setItem('currentUser', JSON.stringify(safeUser));
      setUser(safeUser);
      return { success: true, message: `Welcome, ${name}!` };
    } catch (e) {
      return { success: false, message: 'Signup failed. Try again.' };
    }
  };

  const login = async (email, password) => {
    try {
      const stored = await AsyncStorage.getItem('users');
      const users = stored ? JSON.parse(stored) : [];
      const found = users.find(u => u.email === email && u.password === password);
      if (!found) return { success: false, message: 'Invalid email or password.' };
      const { password: _, ...safeUser } = found;
      await AsyncStorage.setItem('currentUser', JSON.stringify(safeUser));
      setUser(safeUser);
      return { success: true };
    } catch (e) {
      return { success: false, message: 'Login failed. Try again.' };
    }
  };

  const logout = async () => {
    await AsyncStorage.removeItem('currentUser');
    setUser(null);
  };

  /**
   * updateSalaryForMonth
   * Updates ONLY the specified month. Other months untouched.
   */
  const updateSalaryForMonth = async (newSalary, year, month) => {
    try {
      const stored = await AsyncStorage.getItem('users');
      const users = stored ? JSON.parse(stored) : [];
      const idx = users.findIndex(u => u.id === user.id);

      if (idx !== -1) {
        const key = monthKey(year, month);
        users[idx].salaryHistory = {
          ...(users[idx].salaryHistory || {}),
          [key]: newSalary,
        };
        await AsyncStorage.setItem('users', JSON.stringify(users));
        const { password: _, ...safeUser } = users[idx];
        await AsyncStorage.setItem('currentUser', JSON.stringify(safeUser));
        setUser(safeUser);
      }
      return { success: true };
    } catch (e) {
      return { success: false };
    }
  };

  return (
    <AuthContext.Provider value={{
      user, isLoading,
      signup, login, logout,
      updateSalaryForMonth,
      getSalaryForMonth,
    }}>
      {children}
    </AuthContext.Provider>
  );
};