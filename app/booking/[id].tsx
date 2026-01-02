import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Linking, Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { format, parseISO } from 'date-fns';
import { pt } from 'date-fns/locale';
import * as Location from 'expo-location';
import { Badge } from '../../src/components/Badge';
import { Button } from '../../src/components/Button';
import { Card } from '../../src/components/Card';
import { colors, spacing, fontSize, borderRadius } from '../../src/theme';
import { api } from '../../src/services/api';

interface Booking {
  id: string;
  bookingNumber: number;
  customerName: string;
  customerPhone: string;
  pickupLocation: string;
  dropoffLocation: string | null;
  pickupDate: string;
  pickupTime: string;
  passengers: number;
  luggage: number;
  flightNumber: string | null;
  vehicleName: string;
  totalPrice: string | null;
  paymentMethod: string;
  status: string;
  driverStatus: string;
  driverNotes: string | null;
  notesForDriver: string | null;
  driverAcceptedAt: string | null;
  tripStartedAt: string | null;
  tripCompletedAt: string | null;
  childSeatCount: number;
  boosterSeatCount: number;
  serviceType: string;
  isOpenAccount: boolean;
}

function formatPaymentMethod(method: string | null | undefined): string {
  if (!method) return '';
  return method.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

export default function BookingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    loadBooking();
  }, [id]);

  async function loadBooking() {
    try {
      const data = await api.getBooking(id);
      setBooking(data);
    } catch (error) {
      console.error('Failed to load booking:', error);
    } finally {
      setIsLoading(false);
    }
  }

  async function getCurrentLocation(): Promise<{ latitude: number; longitude: number } | null> {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('GPS', 'Localização não disponível. Por favor ative a permissão de GPS.');
        return null;
      }
      const location = await Location.getCurrentPositionAsync({});
      return {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };
    } catch (error) {
      console.error('Error getting location:', error);
      return null;
    }
  }

  async function handleStatusUpdate(newStatus: string) {
    if (!booking) return;

    if (newStatus === 'terminado') {
      // For now, complete without payment dialog (simplified)
      // In production, add a modal for payment details
      handleComplete();
      return;
    }

    setIsUpdating(true);
    try {
      const position = await getCurrentLocation();
      await api.updateDriverStatus(booking.id, newStatus, {
        latitude: position?.latitude,
        longitude: position?.longitude,
      });
      await loadBooking();
    } catch (error) {
      Alert.alert('Erro', 'Falha ao atualizar status');
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleComplete() {
    if (!booking) return;

    setIsUpdating(true);
    try {
      const position = await getCurrentLocation();
      await api.updateDriverStatus(booking.id, 'terminado', {
        latitude: position?.latitude,
        longitude: position?.longitude,
        actualPaymentMethod: booking.isOpenAccount ? undefined : booking.paymentMethod,
        actualPricePaid: booking.isOpenAccount ? undefined : booking.totalPrice || '0',
      });
      await loadBooking();
    } catch (error) {
      Alert.alert('Erro', 'Falha ao terminar serviço');
    } finally {
      setIsUpdating(false);
    }
  }

  function openWhatsApp(phone: string) {
    const cleanPhone = phone.replace(/\D/g, '');
    Linking.openURL(`whatsapp://send?phone=${cleanPhone}`).catch(() => {
      Linking.openURL(`https://wa.me/${cleanPhone}`);
    });
  }

  function openGoogleMaps(address: string) {
    const encodedAddress = encodeURIComponent(address);
    Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${encodedAddress}`);
  }

  function getStatusBadgeVariant(currentStatus: string, targetStatus: string): 'completed' | 'pending' | 'default' {
    const statusOrder = ['pendente', 'aceite', 'onboard', 'terminado'];
    const currentIndex = statusOrder.indexOf(currentStatus);
    const targetIndex = statusOrder.indexOf(targetStatus);

    if (currentIndex > targetIndex) return 'completed';
    if (currentIndex === targetIndex) return 'pending';
    return 'default';
  }

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={colors.navy} />
      </View>
    );
  }

  if (!booking) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.errorText}>Reserva não encontrada</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Detalhes da Reserva</Text>
          <Text style={styles.headerSubtitle}>#{booking.bookingNumber}</Text>
        </View>
      </View>

      <ScrollView style={styles.content}>
        {/* Status Tags */}
        <View style={styles.statusRow}>
          <Badge variant={getStatusBadgeVariant(booking.driverStatus, 'pendente')}>
            {booking.driverStatus === 'pendente' ? 'Pendente' : 'Aceite'}
          </Badge>
          <Badge variant={getStatusBadgeVariant(booking.driverStatus, 'aceite')}>
            OnBoarding
          </Badge>
          <Badge variant={getStatusBadgeVariant(booking.driverStatus, 'onboard')}>
            Terminado
          </Badge>
        </View>

        {/* Customer Info */}
        <Card>
          <Text style={styles.sectionTitle}>Cliente</Text>
          <View style={styles.infoRow}>
            <Text style={styles.icon}>👤</Text>
            <Text style={styles.infoText}>{booking.customerName}</Text>
          </View>
          {booking.customerPhone && (
            <View style={styles.infoRow}>
              <Text style={styles.icon}>📞</Text>
              <Text style={styles.infoText}>{booking.customerPhone}</Text>
            </View>
          )}
        </Card>

        {/* Date & Time */}
        <Card style={styles.cardMargin}>
          <Text style={styles.sectionTitle}>Data e Hora</Text>
          <View style={styles.infoRow}>
            <Text style={styles.icon}>📅</Text>
            <Text style={styles.infoText}>
              {format(parseISO(booking.pickupDate), "dd 'de' MMMM 'de' yyyy", { locale: pt })}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.icon}>🕐</Text>
            <Text style={styles.infoText}>{booking.pickupTime}</Text>
          </View>
        </Card>

        {/* Route */}
        <Card style={styles.cardMargin}>
          <Text style={styles.sectionTitle}>Percurso</Text>
          <View style={styles.routeContainer}>
            <View style={styles.routeDots}>
              <View style={[styles.dot, { backgroundColor: colors.copper }]} />
              {booking.dropoffLocation && (
                <>
                  <View style={styles.line} />
                  <View style={[styles.dot, { backgroundColor: colors.copper }]} />
                </>
              )}
            </View>
            <View style={styles.routeTexts}>
              <View style={styles.routeItem}>
                <Text style={styles.routeLabel}>Recolha</Text>
                <Text style={styles.routeAddress}>{booking.pickupLocation}</Text>
                <TouchableOpacity onPress={() => openGoogleMaps(booking.pickupLocation)}>
                  <Text style={styles.navigateLink}>🧭 Navegar</Text>
                </TouchableOpacity>
              </View>
              {booking.dropoffLocation && (
                <View style={styles.routeItem}>
                  <Text style={styles.routeLabel}>Destino</Text>
                  <Text style={styles.routeAddress}>{booking.dropoffLocation}</Text>
                  <TouchableOpacity onPress={() => openGoogleMaps(booking.dropoffLocation!)}>
                    <Text style={styles.navigateLink}>🧭 Navegar</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>
        </Card>

        {/* Service Details */}
        <Card style={styles.cardMargin}>
          <Text style={styles.sectionTitle}>Detalhes do Serviço</Text>
          <View style={styles.detailsGrid}>
            <View style={styles.detailItem}>
              <Text style={styles.icon}>🚗</Text>
              <Text style={styles.detailText}>{booking.vehicleName}</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.icon}>👥</Text>
              <Text style={styles.detailText}>{booking.passengers}x</Text>
            </View>
            {booking.totalPrice && (
              <View style={styles.detailItem}>
                <Text style={styles.icon}>💶</Text>
                <Text style={styles.detailText}>€{parseFloat(booking.totalPrice).toFixed(2)}</Text>
              </View>
            )}
            <View style={styles.detailItem}>
              <Text style={styles.icon}>💳</Text>
              <Text style={styles.detailText}>{formatPaymentMethod(booking.paymentMethod)}</Text>
            </View>
          </View>
        </Card>

        {/* Flight Number */}
        {booking.flightNumber && (
          <Card style={styles.cardMargin}>
            <View style={styles.infoRow}>
              <Text style={styles.icon}>✈️</Text>
              <Text style={styles.infoText}>Voo: <Text style={styles.bold}>{booking.flightNumber}</Text></Text>
            </View>
          </Card>
        )}

        {/* Child Seats */}
        {(booking.childSeatCount > 0 || booking.boosterSeatCount > 0) && (
          <Card style={styles.cardMargin}>
            <View style={styles.infoRow}>
              <Text style={styles.icon}>👶</Text>
              <Text style={styles.infoText}>
                {booking.childSeatCount > 0 && `${booking.childSeatCount}x Cadeira `}
                {booking.boosterSeatCount > 0 && `${booking.boosterSeatCount}x Booster`}
              </Text>
            </View>
          </Card>
        )}

        {/* Notes for Driver */}
        {booking.notesForDriver && (
          <Card style={styles.cardMargin} highlighted>
            <View style={styles.notesHeader}>
              <Text style={styles.icon}>📝</Text>
              <Text style={styles.sectionTitle}>Notas para Motorista</Text>
              <Badge variant="copper">IMPORTANTE</Badge>
            </View>
            <Text style={styles.notesText}>{booking.notesForDriver}</Text>
          </Card>
        )}

        {/* WhatsApp Button */}
        {booking.driverStatus !== 'terminado' && booking.customerPhone && (
          <TouchableOpacity
            style={styles.whatsappButton}
            onPress={() => openWhatsApp(booking.customerPhone)}
          >
            <Text style={styles.whatsappIcon}>📱</Text>
            <Text style={styles.whatsappText}>WhatsApp: {booking.customerPhone}</Text>
          </TouchableOpacity>
        )}

        {/* Action Buttons */}
        <View style={styles.actionContainer}>
          {booking.driverStatus === 'pendente' && (
            <Button
              onPress={() => handleStatusUpdate('aceite')}
              loading={isUpdating}
              disabled={isUpdating}
              fullWidth
            >
              Aceitar Serviço →
            </Button>
          )}

          {booking.driverStatus === 'aceite' && (
            <Button
              onPress={() => handleStatusUpdate('onboard')}
              loading={isUpdating}
              disabled={isUpdating}
              fullWidth
            >
              Cliente OnBoarding →
            </Button>
          )}

          {booking.driverStatus === 'onboard' && (
            <Button
              onPress={() => handleStatusUpdate('terminado')}
              loading={isUpdating}
              disabled={isUpdating}
              fullWidth
            >
              Terminar Serviço →
            </Button>
          )}

          {booking.driverStatus === 'terminado' && (
            <View style={styles.completedBanner}>
              <Text style={styles.completedIcon}>✅</Text>
              <Text style={styles.completedText}>Serviço Concluído</Text>
            </View>
          )}
        </View>

        <View style={{ height: 40 }} />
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
  errorText: {
    color: colors.gray[600],
    fontSize: fontSize.base,
  },
  header: {
    backgroundColor: colors.navy,
    paddingTop: 60,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    padding: spacing.sm,
    marginRight: spacing.md,
  },
  backIcon: {
    color: colors.white,
    fontSize: fontSize['2xl'],
  },
  headerTitle: {
    color: colors.white,
    fontSize: fontSize.lg,
    fontWeight: '600',
  },
  headerSubtitle: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: fontSize.sm,
  },
  content: {
    flex: 1,
    padding: spacing.lg,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
    paddingVertical: spacing.sm,
  },
  sectionTitle: {
    fontSize: fontSize.base,
    fontWeight: '600',
    color: colors.gray[900],
    marginBottom: spacing.md,
  },
  cardMargin: {
    marginTop: spacing.lg,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  icon: {
    marginRight: spacing.sm,
    fontSize: fontSize.base,
  },
  infoText: {
    fontSize: fontSize.sm,
    color: colors.gray[900],
  },
  bold: {
    fontWeight: '600',
  },
  routeContainer: {
    flexDirection: 'row',
  },
  routeDots: {
    alignItems: 'center',
    marginRight: spacing.md,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  line: {
    width: 2,
    height: 52,
    backgroundColor: colors.gray[300],
    marginVertical: spacing.xs,
  },
  routeTexts: {
    flex: 1,
    gap: spacing.lg,
  },
  routeItem: {},
  routeLabel: {
    fontSize: fontSize.xs,
    color: colors.gray[500],
    marginBottom: spacing.xs,
  },
  routeAddress: {
    fontSize: fontSize.sm,
    color: colors.gray[900],
  },
  navigateLink: {
    fontSize: fontSize.xs,
    color: colors.blue[600],
    marginTop: spacing.sm,
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '45%',
  },
  detailText: {
    fontSize: fontSize.sm,
    color: colors.gray[900],
  },
  notesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  notesText: {
    fontSize: fontSize.sm,
    color: colors.gray[700],
    lineHeight: 22,
  },
  whatsappButton: {
    backgroundColor: '#dcfce7',
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.lg,
  },
  whatsappIcon: {
    marginRight: spacing.sm,
  },
  whatsappText: {
    color: colors.green[700],
    fontWeight: '500',
  },
  actionContainer: {
    marginTop: spacing.xxl,
  },
  completedBanner: {
    backgroundColor: colors.green[100],
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  completedIcon: {
    marginRight: spacing.sm,
  },
  completedText: {
    color: colors.green[700],
    fontWeight: '600',
    fontSize: fontSize.base,
  },
});
