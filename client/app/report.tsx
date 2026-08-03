import { useState } from 'react';
import {
  View, Text, TouchableOpacity,
  StyleSheet, Alert, ScrollView, TextInput, Image
} from 'react-native';
import { useRouter } from 'expo-router';
import axios from 'axios';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../src/AuthContext';

import { API } from '../src/config';

const types = [
  { icon: '🔥', label: 'שריפה', color: '#EF4444' },
  { icon: '🚗', label: 'תאונה', color: '#F97316' },
  { icon: '⚠️', label: 'סכנה', color: '#FBBF24' },
  { icon: '🏚️', label: 'תשתית', color: '#8B5CF6' },
  { icon: '🆘', label: 'חירום', color: '#EF4444' },
  { icon: '📢', label: 'אחר', color: '#6B7280' },
];

export default function ReportScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [selected, setSelected] = useState(0);
  const [desc, setDesc] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [location, setLocation] = useState<any>(null);

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('שגיאה', 'לא ניתנה הרשאת מצלמה');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.5,
      base64: true,
    });
    if (!result.canceled) {
      setImage(result.assets[0].uri);
      setImageBase64(result.assets[0].base64 ?? null);
    }
  };

  const getLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return null;
    const loc = await Location.getCurrentPositionAsync({});
    setLocation(loc.coords);
    return loc.coords;
  };

  const handleSend = async () => {
    if (!desc) {
      Alert.alert('שגיאה', 'יש להוסיף תיאור');
      return;
    }
    if (!user) {
      Alert.alert('שגיאה', 'יש להתחבר מחדש');
      router.push('/' as any);
      return;
    }
    try {
      const coords = await getLocation();
      await axios.post(`${API}/Incidents`, {
        type: types[selected].label,
        description: desc,
        photo: imageBase64,
        lat: coords?.latitude || 32.08,
        lng: coords?.longitude || 34.78,
        userId: user.id,
        isActive: true
      });
      Alert.alert('✅ הצלחה', 'הדיווח נשלח!');
      router.push('/map' as any);
    } catch (err) {
      Alert.alert('שגיאה', 'שגיאה בשליחה');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity onPress={() => router.push('/map' as any)} style={styles.backBtn}>
        <Text style={styles.backText}>→ חזרה</Text>
      </TouchableOpacity>

      <Text style={styles.title}>דווח על אירוע</Text>

      <Text style={styles.label}>סוג האירוע</Text>
      <View style={styles.grid}>
        {types.map((t, i) => (
          <TouchableOpacity key={i} onPress={() => setSelected(i)}
            style={[styles.typeCard,
              selected === i && { borderColor: t.color, backgroundColor: t.color + '22' }]}>
            <Text style={styles.typeIcon}>{t.icon}</Text>
            <Text style={[styles.typeLabel, selected === i && { color: t.color }]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.camBox} onPress={takePhoto}>
        {image ? (
          <Image source={{ uri: image }} style={styles.camImage} />
        ) : (
          <>
            <Text style={styles.camIcon}>📷</Text>
            <Text style={styles.camText}>צלם תמונה של האירוע</Text>
          </>
        )}
      </TouchableOpacity>

      <TextInput
        style={styles.input}
        placeholder="תאר את האירוע בפירוט..."
        placeholderTextColor="#6B7280"
        value={desc}
        onChangeText={setDesc}
        multiline
        numberOfLines={4}
        textAlign="right"
      />

      <View style={styles.locRow}>
        <Text style={styles.locBadge}>✓ נקבע אוטומטית</Text>
        <Text style={styles.locText}>
          📍 {location
            ? `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`
            : 'המיקום הנוכחי שלך'}
        </Text>
      </View>

      <TouchableOpacity style={styles.btnRed} onPress={handleSend}>
        <Text style={styles.btnText}>🚨 שלח דיווח מיד</Text>
      </TouchableOpacity>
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
  label: { color: '#9CA3AF', fontSize: 12, textAlign: 'right', marginBottom: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  typeCard: { width: '30%', backgroundColor: '#111827', borderWidth: 1.5,
    borderColor: '#1F2937', borderRadius: 12, padding: 10,
    alignItems: 'center', gap: 4 },
  typeIcon: { fontSize: 22 },
  typeLabel: { color: '#9CA3AF', fontSize: 10, fontWeight: '700' },
  camBox: { backgroundColor: '#111827', borderWidth: 1.5, borderColor: '#1F2937',
    borderStyle: 'dashed', borderRadius: 14, height: 120,
    justifyContent: 'center', alignItems: 'center',
    gap: 6, marginBottom: 14, overflow: 'hidden' },
  camImage: { width: '100%', height: '100%', borderRadius: 14 },
  camIcon: { fontSize: 28 },
  camText: { color: '#6B7280', fontSize: 11 },
  input: { backgroundColor: '#111827', borderWidth: 1, borderColor: '#1F2937',
    borderRadius: 12, padding: 14, color: '#F9FAFB',
    fontSize: 13, marginBottom: 12, textAlignVertical: 'top' },
  locRow: { backgroundColor: '#111827', borderWidth: 1, borderColor: '#1F2937',
    borderRadius: 12, padding: 12, flexDirection: 'row',
    justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  locBadge: { backgroundColor: '#22C55E', color: '#fff',
    borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2,
    fontSize: 10, fontWeight: '700' },
  locText: { color: '#F9FAFB', fontSize: 11, flex: 1, textAlign: 'right' },
  btnRed: { backgroundColor: '#EF4444', borderRadius: 13, padding: 16,
    alignItems: 'center', elevation: 5 },
  btnText: { color: '#fff', fontWeight: '900', fontSize: 15 },
});