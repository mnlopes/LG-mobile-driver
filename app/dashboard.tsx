import { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { format, parseISO } from 'date-fns';
import { pt } from 'date-fns/locale';
import { Badge } from '../src/components/Badge';
import { Card } from '../src/components/Card';
import { colors, spacing, fontSize, borderRadius } from '../src/theme';
import { api } from '../src/services/api';
import * as Notifications from 'expo-notifications';

type DateFilter = 'today' | 'tomorrow' | 'all';

interface Driver {
  id: string;
  name: string;
  email: string;
}

interface Stats {
  todayCount: number;
  todayCompleted: number;
  totalCount: number;
}

interface Booking {
  id: string;
  bookingNumber: number;
  customerName: string;
  pickupDate: string;
  pickupTime: string;
  tripCompletedAt: string | null;
  tripStartedAt: string | null;
  driverAcceptedAt: string | null;
}

export default function DashboardScreen() {
  const [driver, setDriver] = useState<Driver | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filter, setFilter] = useState<DateFilter>('today');
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  useEffect(() => {
    loadData();
    checkNotificationStatus();
  }, []);

  useEffect(() => {
    loadBookings();
  }, [filter]);

  async function checkNotificationStatus() {
    const { status } = await Notifications.getPermissionsAsync();
    setNotificationsEnabled(status === 'granted');
  }

  async function toggleNotifications() {
    if (notificationsEnabled) {
      setNotificationsEnabled(false);
      return;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus === 'granted') {
      const token = await Notifications.getExpoPushTokenAsync();
      await api.registerPushToken(token.data);
      setNotificationsEnabled(true);
    }
  }

  async function loadData() {
    try {
      const [driverData, statsData] = await Promise.all([
        api.getMe(),
        api.getStats(),
      ]);
      setDriver(driverData);
      setStats(statsData);
      await loadBookings();
    } catch (error: any) {
      if (error.message === 'UNAUTHORIZED') {
        router.replace('/');
      }
    } finally {
      setIsLoading(false);
    }
  }

  async function loadBookings() {
    try {
      const data = await api.getBookings(filter);
      setBookings(data);
    } catch (error) {
      console.error('Failed to load bookings:', error);
    }
  }

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [filter]);

  async function handleLogout() {
    try {
      await api.logout();
      router.replace('/');
    } catch (error) {
      console.error('Logout error:', error);
    }
  }

  function getBookingStatus(booking: Booking) {
    if (booking.tripCompletedAt) return 'completed';
    if (booking.tripStartedAt) return 'inProgress';
    if (booking.driverAcceptedAt) return 'accepted';
    return 'pending';
  }

  function getStatusLabel(status: string) {
    switch (status) {
      case 'completed': return 'Completo';
      case 'inProgress': return 'Em Curso';
      case 'accepted': return 'Aceite';
      default: return 'Pendente';
    }
  }

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={colors.navy} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.greeting}>
              Olá, {driver?.name?.split(' ')[0] || 'Motorista'}
            </Text>
            <Text style={styles.subtitle}>Bem-vindo de volta</Text>
          </View>
          <View style={styles.headerActions}>
            {/* Notification Toggle */}
            <TouchableOpacity onPress={toggleNotifications} style={styles.iconButton}>
              <Text style={styles.iconText}>
                {notificationsEnabled ? '🔔' : '🔕'}
              </Text>
              {notificationsEnabled && <View style={styles.notificationDot} />}
            </TouchableOpacity>
            {/* Logout */}
            <TouchableOpacity onPress={handleLogout} style={styles.iconButton}>
              <Text style={styles.iconText}>🚪</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Hoje</Text>
            <Text style={styles.statValue}>{stats?.todayCount || 0}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Completos</Text>
            <Text style={styles.statValue}>{stats?.todayCompleted || 0}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Total</Text>
            <Text style={styles.statValue}>{stats?.totalCount || 0}</Text>
          </View>
        </View>
      </View>

      {/* Content */}
      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.navy]} />
        }
      >
        {/* Filter Pills */}
        <View style={styles.filterRow}>
          {(['today', 'tomorrow', 'all'] as DateFilter[]).map((f) => (
            <TouchableOpacity
              key={f}
              onPress={() => setFilter(f)}
              style={[styles.filterPill, filter === f && styles.filterPillActive]}
            >
              <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
                {f === 'today' && 'Hoje'}
                {f === 'tomorrow' && 'Amanhã'}
                {f === 'all' && 'Todos'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Bookings List */}
        <View style={styles.bookingsList}>
          {bookings.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyIcon}>⏰</Text>
              <Text style={styles.emptyText}>Sem serviços para mostrar</Text>
            </Card>
          ) : (
            bookings.map((booking) => {
              const status = getBookingStatus(booking);
              return (
                <TouchableOpacity
                  key={booking.id}
                  onPress={() => router.push(`/booking/${booking.id}`)}
                  activeOpacity={0.7}
                >
                  <Card style={styles.bookingCard}>
                    <View style={styles.bookingRow}>
                      <View style={styles.bookingInfo}>
                        <View style={styles.dateRow}>
                          <Text style={styles.clockIcon}>🕐</Text>
                          <Text style={styles.dateText}>
                            {format(parseISO(booking.pickupDate), 'dd MMM', { locale: pt })} • {booking.pickupTime}
                          </Text>
                        </View>
                        <Text style={styles.customerName} numberOfLines={1}>
                          {booking.customerName}
                        </Text>
                      </View>
                      <Badge variant={status as any}>
                        {getStatusLabel(status)}
                      </Badge>
                    </View>
                  </Card>
                </TouchableOpacity>
              );
            })
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    backgroundColor: colors.navy,
    paddingTop: 60,
    paddingHorizontal: spacing.xxl,
    paddingBottom: spacing.xxl,
    borderBottomLeftRadius: borderRadius.xxl,
    borderBottomRightRadius: borderRadius.xxl,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.xxl,
  },
  headerActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  iconButton: {
    padding: spacing.sm,
    position: 'relative',
  },
  iconText: {
    fontSize: 24,
  },
  notificationDot: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.green[700],
  },
  greeting: {
    fontSize: fontSize['2xl'],
    fontWeight: 'bold',
    color: colors.white,
  },
  subtitle: {
    fontSize: fontSize.sm,
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: spacing.xs,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: fontSize.sm,
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: spacing.xs,
  },
  statValue: {
    fontSize: fontSize['3xl'],
    fontWeight: 'bold',
    color: colors.white,
  },
  content: {
    flex: 1,
    padding: spacing.lg,
  },
  filterRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  filterPill: {
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    backgroundColor: colors.white,
  },
  filterPillActive: {
    backgroundColor: colors.navy,
  },
  filterText: {
    fontSize: fontSize.sm,
    fontWeight: '500',
    color: colors.gray[700],
  },
  filterTextActive: {
    color: colors.white,
  },
  bookingsList: {
    gap: spacing.md,
  },
  bookingCard: {
    marginBottom: spacing.md,
  },
  bookingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bookingInfo: {
    flex: 1,
    marginRight: spacing.md,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  clockIcon: {
    marginRight: spacing.sm,
  },
  dateText: {
    fontSize: fontSize.sm,
    fontWeight: '500',
    color: colors.gray[900],
  },
  customerName: {
    fontSize: fontSize.base,
    fontWeight: '600',
    color: colors.gray[900],
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: spacing.xxxl * 2,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: spacing.lg,
    opacity: 0.3,
  },
  emptyText: {
    fontSize: fontSize.base,
    color: colors.gray[500],
  },
});
