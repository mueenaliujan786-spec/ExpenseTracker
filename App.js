
import React from 'react';
import { AuthProvider } from './src/context/AuthContext';
import { ExpenseProvider } from './src/context/ExpenseContext';
import AppNavigator from './src/navigation/AppNavigator';

const App = () => {
  return (
    <AuthProvider>
      <ExpenseProvider>
        <AppNavigator />
      </ExpenseProvider>
    </AuthProvider>
  );
};

export default App;
