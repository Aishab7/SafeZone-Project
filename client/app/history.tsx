import { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity,
  StyleSheet, ScrollView, ActivityIndicator
} from 'react-native';
import { useRouter } from 'expo-router';
import axios from 'axios';
import * as Location from 'expo-location';
import { useAuth } from '../src/AuthContext';
import { getDistanceKm, timeAgo, parseUtcDate } from '../src/utils';

import { API } from '../src/config';
const typeIcons: any = {
  'שריפה': '🔥', 'תאונה': '🚗', 'סכנה': '⚠️',
  'תשתית': '🏚️', 'חירום': '🆘', 'אחר': '📢',
};

const days = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];

export default function HistoryScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [incidents, setIncidents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [areaLabel, setAreaLabel] = useState('האזור שלי');

  useEffect(() => {
    fetchAreaIncidents();
  }, []);

  const fetchAreaIncidents = async () => {
    setLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      let coords: any = null;
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({});
        coords = loc.coords;
        const geo = await Location.reverseGeocodeAsync({
          latitude: coords.latitude,
          longitude: coords.longitude,
        });
        if (geo[0]) setAreaLabel(geo[0].city || geo[0].region || 'האזור שלי');
      }

      const res = await axios.get(`${API}/Incidents`);
      const radius = user?.radius || 5;

      const areaIncidents = coords
        ? res.data.filter((i: any) =>
            getDistanceKm(coords.latitude, coords.longitude, i.lat, i.lng) <= radius)
        : res.data;

      setIncidents(areaIncidents);
    } catch (err) {
      setIncidents([]);
    } finally {
      setLoading(false);
    }
  };

  const now = new Date();
  const startOfDay = new Date(now); startOfDay.setHours(0, 0, 0, 0);
  const startOfWeek = new Date(now); startOfWeek.setDate(now.getDate() - 7);
  const startOfMonth = new Date(now); startOfMonth.setDate(now.getDate() - 30);

  const countSince = (since: Date) =>
    incidents.filter(i => parseUtcDate(i.createdAt) >= since).length;

  const todayCount = countSince(startOfDay);
  const weekCount = countSince(startOfWeek);
  const monthCount = countSince(startOfMonth);

  const bars = Array.from({ length: 7 }, (_, i) => {
    const dayStart = new Date(now); dayStart.setDate(now.getDate() - (6 - i)); dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart); dayEnd.setHours(23, 59, 59, 999);
    return incidents.filter(inc => {
      const d = parseUtcDate(inc.createdAt);
      return d >= dayStart && d <= dayEnd;
    }).length;
  });
  const maxBar = Math.max(...bars, 1);

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scroll}>
        <Text style={styles.title}>סטטיסטיקות — {areaLabel}</Text>

        {loading ? (
          <ActivityIndicator color="#EF4444" style={{ marginTop: 40 }} />
        ) : (
          <>
            <View style={styles.statsGrid}>
              <View style={styles.statCard}>
                <Text style={[styles.statNum, { color: '#EF4444' }]}>{monthCount}</Text>
                <Text style={styles.statLabel}>החודש</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={[styles.statNum, { color: '#F97316' }]}>{weekCount}</Text>
                <Text style={styles.statLabel}>השבוע</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={[styles.statNum, { color: '#FBBF24' }]}>{todayCount}</Text>
                <Text style={styles.statLabel}>היום</Text>
              </View>
            </View>

            <View style={styles.chartCard}>
              <Text style={styles.chartTitle}>אירועים באזור — 7 ימים אחרונים</Text>
              <View style={styles.bars}>
                {bars.map((b, i) => {
                  const dayIdx = new Date(now.getTime() - (6 - i) * 86400000).getDay();
                  return (
                    <View key={i} style={styles.barCol}>
                      <View style={[styles.bar, { height: (b / maxBar) * 80 || 2 }]} />
                      <Text style={styles.barDay}>{days[dayIdx]}</Text>
                    </View>
                  );
                })}
              </View>
            </View>

            <Text style={styles.listTitle}>אירועים אחרונים באזור</Text>
            {incidents.length === 0 && (
              <Text style={styles.emptyText}>אין אירועים באזור שלך</Text>
            )}
            {incidents.slice(0, 20).map(inc => (
              <TouchableOpacity key={inc.id}
                onPress={() => router.push({ pathname: '/incidentDetails', params: { id: inc.id } } as any)}
                style={styles.incCard}>
                <View style={styles.incLeft}>
                  <Text style={styles.incTime}>{timeAgo(inc.createdAt)}</Text>
                </View>
                <View style={styles.incRight}>
                  <Text style={styles.incType}>{typeIcons[inc.type] || '📢'} {inc.type}</Text>
                  <Text style={styles.incReporter}>{inc.user?.name || 'משתמש'}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </>
        )}
      </ScrollView>

      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.bnItem} onPress={() => router.push('/profile' as any)}>
          <Text style={styles.bnIcon}>👤</Text><Text style={styles.bnLabel}>פרופיל</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.bnItem, styles.bnActive]}>
          <Text style={styles.bnIcon}>📊</Text><Text style={[styles.bnLabel, styles.bnLabelActive]}>היסטוריה</Text>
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
  scroll: { flex: 1, padding: 16 },
  title: { color: '#F9FAFB', fontSize: 20, fontWeight: '900',
    textAlign: 'right', marginTop: 40, marginBottom: 16 },
  emptyText: { color: '#6B7280', textAlign: 'center', marginTop: 10, fontSize: 12 },
  statsGrid: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  statCard: { flex: 1, backgroundColor: '#111827', borderRadius: 12,
    padding: 12, alignItems: 'center', borderWidth: 1, borderColor: '#1F2937' },
  statNum: { fontSize: 24, fontWeight: '900' },
  statLabel: { color: '#9CA3AF', fontSize: 10, marginTop: 2 },
  chartCard: { backgroundColor: '#111827', borderRadius: 16, padding: 14,
    borderWidth: 1, borderColor: '#1F2937', marginBottom: 16 },
  chartTitle: { color: '#9CA3AF', fontSize: 11, textAlign: 'right', marginBottom: 12 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 100 },
  barCol: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
  bar: { width: '100%', backgroundColor: '#EF4444', borderRadius: 4, minHeight: 2 },
  barDay: { color: '#6B7280', fontSize: 9 },
  listTitle: { color: '#9CA3AF', fontSize: 12, textAlign: 'right', marginBottom: 10 },
  incCard: { backgroundColor: '#111827', borderRadius: 14, padding: 12,
    borderWidth: 1, borderColor: '#1F2937', marginBottom: 8,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  incLeft: { alignItems: 'flex-end', gap: 4 },
  incTime: { color: '#6B7280', fontSize: 9 },
  incRight: { alignItems: 'flex-end' },
  incType: { color: '#F9FAFB', fontSize: 12, fontWeight: '700' },
  incReporter: { color: '#9CA3AF', fontSize: 10 },
  bottomNav: { flexDirection: 'row', backgroundColor: '#111827',
    borderTopWidth: 1, borderTopColor: '#1F2937', paddingVertical: 8 },
  bnItem: { flex: 1, alignItems: 'center', gap: 2 },
  bnActive: {},
  bnIcon: { fontSize: 18 },
  bnLabel: { color: '#6B7280', fontSize: 9 },
  bnLabelActive: { color: '#EF4444', fontWeight: '700' },
});