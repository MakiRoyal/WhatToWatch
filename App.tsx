// =============================================
// Point d'entrée principal
// =============================================
import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider as PaperProvider } from 'react-native-paper';
import { StatusBar } from 'expo-status-bar';
import AppNavigator from './src/navigation/AppNavigator';
import { paperTheme } from './src/theme';

console.log('[App] ✅ App.tsx chargé');

export default function App() {
  console.log('[App] 🚀 Rendu App() démarré');
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <PaperProvider theme={paperTheme as any}>
          <StatusBar style="light" backgroundColor="transparent" translucent />
          <AppNavigator />
        </PaperProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
