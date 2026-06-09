# 💰 ExpenseTracker — React Native App

A complete, advanced student project for Mobile App Development coursework.

## 📁 Project Structure

```
ExpenseTracker/
├── App.js                         ← Root component with Context Providers
├── index.js                       ← Entry point (AppRegistry)
├── app.json                       ← App name config
├── package.json                   ← Dependencies
└── src/
    ├── context/
    │   ├── AuthContext.js         ← Sign up / Login / Logout state
    │   └── ExpenseContext.js      ← Expense CRUD + filter state
    ├── navigation/
    │   └── AppNavigator.js        ← Stack + Tab navigation setup
    └── screens/
        ├── WelcomeScreen.js       ← Landing page with Sign In / Sign Up
        ├── LoginScreen.js         ← Email + password login form
        ├── SignUpScreen.js        ← Registration form (4 fields + validation)
        ├── HomeScreen.js          ← Dashboard with FlatList + logout
        ├── AddExpenseScreen.js    ← Add new expense form
        └── ProfileScreen.js      ← Profile stats + logout button
```

## 🚀 Setup Instructions

### Prerequisites
- Node.js 18+
- Android Studio (for Android emulator)
- React Native CLI

### Installation

```bash
# 1. Navigate to project folder
cd ExpenseTracker

# 2. Install dependencies
npm install

# 3. For Android — start Metro bundler in one terminal
npx react-native start

# 4. In another terminal — run on Android
npx react-native run-android
```

## 📚 Concepts Demonstrated

| Concept | Where Used |
|---|---|
| React Context API | AuthContext, ExpenseContext |
| useReducer | ExpenseContext state management |
| AsyncStorage (Shared Preferences) | User sessions + expense persistence |
| React Navigation (Stack + Tabs) | AppNavigator |
| Form Validation | LoginScreen, SignUpScreen, AddExpenseScreen |
| FlatList (RecyclerView equivalent) | HomeScreen expense list |
| KeyboardAvoidingView | Login, SignUp, AddExpense forms |
| Conditional Navigation | AppNavigator (auth state check) |
| Alert dialogs | Logout confirmation, delete confirmation |
| Pull-to-refresh | HomeScreen FlatList |

## 🎓 Course Topics Mapped

- **Networking / AsyncStorage**: AuthContext, ExpenseContext (data persistence)
- **Activity & Lifecycle**: useEffect for data loading on mount
- **Layouts**: Flexbox, ScrollView, FlatList
- **UI Components**: TextInput, TouchableOpacity, FlatList, Alert
- **Intent/Navigation**: React Navigation stack
- **Fragment equivalent**: Tab screens
- **Shared Preferences**: AsyncStorage
- **Architectural Patterns**: Context + Reducer (MVVM-like)
