import { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity,
  StyleSheet, ScrollView, Alert, ActivityIndicator, Image
} from 'react-native';
import { useRouter } from 'expo-router';
import axios from 'axios';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../src/AuthContext';

import { API } from '../src/config';

export default function ProfileScreen() {
  const router = useRouter();
  const { user: authUser, logout, updateUser } = useAuth();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [radius, setRadius] = useState(3);
  const [notifs, setNotifs] = useState(true);
  const [location, setLocation] = useState(true);
  const [silent, setSilent] = useState(false);
  const [reportCount, setReportCount] = useState(0);

  useEffect(() => {
    if (!authUser) {
      router.replace('/' as any);
      return;
    }
    fetchUser();
    fetchReportCount();
  }, [authUser?.id]);

  const fetchUser = async () => {
    try {
      const res = await axios.get(`${API}/Users/${authUser!.id}`);
      setUser(res.data);
      setRadius(res.data.radius || 3);
      setLocation(!!res.data.lat && !!res.data.lng);
    } catch (err) {
      Alert.alert('שגיאה', 'לא ניתן לטעון את הפרופיל');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const savedNotifs = await AsyncStorage.getItem('@safezone_notifs_enabled');
        const savedSilent = await AsyncStorage.getItem('@safezone_silent_mode');
        if (savedNotifs !== null) setNotifs(savedNotifs === 'true');
        if (savedSilent !== null) setSilent(savedSilent === 'true');
      } catch (err) {
        // no-op
      }
    })();
  }, []);

  const toggleNotifs = async () => {
    const next = !notifs;
    setNotifs(next);
    await AsyncStorage.setItem('@safezone_notifs_enabled', String(next));
  };

  const toggleSilent = async () => {
    const next = !silent;
    setSilent(next);
    await AsyncStorage.setItem('@safezone_silent_mode', String(next));
  };

  const fetchReportCount = async () => {
    try {
      const res = await axios.get(`${API}/Incidents`);
      const count = res.data.filter((i: any) => i.userId === authUser!.id).length;
      setReportCount(count);
    } catch (err) {
      setReportCount(0);
    }
  };

  const updateRadius = async (newRadius: number) => {
    setRadius(newRadius);
    try {
      await axios.put(`${API}/Users/${authUser!.id}`, {
        ...user,
        radius: newRadius,
      });
      updateUser({ radius: newRadius });
    } catch (err) {
      // no-op
    }
  };

  const toggleLocationSharing = async () => {
    if (location) {
      try {
        await axios.put(`${API}/Users/${authUser!.id}`, { ...user, lat: null, lng: null });
        setLocation(false);
        updateUser({ lat: null, lng: null });
      } catch (err) {
        Alert.alert('שגיאה', 'לא ניתן לעדכן');
      }
      return;
    }

    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('שגיאה', 'לא ניתנה הרשאת מיקום');
      return;
    }
    try {
      const loc = await Location.getCurrentPositionAsync({});
      await axios.put(`${API}/Users/${authUser!.id}`, {
        ...user,
        lat: loc.coords.latitude,
        lng: loc.coords.longitude,
      });
      setLocation(true);
      updateUser({ lat: loc.coords.latitude, lng: loc.coords.longitude });
      Alert.alert('✅', 'המיקום שלך נשמר, תקבל/י התראות על אירועים בסביבתך');
    } catch (err) {
      Alert.alert('שגיאה', 'לא ניתן לשמור את המיקום');
    }
  };

  const handleLogout = () => {
    Alert.alert('התנתקות', 'האם אתה בטוח?', [
      { text: 'ביטול', style: 'cancel' },
      { text: 'התנתק', onPress: () => { logout(); router.replace('/' as any); } }
    ]);
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator color="#EF4444" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView>
        <View style={styles.profileHeader}>
          <View style={styles.avatar}>
            {user?.photo ? (
              <Image source={{ uri: `data:image/jpeg;base64,${user.photo}` }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.avatarIcon}>👤</Text>
            )}
          </View>
          <Text style={styles.name}>{user?.name || 'משתמש'}</Text>
          <Text style={styles.email}>{user?.email || ''}</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>🛡️ {reportCount} דיווחים</Text>
          </View>
        </View>

        <View style={styles.content}>
          <View style={styles.card}>
            <View style={styles.cardRow}>
              <View style={styles.radiusBadge}>
                <Text style={styles.radiusBadgeText}>{radius} ק"מ</Text>
              </View>
              <Text style={styles.cardTitle}>📍 רדיוס ההתראה</Text>
            </View>
            <View style={styles.sliderRow}>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => (
                <TouchableOpacity key={n} onPress={() => updateRadius(n)}
                  style={[styles.sliderDot, n <= radius && styles.sliderDotActive]} />
              ))}
            </View>
          </View>

          {[
            { label: '🔔 התראות אירועים', val: notifs, set: setNotifs, real: toggleNotifs },
            { label: '📍 שיתוף המיקום שלי', val: location, set: setLocation, real: toggleLocationSharing },
            { label: '🌙 מצב שקט לילי', val: silent, set: setSilent, real: toggleSilent },
          ].map((t, i) => (
            <View key={i} style={styles.toggleRow}>
              <TouchableOpacity
                onPress={() => t.real ? t.real() : t.set(!t.val)}
                style={[styles.toggle, t.val ? styles.toggleOn : styles.toggleOff]}>
                <View style={[styles.toggleThumb, t.val ? styles.thumbOn : styles.thumbOff]} />
              </TouchableOpacity>
              <Text style={styles.toggleLabel}>{t.label}</Text>
            </View>
          ))}

          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Text style={styles.logoutText}>התנתקות</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <View style={styles.bottomNav}>
        <TouchableOpacity style={[styles.bnItem, styles.bnActive]}>
          <Text style={styles.bnIcon}>👤</Text><Text style={[styles.bnLabel, styles.bnLabelActive]}>פרופיל</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.bnItem} onPress={() => router.push('/history' as any)}>
          <Text style={styles.bnIcon}>📊</Text><Text style={styles.bnLabel}>היסטוריה</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.bnItem} onPress={() => router.push('/map' as any)}>
          <Text style={styles.bnIcon}>🗺️</Text><Text style={styles.bnLabel}>מפה</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.bnItem} onPress={() => router.push('/notifications' as any)}>
          <Text style={styles.bnIcon}>🔔</Text><Text style={styles.bnLabel}>התראות</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0E1A' },
  profileHeader: { backgroundColor: 'rgba(239,68,68,0.1)', padding: 24,
    paddingTop: 50, alignItems: 'center', gap: 8 },
  avatar: { width: 70, height: 70, borderRadius: 35, backgroundColor: '#EF4444',
    justifyContent: 'center', alignItems: 'center', borderWidth: 3,
    borderColor: 'rgba(239,68,68,0.5)', overflow: 'hidden' },
  avatarImage: { width: '100%', height: '100%' },
  avatarIcon: { fontSize: 30 },
  name: { color: '#F9FAFB', fontSize: 18, fontWeight: '900' },
  email: { color: '#9CA3AF', fontSize: 12 },
  badge: { backgroundColor: '#EF4444', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 4 },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  content: { padding: 16, gap: 10 },
  card: { backgroundColor: '#111827', borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: '#1F2937' },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  cardTitle: { color: '#F9FAFB', fontSize: 13 },
  radiusBadge: { backgroundColor: '#3B82F6', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3 },
  radiusBadgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  sliderRow: { flexDirection: 'row', gap: 6, justifyContent: 'center' },
  sliderDot: { width: 20, height: 6, borderRadius: 3, backgroundColor: '#1F2937' },
  sliderDotActive: { backgroundColor: '#EF4444' },
  toggleRow: { backgroundColor: '#111827', borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: '#1F2937', flexDirection: 'row',
    justifyContent: 'space-between', alignItems: 'center' },
  toggleLabel: { color: '#F9FAFB', fontSize: 13 },
  toggle: { width: 40, height: 22, borderRadius: 11, justifyContent: 'center', padding: 2 },
  toggleOn: { backgroundColor: '#EF4444' },
  toggleOff: { backgroundColor: '#1F2937' },
  toggleThumb: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#fff' },
  thumbOn: { alignSelf: 'flex-end' },
  thumbOff: { alignSelf: 'flex-start' },
  logoutBtn: { borderWidth: 1.5, borderColor: 'rgba(239,68,68,0.4)', borderRadius: 12,
    padding: 14, alignItems: 'center', marginTop: 6 },
  logoutText: { color: '#EF4444', fontWeight: '700', fontSize: 14 },
  bottomNav: { flexDirection: 'row', backgroundColor: '#111827',
    borderTopWidth: 1, borderTopColor: '#1F2937', paddingVertical: 8 },
  bnItem: { flex: 1, alignItems: 'center', gap: 2 },
  bnActive: {},
  bnIcon: { fontSize: 18 },
  bnLabel: { color: '#6B7280', fontSize: 9 },
  bnLabelActive: { color: '#EF4444', fontWeight: '700' },
});