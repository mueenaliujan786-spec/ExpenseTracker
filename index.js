
import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

// Register the root component — React Native looks for this
AppRegistry.registerComponent(appName, () => App);
