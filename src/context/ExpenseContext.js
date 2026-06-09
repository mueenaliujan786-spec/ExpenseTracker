
import React, { createContext, useContext, useReducer, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from './AuthContext';

const ExpenseContext = createContext(null);

export const useExpenses = () => {
  const ctx = useContext(ExpenseContext);
  if (!ctx) throw new Error('useExpenses must be inside ExpenseProvider');
  return ctx;
};

// ─── REDUCER ──────────────────────────────────────────────────────────────────
// A reducer is a pure function: (currentState, action) => newState
// It handles all state changes in one place — predictable and testable.

const expenseReducer = (state, action) => {
  switch (action.type) {
    case 'SET_EXPENSES':
      // Replace entire list (used on load from storage)
      return { ...state, expenses: action.payload };

    case 'ADD_EXPENSE':
      // Prepend new expense to list
      return { ...state, expenses: [action.payload, ...state.expenses] };

    case 'DELETE_EXPENSE':
      // Filter out by ID
      return {
        ...state,
        expenses: state.expenses.filter(e => e.id !== action.payload),
      };

    case 'UPDATE_EXPENSE':
      // Map over, replace matching ID
      return {
        ...state,
        expenses: state.expenses.map(e =>
          e.id === action.payload.id ? action.payload : e
        ),
      };

    case 'SET_FILTER':
      return { ...state, filter: action.payload };

    default:
      return state;
  }
};

const initialState = {
  expenses: [],
  filter: 'All', // 'All' | category name
};

// ─── PROVIDER ─────────────────────────────────────────────────────────────────
export const ExpenseProvider = ({ children }) => {
  const [state, dispatch] = useReducer(expenseReducer, initialState);
  const { user } = useAuth();

  // Load expenses when user logs in
  useEffect(() => {
    if (user) loadExpenses();
    else dispatch({ type: 'SET_EXPENSES', payload: [] }); // Clear on logout
  }, [user]);

  /**
   * loadExpenses
   * Fetches stored expenses for the current user from AsyncStorage.
   * Filters by userId so each user sees only their own data.
   */
  const loadExpenses = async () => {
    try {
      const stored = await AsyncStorage.getItem('expenses');
      const all = stored ? JSON.parse(stored) : [];
      const mine = all.filter(e => e.userId === user.id);
      dispatch({ type: 'SET_EXPENSES', payload: mine });
    } catch (err) {
      console.error('Error loading expenses:', err);
    }
  };

  /**
   * addExpense
   * Creates a new expense and saves to AsyncStorage.
   */
  const addExpense = async (expenseData) => {
    try {
      const newExpense = {
        id: Date.now().toString(),
        ...expenseData,
        userId: user.id,
        date: expenseData.date || new Date().toISOString(),
      };

      // Read all expenses (all users), append, write back
      const stored = await AsyncStorage.getItem('expenses');
      const all = stored ? JSON.parse(stored) : [];
      all.push(newExpense);
      await AsyncStorage.setItem('expenses', JSON.stringify(all));

      dispatch({ type: 'ADD_EXPENSE', payload: newExpense });
      return { success: true };
    } catch (err) {
      return { success: false, message: 'Failed to add expense.' };
    }
  };

  /**
   * deleteExpense
   * Removes an expense by ID from storage and state.
   */
  const deleteExpense = async (id) => {
    try {
      const stored = await AsyncStorage.getItem('expenses');
      const all = stored ? JSON.parse(stored) : [];
      const updated = all.filter(e => e.id !== id);
      await AsyncStorage.setItem('expenses', JSON.stringify(updated));
      dispatch({ type: 'DELETE_EXPENSE', payload: id });
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  // ── Derived/computed values ──────────────────────────────────────────────

  /** Total amount of all expenses */
  const totalExpenses = state.expenses.reduce((sum, e) => sum + e.amount, 0);

  /** Group expenses by category and sum amounts */
  const expensesByCategory = state.expenses.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] || 0) + e.amount;
    return acc;
  }, {});

  /** Apply category filter */
  const filteredExpenses = state.filter === 'All'
    ? state.expenses
    : state.expenses.filter(e => e.category === state.filter);

  return (
    <ExpenseContext.Provider
      value={{
        expenses: state.expenses,
        filteredExpenses,
        filter: state.filter,
        totalExpenses,
        expensesByCategory,
        addExpense,
        deleteExpense,
        setFilter: (f) => dispatch({ type: 'SET_FILTER', payload: f }),
        reload: loadExpenses,
      }}
    >
      {children}
    </ExpenseContext.Provider>
  );
};
