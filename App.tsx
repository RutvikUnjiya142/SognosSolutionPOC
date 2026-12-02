import React from 'react';
import { StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from './src/navigation/RootNavigator';
import { BookingsProvider } from './src/store/BookingsContext';

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <BookingsProvider>
        <NavigationContainer>
          <RootNavigator />
        </NavigationContainer>
      </BookingsProvider>
    </SafeAreaProvider>
  );
}

export default App;
