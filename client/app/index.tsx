import { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert
} from 'react-native';
import { useRouter } from 'expo-router';
import axios from 'axios';
import * as WebBrowser from 'expo-web-browser';
import { useAuth } from '../src/AuthContext';
import { isValidEmail } from '../src/utils';

WebBrowser.maybeCompleteAuthSession();

import { API } from '../src/config';

export default function LoginScreen() {
  const router = useRouter();
  const { user, login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  useEffect(() => {
    if (user) router.replace('/map' as any);
  }, [user]);

  const validate = () => {
    const newErrors: { email?: string; password?: string } = {};
    if (!email.trim()) newErrors.email = 'יש להזין אימייל';
    else if (!isValidEmail(email)) newErrors.email = 'כתובת אימייל לא תקינה';
    if (!password) newErrors.password = 'יש להזין סיסמה';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

const handleLogin = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const res = await axios.post(`${API}/Users/login`, { email: email.trim(), password });
      login(res.data);
      router.push('/map' as any);
    } catch (err: any) {
      console.log('LOGIN ERROR:', err.message);
      const serverMsg = err.response?.data;
      Alert.alert('שגיאה', typeof serverMsg === 'string' ? serverMsg : 'אימייל או סיסמה שגויים');
    } finally {
      setLoading(false);
    }
  };
  const handleFacebookLogin = async () => {
    try {
      const result = await WebBrowser.openAuthSessionAsync(
        'https://www.facebook.com/dialog/oauth?client_id=YOUR_APP_ID&response_type=token&scope=email',
        'safezone://'
      );
      if (result.type === 'success') {
        Alert.alert('✅ הצלחה', 'התחברת עם פייסבוק!');
        router.push('/map' as any);
      }
    } catch (err) {
      Alert.alert('שגיאה', 'שגיאה בהתחברות עם פייסבוק');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.logoWrap}>
        <Text style={styles.logoIcon}>🛡️</Text>
        <Text style={styles.logoText}>SafeZone</Text>
        <Text style={styles.logoSub}>רשת בטיחות קהילתית חכמה</Text>
      </View>

      <View style={styles.form}>
        <View>
          <TextInput
            style={[styles.input, errors.email && styles.inputError]}
            placeholder="אימייל"
            placeholderTextColor="#6B7280"
            value={email}
            onChangeText={(v) => { setEmail(v); if (errors.email) setErrors(e => ({ ...e, email: undefined })); }}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}
        </View>

        <View>
          <TextInput
            style={[styles.input, errors.password && styles.inputError]}
            placeholder="סיסמה"
            placeholderTextColor="#6B7280"
            value={password}
            onChangeText={(v) => { setPassword(v); if (errors.password) setErrors(e => ({ ...e, password: undefined })); }}
            secureTextEntry
          />
          {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}
        </View>

        <TouchableOpacity
          style={[styles.btnRed, loading && { opacity: 0.7 }]}
          onPress={handleLogin}
          disabled={loading}>
          <Text style={styles.btnText}>
            {loading ? 'מתחבר...' : 'כניסה'}
          </Text>
        </TouchableOpacity>

        <View style={styles.divider}>
          <View style={styles.line} />
          <Text style={styles.orText}>או</Text>
          <View style={styles.line} />
        </View>

        <TouchableOpacity
          style={styles.btnFb}
          onPress={handleFacebookLogin}>
          <Text style={styles.btnText}>f  כניסה עם פייסבוק</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push('/register' as any)}>
          <Text style={styles.registerText}>
            אין לך חשבון?{' '}
            <Text style={styles.registerLink}>הירשם עכשיו</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A0E1A',
    justifyContent: 'center', padding: 24 },
  logoWrap: { alignItems: 'center', marginBottom: 40 },
  logoIcon: { fontSize: 60 },
  logoText: { color: '#EF4444', fontSize: 32,
    fontWeight: '900', marginTop: 8 },
  logoSub: { color: '#6B7280', fontSize: 13, marginTop: 4 },
  form: { gap: 12 },
  input: { backgroundColor: '#111827', borderWidth: 1,
    borderColor: '#1F2937', borderRadius: 12, padding: 14,
    color: '#F9FAFB', fontSize: 14, textAlign: 'right' },
  inputError: { borderColor: '#EF4444' },
  errorText: { color: '#EF4444', fontSize: 11, textAlign: 'right', marginTop: 4, marginRight: 4 },
  btnRed: { backgroundColor: '#EF4444', borderRadius: 13,
    padding: 14, alignItems: 'center', elevation: 5 },
  btnFb: { backgroundColor: '#1877F2', borderRadius: 13,
    padding: 14, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  line: { flex: 1, height: 1, backgroundColor: '#1F2937' },
  orText: { color: '#6B7280', fontSize: 12 },
  registerText: { color: '#6B7280', textAlign: 'center', fontSize: 13 },
  registerLink: { color: '#EF4444', fontWeight: '700' },
});