// =============================================
// Navigation principale
// =============================================
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { colors } from '../theme';

// Screens
import WelcomeScreen from '../screens/WelcomeScreen';
import CreateGroupScreen from '../screens/CreateGroupScreen';
import JoinGroupScreen from '../screens/JoinGroupScreen';
import WaitingScreen from '../screens/WaitingScreen';
import SwipeScreen from '../screens/SwipeScreen';
import MatchDetectedScreen from '../screens/MatchDetectedScreen';
import NegotiationScreen from '../screens/NegotiationScreen';
import ResultScreen from '../screens/ResultScreen';
import HistoryScreen from '../screens/HistoryScreen';
import DateNightScreen from '../screens/DateNightScreen';
import ProfileScreen from '../screens/ProfileScreen';
import MovieDetailScreen from '../screens/MovieDetailScreen';
import SearchScreen from '../screens/SearchScreen';
import SoloSetupScreen from '../screens/SoloSetupScreen';
import SoloSwipeScreen from '../screens/SoloSwipeScreen';
import SoloResultScreen from '../screens/SoloResultScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Welcome"
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="Welcome" component={WelcomeScreen} />
        <Stack.Screen name="CreateGroup" component={CreateGroupScreen} />
        <Stack.Screen name="JoinGroup" component={JoinGroupScreen} />
        <Stack.Screen
          name="Waiting"
          component={WaitingScreen}
          options={{ gestureEnabled: false }}
        />
        <Stack.Screen
          name="Swipe"
          component={SwipeScreen}
          options={{ gestureEnabled: false }}
        />
        <Stack.Screen
          name="MatchDetected"
          component={MatchDetectedScreen}
          options={{ animation: 'fade' }}
        />
        <Stack.Screen
          name="Negotiation"
          component={NegotiationScreen}
          options={{ animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="Result"
          component={ResultScreen}
          options={{ animation: 'fade' }}
        />
        <Stack.Screen name="History" component={HistoryScreen} />
        <Stack.Screen name="DateNight" component={DateNightScreen} />
        <Stack.Screen name="Profile" component={ProfileScreen} />
        <Stack.Screen
          name="MovieDetail"
          component={MovieDetailScreen}
          options={{ animation: 'slide_from_bottom' }}
        />
        {/* Recherche */}
        <Stack.Screen
          name="Search"
          component={SearchScreen}
          options={{ animation: 'slide_from_bottom' }}
        />
        {/* Mode solo */}
        <Stack.Screen name="SoloSetup" component={SoloSetupScreen} />
        <Stack.Screen
          name="SoloSwipe"
          component={SoloSwipeScreen}
          options={{ gestureEnabled: false }}
        />
        <Stack.Screen
          name="SoloResult"
          component={SoloResultScreen}
          options={{ animation: 'fade' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
