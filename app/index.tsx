import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { Input } from '../src/components/Input';
import { Button } from '../src/components/Button';
import { colors, spacing, fontSize, borderRadius } from '../src/theme';
import { api } from '../src/services/api';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    checkExistingSession();
  }, []);

  async function checkExistingSession() {
    try {
      await api.init();
      await api.getMe();
      router.replace('/dashboard');
    } catch {
      setCheckingAuth(false);
    }
  }

  async function handleLogin() {
    if (!email || !password) {
      setError('Por favor preencha todos os campos');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      await api.login(email, password);
      router.replace('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Credenciais inválidas');
    } finally {
      setIsLoading(false);
    }
  }

  if (checkingAuth) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.loadingText}>A verificar sessão...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Logo Circle */}
        <View style={styles.logoContainer}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoIcon}>🚗</Text>
          </View>
        </View>

        {/* Card */}
        <View style={styles.card}>
          {/* Header */}
          <View style={styles.cardHeader}>
            <Text style={styles.headerTitle}>Bem-vindo</Text>
            <Text style={styles.headerSubtitle}>Acesse sua área de motorista</Text>
          </View>

          {/* Form */}
          <View style={styles.cardBody}>
            <Input
              label="Email"
              placeholder="seuemail@exemplo.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              editable={!isLoading}
            />

            <Input
              label="Password"
              placeholder="••••••••"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="password"
              editable={!isLoading}
            />

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <Button
              onPress={handleLogin}
              loading={isLoading}
              disabled={isLoading}
              fullWidth
              style={styles.loginButton}
            >
              Entrar
            </Button>

            <Text style={styles.footerText}>
              Tem problemas de acesso? Contacte o administrador
            </Text>
          </View>
        </View>

        {/* Branding */}
        <Text style={styles.branding}>
          LG Chauffeurs © {new Date().getFullYear()}
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.navy,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: colors.white,
    fontSize: fontSize.base,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: spacing.xxxl,
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.copper,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  logoIcon: {
    fontSize: 36,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.xxl,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  cardHeader: {
    backgroundColor: colors.navy,
    paddingHorizontal: spacing.xxxl,
    paddingVertical: spacing.xxl,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: fontSize['2xl'],
    fontWeight: 'bold',
    color: colors.white,
    marginBottom: spacing.sm,
  },
  headerSubtitle: {
    fontSize: fontSize.sm,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  cardBody: {
    padding: spacing.xxxl,
  },
  errorText: {
    color: '#ef4444',
    fontSize: fontSize.sm,
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
  loginButton: {
    marginTop: spacing.sm,
  },
  footerText: {
    marginTop: spacing.xxl,
    textAlign: 'center',
    fontSize: fontSize.sm,
    color: colors.gray[500],
  },
  branding: {
    marginTop: spacing.xxl,
    textAlign: 'center',
    fontSize: fontSize.sm,
    color: 'rgba(255, 255, 255, 0.5)',
  },
});
