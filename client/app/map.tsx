import { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity,
  StyleSheet, ScrollView, Alert
} from 'react-native';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import axios from 'axios';
import MapView, { Marker } from 'react-native-maps';

import { API } from '../src/config';
import { getDistanceKm, formatDistance, timeAgo } from '../src/utils';

const typeIcons: any = {
  'שריפה': { icon: '🔥', color: '#EF4444' },
  'תאונה': { icon: '🚗', color: '#F97316' },
  'סכנה': { icon: '⚠️', color: '#FBBF24' },
  'תשתית': { icon: '🏚️', color: '#8B5CF6' },
  'חירום': { icon: '🆘', color: '#EF4444' },
  'אחר': { icon: '📢', color: '#6B7280' },
};

const statusColors: any = {
  'ממתין לטיפול': '#F97316',
  'בטיפול': '#3B82F6',
  'טופל': '#22C55E',
  'נסגר': '#6B7280',
};

export default function MapScreen() {
  const router = useRouter();
  const mapRef = useRef<MapView>(null);
  const [filter, setFilter] = useState('הכל');
  const [location, setLocation] = useState<any>(null);
  const [address, setAddress] = useState('מאתר מיקום...');
  const [incidents, setIncidents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const filters = ['הכל', 'שריפה', 'תאונה', 'סכנה'];

  useEffect(() => {
    getLocation();
    fetchIncidents();
  }, []);

  const getLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const loc = await Location.getCurrentPositionAsync({});
      setLocation(loc.coords);
      mapRef.current?.animateToRegion({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      }, 800);
      const geo = await Location.reverseGeocodeAsync({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude
      });
      if (geo[0]) setAddress(`${geo[0].street || ''} ${geo[0].city || ''}`);
    } catch (err) {
      setAddress('לא ניתן לאתר מיקום');
    }
  };

  const fetchIncidents = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/Incidents`);
      setIncidents(res.data);
    } catch (err) {
      Alert.alert('שגיאה', 'לא ניתן לטעון אירועים מהשרת');
    } finally {
      setLoading(false);
    }
  };

  const filtered = (filter === 'הכל'
    ? incidents
    : incidents.filter(i => i.type === filter)
  ).filter(i => i.status !== 'נסגר');

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/profile' as any)}>
          <View style={styles.avatar}><Text>👤</Text></View>
        </TouchableOpacity>
        <Text style={styles.logo}>🛡️ SafeZone</Text>
        <TouchableOpacity onPress={() => router.push('/notifications' as any)}>
          <View style={styles.iconBtn}><Text>🔔</Text></View>
        </TouchableOpacity>
      </View>

      <View style={styles.locBar}>
        <Text style={styles.locText}>📍 {address}</Text>
        <TouchableOpacity onPress={() => { getLocation(); fetchIncidents(); }}>
          <Text style={styles.locRefresh}>🔄</Text>
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
        {filters.map(f => (
          <TouchableOpacity key={f} onPress={() => setFilter(f)}
            style={[styles.filterBtn, filter === f && styles.filterBtnActive]}>
            <Text style={styles.filterText}>{f}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.map}>
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFillObject}
          initialRegion={{
            latitude: location?.latitude || 32.08,
            longitude: location?.longitude || 34.78,
            latitudeDelta: 0.05,
            longitudeDelta: 0.05,
          }}
          showsUserLocation={!!location}
          showsMyLocationButton
        >
          {filtered.map(inc => {
            const t = typeIcons[inc.type] || typeIcons['אחר'];
            return (
              <Marker
                key={inc.id}
                coordinate={{ latitude: inc.lat, longitude: inc.lng }}
                title={inc.type}
                description={inc.description}
                pinColor={t.color}
                onPress={() =>
                  router.push({ pathname: '/incidentDetails', params: { id: inc.id } } as any)
                }
              />
            );
          })}
        </MapView>
        {loading && (
          <View style={styles.mapLoadingBadge}>
            <Text style={styles.mapSub}>טוען אירועים...</Text>
          </View>
        )}
      </View>

      <ScrollView style={styles.incidentList}>
        {filtered.length === 0 && !loading && (
          <Text style={styles.emptyText}>אין אירועים להצגה</Text>
        )}
        {filtered.map(inc => {
          const t = typeIcons[inc.type] || typeIcons['אחר'];
          return (
            <TouchableOpacity key={inc.id}
              onPress={() => router.push({ pathname: '/incidentDetails', params: { id: inc.id } } as any)}
              style={styles.incRow}>
              <View style={[styles.incIconWrap, { backgroundColor: t.color + '22', borderColor: t.color }]}>
                <Text style={styles.incIcon}>{t.icon}</Text>
              </View>
              <View style={styles.incInfo}>
                <Text style={styles.incType}>{inc.type}</Text>
                <Text style={styles.incDesc} numberOfLines={1}>{inc.description}</Text>
                <View style={[styles.statusPill, { backgroundColor: (statusColors[inc.status] || '#6B7280') + '22' }]}>
                  <Text style={[styles.statusPillText, { color: statusColors[inc.status] || '#6B7280' }]}>
                    ● {inc.status || 'ממתין לטיפול'}
                  </Text>
                </View>
              </View>
              <View style={styles.incRight}>
                <Text style={styles.incTime}>{timeAgo(inc.createdAt)}</Text>
                {location && (
                  <Text style={styles.incDistance}>
                    📍 {formatDistance(getDistanceKm(location.latitude, location.longitude, inc.lat, inc.lng))}
                  </Text>
                )}
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <TouchableOpacity style={styles.sosBtn} onPress={() => router.push('/report' as any)}>
        <Text style={styles.sosBtnText}>🚨 דווח על אירוע</Text>
      </TouchableOpacity>

      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.bnItem} onPress={() => router.push('/profile' as any)}>
          <Text style={styles.bnIcon}>👤</Text><Text style={styles.bnLabel}>פרופיל</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.bnItem} onPress={() => router.push('/history' as any)}>
          <Text style={styles.bnIcon}>📊</Text><Text style={styles.bnLabel}>היסטוריה</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.bnItem}>
          <Text style={styles.bnIcon}>🗺️</Text><Text style={[styles.bnLabel, styles.bnLabelActive]}>מפה</Text>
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
  header: { flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', padding: 16, paddingTop: 40 },
  logo: { color: '#F9FAFB', fontWeight: '900', fontSize: 16 },
  avatar: { width: 34, height: 34, borderRadius: 17,
    backgroundColor: '#EF4444', justifyContent: 'center', alignItems: 'center' },
  iconBtn: { width: 34, height: 34, borderRadius: 10,
    backgroundColor: '#111827', justifyContent: 'center', alignItems: 'center' },
  locBar: { backgroundColor: '#111827', marginHorizontal: 12, borderRadius: 10,
    padding: 10, flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', borderWidth: 1, borderColor: '#1F2937', marginBottom: 8 },
  locText: { color: '#9CA3AF', fontSize: 11, flex: 1 },
  locRefresh: { fontSize: 16 },
  filterRow: { paddingHorizontal: 12, marginBottom: 8, maxHeight: 40 },
  filterBtn: { backgroundColor: '#111827', borderWidth: 1, borderColor: '#1F2937',
    borderRadius: 99, paddingHorizontal: 14, paddingVertical: 4, marginRight: 8 },
  filterBtnActive: { backgroundColor: '#EF4444', borderColor: '#EF4444' },
  filterText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  map: { height: 260, backgroundColor: '#0D1B2A', margin: 12, borderRadius: 16,
    justifyContent: 'center', alignItems: 'center', borderWidth: 1,
    borderColor: '#1F2937', position: 'relative', overflow: 'hidden' },
  mapLoadingBadge: { position: 'absolute', top: 10, left: 10,
    backgroundColor: 'rgba(17,24,39,0.85)', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  mapText: { fontSize: 40 },
  mapSub: { color: '#6B7280', fontSize: 12, marginTop: 6 },
  userDotWrap: { position: 'absolute', bottom: 14, right: 14,
    justifyContent: 'center', alignItems: 'center' },
  userRing: { position: 'absolute', width: 30, height: 30, borderRadius: 15,
    backgroundColor: 'rgba(59,130,246,0.2)' },
  userDot: { width: 10, height: 10, borderRadius: 5,
    backgroundColor: '#3B82F6', borderWidth: 2, borderColor: '#fff' },
  incidentList: { flex: 1, paddingHorizontal: 12 },
  emptyText: { color: '#6B7280', textAlign: 'center', marginTop: 20, fontSize: 12 },
  incRow: { backgroundColor: '#111827', borderRadius: 12, padding: 10,
    marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 10,
    borderWidth: 1, borderColor: '#1F2937' },
  incIconWrap: { width: 36, height: 36, borderRadius: 18,
    justifyContent: 'center', alignItems: 'center', borderWidth: 1.5 },
  incIcon: { fontSize: 16 },
  incInfo: { flex: 1 },
  incType: { color: '#F9FAFB', fontSize: 12, fontWeight: '700', textAlign: 'right' },
  incDesc: { color: '#9CA3AF', fontSize: 10, textAlign: 'right', marginTop: 2 },
  statusPill: { alignSelf: 'flex-end', borderRadius: 99,
    paddingHorizontal: 8, paddingVertical: 2, marginTop: 4 },
  statusPillText: { fontSize: 9, fontWeight: '700' },
  incRight: { alignItems: 'flex-end', gap: 2 },
  incTime: { color: '#6B7280', fontSize: 9 },
  incDistance: { color: '#3B82F6', fontSize: 10, fontWeight: '700' },
  sosBtn: { marginHorizontal: 12, marginVertical: 8, backgroundColor: '#EF4444',
    borderRadius: 14, padding: 16, alignItems: 'center', elevation: 6 },
  sosBtnText: { color: '#fff', fontWeight: '900', fontSize: 16 },
  bottomNav: { flexDirection: 'row', backgroundColor: '#111827',
    borderTopWidth: 1, borderTopColor: '#1F2937', paddingVertical: 8 },
  bnItem: { flex: 1, alignItems: 'center', gap: 2 },
  bnIcon: { fontSize: 18 },
  bnLabel: { color: '#6B7280', fontSize: 9 },
  bnLabelActive: { color: '#EF4444', fontWeight: '700' },
});