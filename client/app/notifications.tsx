import { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity,
  StyleSheet, ScrollView, ActivityIndicator
} from 'react-native';
import { useRouter } from 'expo-router';
import axios from 'axios';
import * as Location from 'expo-location';
import { useAuth } from '../src/AuthContext';
import { getDistanceKm, formatDistance, timeAgo } from '../src/utils';

import { API } from '../src/config';

const typeIcons: any = {
  'שריפה': '🔥',
  'תאונה': '🚗',
  'סכנה': '⚠️',
  'תשתית': '🏚️',
  'חירום': '🆘',
  'אחר': '📢',
};

export default function NotificationsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [nearby, setNearby] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [location, setLocation] = useState<any>(null);

  useEffect(() => {
    if (user) loadNearbyIncidents();
    else setLoading(false);
  }, [user?.id]);

  const loadNearbyIncidents = async () => {
    setLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      let coords: any = null;
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({});
        coords = loc.coords;
        setLocation(coords);
      }

      const res = await axios.get(`${API}/Incidents`);
      const radius = user?.radius || 5;

      const relevant = res.data
        .filter((i: any) => i.userId !== user!.id)
        .filter((i: any) => i.status !== 'נסגר')
        .filter((i: any) => {
          if (!coords) return true;
          return getDistanceKm(coords.latitude, coords.longitude, i.lat, i.lng) <= radius;
        })
        .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      setNearby(relevant);
    } catch (err) {
      setNearby([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={loadNearbyIncidents}>
          <Text style={styles.markAll}>🔄 רענן</Text>
        </TouchableOpacity>
        <Text style={styles.title}>התראות באזור שלי</Text>
      </View>

      {loading ? (
        <ActivityIndicator color="#EF4444" style={{ marginTop: 40 }} />
      ) : (
        <ScrollView style={styles.list}>
          {nearby.length === 0 && (
            <Text style={styles.emptyText}>אין אירועים פעילים בסביבתך כרגע</Text>
          )}
          {nearby.map(inc => (
            <TouchableOpacity key={inc.id}
              onPress={() => router.push({ pathname: '/incidentDetails', params: { id: inc.id } } as any)}
              style={styles.card}>
              <View style={styles.iconWrap}>
                <Text style={styles.icon}>{typeIcons[inc.type] || '🔔'}</Text>
              </View>
              <View style={styles.cardContent}>
                <Text style={styles.cardTitle}>{inc.type}</Text>
                <Text style={styles.cardSub} numberOfLines={1}>{inc.description || ''}</Text>
              </View>
              <View style={styles.cardRight}>
                <Text style={styles.time}>{timeAgo(inc.createdAt)}</Text>
                {location && (
                  <Text style={styles.distance}>
                    📍 {formatDistance(getDistanceKm(location.latitude, location.longitude, inc.lat, inc.lng))}
                  </Text>
                )}
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.bnItem} onPress={() => router.push('/profile' as any)}>
          <Text style={styles.bnIcon}>👤</Text><Text style={styles.bnLabel}>פרופיל</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.bnItem} onPress={() => router.push('/history' as any)}>
          <Text style={styles.bnIcon}>📊</Text><Text style={styles.bnLabel}>היסטוריה</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.bnItem} onPress={() => router.push('/map' as any)}>
          <Text style={styles.bnIcon}>🗺️</Text><Text style={styles.bnLabel}>מפה</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.bnItem, styles.bnActive]}>
          <Text style={styles.bnIcon}>🔔</Text><Text style={[styles.bnLabel, styles.bnLabelActive]}>התראות</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0E1A' },
  header: { flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', padding: 16, paddingTop: 40 },
  title: { color: '#F9FAFB', fontWeight: '900', fontSize: 18 },
  markAll: { color: '#EF4444', fontSize: 12 },
  list: { flex: 1, padding: 12 },
  emptyText: { color: '#6B7280', textAlign: 'center', marginTop: 30, fontSize: 12 },
  card: { borderRadius: 14, padding: 14, marginBottom: 10,
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#111827', borderWidth: 1, borderColor: '#1F2937' },
  iconWrap: { width: 38, height: 38, borderRadius: 12,
    backgroundColor: '#0A0E1A', justifyContent: 'center', alignItems: 'center' },
  icon: { fontSize: 18 },
  cardContent: { flex: 1 },
  cardTitle: { color: '#F9FAFB', fontWeight: '700', fontSize: 13, textAlign: 'right' },
  cardSub: { color: '#9CA3AF', fontSize: 11, textAlign: 'right', marginTop: 2 },
  cardRight: { alignItems: 'flex-end', gap: 2 },
  time: { color: '#6B7280', fontSize: 10 },
  distance: { color: '#3B82F6', fontSize: 10, fontWeight: '700' },
  bottomNav: { flexDirection: 'row', backgroundColor: '#111827',
    borderTopWidth: 1, borderTopColor: '#1F2937', paddingVertical: 8 },
  bnItem: { flex: 1, alignItems: 'center', gap: 2 },
  bnActive: {},
  bnIcon: { fontSize: 18 },
  bnLabel: { color: '#6B7280', fontSize: 9 },
  bnLabelActive: { color: '#EF4444', fontWeight: '700' },
});