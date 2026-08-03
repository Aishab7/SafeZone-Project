import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { registerForPushNotifications, sendLocalNotification }
  from '../src/notifications';
import { AuthProvider, useAuth } from '../src/AuthContext';

function AppContent() {
  const { isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0A0E1A', justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color="#EF4444" size="large" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="register" />
      <Stack.Screen name="map" />
      <Stack.Screen name="report" />
      <Stack.Screen name="incidentDetails" />
      <Stack.Screen name="notifications" />
      <Stack.Screen name="history" />
      <Stack.Screen name="profile" />
    </Stack>
  );
}

export default function RootLayout() {
  useEffect(() => {
    registerForPushNotifications();

    (async () => {
      try {
        const notifsEnabled = await AsyncStorage.getItem('@safezone_notifs_enabled');
        const silentMode = await AsyncStorage.getItem('@safezone_silent_mode');
        const hour = new Date().getHours();
        const isQuietHours = hour >= 22 || hour < 7;

        if (notifsEnabled === 'false') return;
        if (silentMode === 'true' && isQuietHours) return;

        sendLocalNotification(
          'ברוך הבא ל-SafeZone!',
          'אתה מחובר ומוגן עכשיו'
        );
      } catch (err) {
        // no-op
      }
    })();
  }, []);

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </SafeAreaProvider>
  );
}