import { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity,
  StyleSheet, ScrollView, TextInput, Alert, ActivityIndicator, Image
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import axios from 'axios';
import * as Location from 'expo-location';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../src/AuthContext';

import { API } from '../src/config';
import { timeAgo, getDistanceKm } from '../src/utils';

const typeIcons: any = {
  'שריפה': '🔥', 'תאונה': '🚗', 'סכנה': '⚠️',
  'תשתית': '🏚️', 'חירום': '🆘', 'אחר': '📢',
};

const statusColors: any = {
  'ממתין לטיפול': '#F97316',
  'בטיפול': '#3B82F6',
  'טופל': '#22C55E',
  'נסגר': '#6B7280',
};

export default function IncidentDetailsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { id } = useLocalSearchParams();
  const [incident, setIncident] = useState<any>(null);
  const [placeName, setPlaceName] = useState<string | null>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (id) {
      fetchIncident();
      fetchComments();
    } else {
      setLoading(false);
    }
  }, [id]);

  const fetchIncident = async () => {
    try {
      const res = await axios.get(`${API}/Incidents/${id}`);
      setIncident(res.data);
      reverseGeocode(res.data.lat, res.data.lng);
    } catch (err) {
      Alert.alert('שגיאה', 'לא ניתן לטעון את פרטי האירוע');
    } finally {
      setLoading(false);
    }
  };

  const reverseGeocode = async (lat: number, lng: number) => {
    try {
      const results = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
      if (results.length > 0) {
        const place = results[0];
        const parts = [place.street, place.city || place.region].filter(Boolean);
        setPlaceName(parts.length > 0 ? parts.join(', ') : null);
      }
    } catch (err) {
      setPlaceName(null);
    }
  };

  const fetchComments = async () => {
    try {
      const res = await axios.get(`${API}/Comments/incident/${id}`);
      setComments(res.data);
    } catch (err) {
      setComments([]);
    }
  };

  const sendComment = async () => {
    if (!comment.trim()) return;
    if (!user) {
      Alert.alert('שגיאה', 'יש להתחבר מחדש');
      return;
    }
    setSending(true);
    try {
      await axios.post(`${API}/Comments`, {
        incidentId: Number(id),
        userId: user.id,
        text: comment,
      });
      setComment('');
      fetchComments();
    } catch (err) {
      Alert.alert('שגיאה', 'לא ניתן לשלוח תגובה');
    } finally {
      setSending(false);
    }
  };

  const [sosLoading, setSosLoading] = useState(false);

  const handleSos = async () => {
    if (!user) {
      Alert.alert('שגיאה', 'יש להתחבר מחדש');
      return;
    }
    if (!incident) return;

    setSosLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('שגיאה', 'צריך הרשאת מיקום כדי לאשר שאתה בסביבה');
        return;
      }
      const loc = await Location.getCurrentPositionAsync({});
      const distance = getDistanceKm(
        loc.coords.latitude, loc.coords.longitude,
        incident.lat, incident.lng
      );

      if (distance > 2) {
        Alert.alert(
          'רחוק מדי',
          `אתה נמצא במרחק ${distance.toFixed(1)} ק"מ מהאירוע — לא ניתן לאשר נוכחות באזור מרחק כזה`
        );
        return;
      }

      await axios.post(`${API}/Comments`, {
        incidentId: Number(id),
        userId: user.id,
        text: `🆘 ${user.name} נמצא/ת באזור וזקוק/ה לעזרה`,
      });
      fetchComments();
      Alert.alert('✅', 'בקשת העזרה שלך נשלחה ותופיע בתגובות');
    } catch (err) {
      Alert.alert('שגיאה', 'לא ניתן לאשר את המיקום כרגע');
    } finally {
      setSosLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator color="#EF4444" />
      </View>
    );
  }

  if (!incident) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center', padding: 20 }]}>
        <Text style={{ color: '#9CA3AF' }}>לא נמצא אירוע</Text>
        <TouchableOpacity onPress={() => router.push('/map' as any)} style={{ marginTop: 16 }}>
          <Text style={{ color: '#EF4444' }}>חזרה למפה</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity onPress={() => router.push('/map' as any)} style={styles.backBtn}>
        <Text style={styles.backText}>→ חזרה</Text>
      </TouchableOpacity>

      <Text style={styles.title}>פרטי האירוע</Text>

      <View style={styles.imgBox}>
        {incident.photo ? (
          <Image
            source={{ uri: `data:image/jpeg;base64,${incident.photo}` }}
            style={styles.imgPhoto}
          />
        ) : (
          <Text style={styles.imgIcon}>{typeIcons[incident.type] || '📢'}</Text>
        )}
        <View style={styles.imgBadge}>
          <Text style={styles.imgBadgeText}>{incident.type}</Text>
        </View>
        <Text style={styles.imgTime}>{timeAgo(incident.createdAt)}</Text>
      </View>

      <View style={styles.card}>
        <View style={[styles.statusBadge, { backgroundColor: (statusColors[incident.status] || '#6B7280') + '22', borderColor: statusColors[incident.status] || '#6B7280' }]}>
          <Text style={[styles.statusBadgeText, { color: statusColors[incident.status] || '#6B7280' }]}>
            ● {incident.status || 'ממתין לטיפול'}
          </Text>
        </View>
        <Text style={styles.cardTitle}>{incident.description}</Text>
        <View style={styles.cardMeta}>
          <Text style={styles.metaText}>👤 {incident.user?.name || 'משתמש'}</Text>
          <Text style={styles.metaText}>
            📍 {placeName || `${incident.lat?.toFixed(3)}, ${incident.lng?.toFixed(3)}`}
          </Text>
        </View>
      </View>

      {incident.status !== 'נסגר' && (
        <TouchableOpacity style={styles.sosBtn}
          onPress={handleSos} disabled={sosLoading}>
          <Text style={styles.sosBtnText}>
            {sosLoading ? '⏳ בודק מיקום...' : '🆘 אני באזור — צריך עזרה'}
          </Text>
        </TouchableOpacity>
      )}

      <Text style={styles.commentsTitle}>תגובות ({comments.length})</Text>
      {comments.length === 0 && (
        <Text style={styles.emptyText}>אין תגובות עדיין</Text>
      )}
      {comments.map((c, i) => (
        <View key={i} style={styles.commentCard}>
          <Text style={styles.commentUser}>{c.user?.name || 'משתמש'}: </Text>
          <Text style={styles.commentText}>{c.text}</Text>
        </View>
      ))}

      {incident.status === 'נסגר' ? (
        <View style={styles.closedNotice}>
          <Text style={styles.closedNoticeText}>🔒 האירוע נסגר — לא ניתן להוסיף תגובות נוספות</Text>
        </View>
      ) : (
        <View style={styles.commentInputRow}>
          <TouchableOpacity style={styles.sendBtn} onPress={sendComment} disabled={sending}>
            <Text style={styles.sendBtnText}>{sending ? '...' : 'שלח'}</Text>
          </TouchableOpacity>
          <TextInput
            style={styles.commentInput}
            placeholder="הוסף תגובה..."
            placeholderTextColor="#6B7280"
            value={comment}
            onChangeText={setComment}
            textAlign="right"
          />
        </View>
      )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0A0E1A' },
  container: { flex: 1, backgroundColor: '#0A0E1A' },
  content: { padding: 20, paddingBottom: 40 },
  backBtn: { marginBottom: 12 },
  backText: { color: '#EF4444', fontSize: 16 },
  title: { color: '#F9FAFB', fontSize: 20, fontWeight: '900',
    textAlign: 'right', marginBottom: 16 },
  imgBox: { backgroundColor: '#111827', borderRadius: 16, height: 150,
    justifyContent: 'center', alignItems: 'center', overflow: 'hidden',
    borderWidth: 1, borderColor: '#1F2937', marginBottom: 14, position: 'relative' },
  imgIcon: { fontSize: 60 },
  imgPhoto: { width: '100%', height: '100%' },
  imgBadge: { position: 'absolute', top: 10, right: 10,
    backgroundColor: '#EF4444', borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2 },
  imgBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  imgTime: { position: 'absolute', bottom: 10, left: 10, color: '#9CA3AF', fontSize: 10 },
  card: { backgroundColor: '#111827', borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: '#1F2937', marginBottom: 12 },
  cardTitle: { color: '#F9FAFB', fontSize: 13, textAlign: 'right' },
  statusBadge: { alignSelf: 'flex-end', borderWidth: 1, borderRadius: 99,
    paddingHorizontal: 10, paddingVertical: 3, marginBottom: 8 },
  statusBadgeText: { fontSize: 11, fontWeight: '700' },
  cardMeta: { flexDirection: 'row', justifyContent: 'flex-end', gap: 14, marginTop: 8 },
  metaText: { color: '#6B7280', fontSize: 11 },
  sosBtn: { backgroundColor: 'rgba(239,68,68,0.1)', borderWidth: 1.5,
    borderColor: 'rgba(239,68,68,0.4)', borderRadius: 12, padding: 14,
    alignItems: 'center', marginBottom: 16 },
  sosBtnText: { color: '#EF4444', fontWeight: '800', fontSize: 13 },
  commentsTitle: { color: '#9CA3AF', fontSize: 12, textAlign: 'right', marginBottom: 8 },
  emptyText: { color: '#6B7280', fontSize: 11, textAlign: 'right', marginBottom: 8 },
  commentCard: { backgroundColor: '#111827', borderRadius: 12, padding: 10,
    borderWidth: 1, borderColor: '#1F2937', marginBottom: 8, flexDirection: 'row-reverse' },
  commentUser: { color: '#EF4444', fontSize: 11, fontWeight: '700' },
  commentText: { color: '#9CA3AF', fontSize: 11 },
  commentInputRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  closedNotice: { backgroundColor: 'rgba(107,114,128,0.15)', borderWidth: 1,
    borderColor: '#374151', borderRadius: 10, padding: 12, marginTop: 8 },
  closedNoticeText: { color: '#9CA3AF', fontSize: 12, textAlign: 'center' },
  commentInput: { flex: 1, backgroundColor: '#111827', borderWidth: 1,
    borderColor: '#1F2937', borderRadius: 10, padding: 10, color: '#F9FAFB', fontSize: 12 },
  sendBtn: { backgroundColor: '#EF4444', borderRadius: 10, padding: 10, justifyContent: 'center' },
  sendBtnText: { color: '#fff', fontSize: 11, fontWeight: '700' },
});