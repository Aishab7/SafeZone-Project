import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, ScrollView, Image
} from 'react-native';
import { useRouter } from 'expo-router';
import axios from 'axios';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { SafeAreaView } from 'react-native-safe-area-context';
import { isValidEmail } from '../src/utils';

import { API } from '../src/config';

export default function RegisterScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string; confirm?: string }>({});

  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [avatarBase64, setAvatarBase64] = useState<string | null>(null);
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locationLabel, setLocationLabel] = useState('בחר את אזור מגוריך');

  const pickAvatar = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('שגיאה', 'לא ניתנה הרשאת גישה לתמונות');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
      base64: true,
    });
    if (!result.canceled) {
      setAvatarUri(result.assets[0].uri);
      setAvatarBase64(result.assets[0].base64 ?? null);
    }
  };

  const pickLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('שגיאה', 'לא ניתנה הרשאת מיקום');
      return;
    }
    try {
      const loc = await Location.getCurrentPositionAsync({});
      setCoords({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
      const geo = await Location.reverseGeocodeAsync({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      });
      if (geo[0]) {
        setLocationLabel(`${geo[0].street || ''} ${geo[0].city || geo[0].region || ''}`.trim() || 'המיקום נשמר');
      } else {
        setLocationLabel('המיקום נשמר ✓');
      }
    } catch (err) {
      Alert.alert('שגיאה', 'לא ניתן לאתר את המיקום');
    }
  };

  const validate = () => {
    const newErrors: typeof errors = {};
    if (!name.trim()) newErrors.name = 'יש להזין שם מלא';
    if (!email.trim()) newErrors.email = 'יש להזין אימייל';
    else if (!isValidEmail(email)) newErrors.email = 'כתובת אימייל לא תקינה';
    if (!password) newErrors.password = 'יש להזין סיסמה';
    else if (password.length < 4) newErrors.password = 'הסיסמה חייבת להכיל לפחות 4 תווים';
    if (confirm !== password) newErrors.confirm = 'הסיסמאות אינן תואמות';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      await axios.post(`${API}/Users/register`, {
        name: name.trim(),
        email: email.trim(),
        phone,
        password,
        radius: 5,
        photo: avatarBase64,
        lat: coords?.latitude ?? null,
        lng: coords?.longitude ?? null,
      });
      Alert.alert('✅ הצלחה', 'החשבון נוצר בהצלחה!');
      router.push('/' as any);
    } catch (err: any) {
      const serverMsg = err.response?.data;
      Alert.alert('שגיאה', typeof serverMsg === 'string' ? serverMsg : 'האימייל כבר קיים');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity onPress={() => router.push('/' as any)} style={styles.backBtn}>
        <Text style={styles.backText}>→ חזרה</Text>
      </TouchableOpacity>

      <Text style={styles.title}>יצירת חשבון חדש</Text>

      <TouchableOpacity style={styles.avatarWrap} onPress={pickAvatar}>
        {avatarUri ? (
          <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
        ) : (
          <Text style={styles.avatarIcon}>📷</Text>
        )}
        <Text style={styles.avatarText}>
          {avatarUri ? 'שנה תמונת פרופיל' : 'הוסף תמונת פרופיל'}
        </Text>
      </TouchableOpacity>

      <TextInput style={[styles.input, errors.name && styles.inputError]} placeholder="שם מלא"
        placeholderTextColor="#6B7280" value={name}
        onChangeText={(v) => { setName(v); if (errors.name) setErrors(e => ({ ...e, name: undefined })); }}
        textAlign="right" />
      {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}

      <TextInput style={[styles.input, errors.email && styles.inputError]} placeholder="אימייל"
        placeholderTextColor="#6B7280" value={email}
        onChangeText={(v) => { setEmail(v); if (errors.email) setErrors(e => ({ ...e, email: undefined })); }}
        keyboardType="email-address"
        autoCapitalize="none" textAlign="right" />
      {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}

      <TextInput style={styles.input} placeholder="מספר טלפון"
        placeholderTextColor="#6B7280" value={phone}
        onChangeText={setPhone} keyboardType="phone-pad" textAlign="right" />

      <TextInput style={[styles.input, errors.password && styles.inputError]} placeholder="סיסמה"
        placeholderTextColor="#6B7280" value={password}
        onChangeText={(v) => { setPassword(v); if (errors.password) setErrors(e => ({ ...e, password: undefined })); }}
        secureTextEntry textAlign="right" />
      {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}

      <TextInput style={[styles.input, errors.confirm && styles.inputError]} placeholder="אימות סיסמה"
        placeholderTextColor="#6B7280" value={confirm}
        onChangeText={(v) => { setConfirm(v); if (errors.confirm) setErrors(e => ({ ...e, confirm: undefined })); }}
        secureTextEntry textAlign="right" />
      {errors.confirm && <Text style={styles.errorText}>{errors.confirm}</Text>}

      <TouchableOpacity style={styles.locationRow} onPress={pickLocation}>
        <Text style={styles.locationIcon}>📍</Text>
        <Text style={[styles.locationText, coords && styles.locationTextActive]}>
          {locationLabel}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity style={[styles.btnRed, loading && { opacity: 0.7 }]} onPress={handleRegister} disabled={loading}>
        <Text style={styles.btnText}>{loading ? 'יוצר חשבון...' : 'יצירת חשבון'}</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.push('/' as any)}>
        <Text style={styles.loginText}>
          יש לך כבר חשבון?{' '}
          <Text style={styles.loginLink}>התחבר</Text>
        </Text>
      </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0A0E1A' },
  container: { flex: 1, backgroundColor: '#0A0E1A' },
  content: { padding: 24, paddingBottom: 40 },
  backBtn: { marginBottom: 16 },
  backText: { color: '#EF4444', fontSize: 16 },
  title: { color: '#F9FAFB', fontSize: 22, fontWeight: '900',
    textAlign: 'right', marginBottom: 20 },
  avatarWrap: { alignItems: 'center', marginBottom: 20, gap: 6 },
  avatarIcon: { fontSize: 40, width: 80, height: 80, borderRadius: 40,
    backgroundColor: '#111827', borderWidth: 2, borderColor: '#EF4444',
    textAlign: 'center', lineHeight: 80 },
  avatarImage: { width: 80, height: 80, borderRadius: 40, borderWidth: 2, borderColor: '#EF4444' },
  avatarText: { color: '#EF4444', fontSize: 12 },
  input: { backgroundColor: '#111827', borderWidth: 1, borderColor: '#1F2937',
    borderRadius: 12, padding: 14, color: '#F9FAFB', fontSize: 14,
    marginBottom: 12, textAlign: 'right' },
  inputError: { borderColor: '#EF4444' },
  errorText: { color: '#EF4444', fontSize: 11, textAlign: 'right', marginTop: -8, marginBottom: 12, marginRight: 4 },
  locationRow: { backgroundColor: '#111827', borderWidth: 1,
    borderColor: '#1F2937', borderRadius: 12, padding: 14,
    flexDirection: 'row', justifyContent: 'flex-end',
    alignItems: 'center', gap: 8, marginBottom: 12 },
  locationIcon: { fontSize: 16 },
  locationText: { color: '#6B7280', fontSize: 14 },
  locationTextActive: { color: '#22C55E', fontWeight: '700' },
  btnRed: { backgroundColor: '#EF4444', borderRadius: 13, padding: 14,
    alignItems: 'center', marginBottom: 16, elevation: 5 },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  loginText: { color: '#6B7280', textAlign: 'center', fontSize: 13 },
  loginLink: { color: '#EF4444', fontWeight: '700' },
});