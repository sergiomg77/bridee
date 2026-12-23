import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { getBoutiqueSlots } from '../../services/boutique/boutiqueService';
import { bookAppointment } from '../../services/appointment/appointmentService';
import { getDateLocale, t } from '../../i18n';
import logger from '../../lib/logger';
import type { AppointmentSlot } from '../../types/appointment';
import { colors, fonts, radii } from '../../theme';

type Props = {
  navigation: { goBack(): void };
  route: { params: { boutiqueId: string; boutiqueDressId?: string } };
};

export default function BookAppointmentScreen({ route, navigation }: Props) {
  const { boutiqueId, boutiqueDressId } = route.params;

  const [slots, setSlots] = useState<AppointmentSlot[]>([]);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [specialRequest, setSpecialRequest] = useState('');
  const [guestCount, setGuestCount] = useState('1');
  const [tryMultiple, setTryMultiple] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    loadSlots();
  }, []);

  async function loadSlots() {
    setLoading(true);
    const { data, error } = await getBoutiqueSlots(boutiqueId);
    if (error) {
      logger.error('BookAppointmentScreen: getBoutiqueSlots failed', { error });
      setErrorMessage(error);
    } else {
      const available = (data ?? []).filter((s) => !s.is_blocked);
      setSlots(available);
    }
    setLoading(false);
  }

  async function handleSubmit() {
    if (!selectedSlotId || !fullName.trim() || !phone.trim()) return;

    setSubmitting(true);
    setErrorMessage(null);

    const payload: Record<string, unknown> = {
      boutique_id: boutiqueId,
      slot_id: selectedSlotId,
      full_name: fullName.trim(),
      phone: phone.trim(),
      special_request: specialRequest.trim() || null,
      guest_count: parseInt(guestCount, 10) || 1,
      try_multiple_dresses: tryMultiple,
    };

    if (boutiqueDressId) {
      payload.boutique_dress_ids = [boutiqueDressId];
    }

    const { error } = await bookAppointment(payload);

    if (error) {
      logger.error('BookAppointmentScreen: bookAppointment failed', { error });
      setErrorMessage(t('appointment.booking_failed'));
    } else {
      setSuccess(true);
    }

    setSubmitting(false);
  }

  const canSubmit = selectedSlotId !== null && fullName.trim() !== '' && phone.trim() !== '' && !submitting;

  function formatSlot(slot: AppointmentSlot): string {
    const date = new Date(slot.slot_date).toLocaleDateString(getDateLocale(), {
      weekday: 'short', month: 'short', day: 'numeric',
    });
    const time = slot.slot_time.substring(0, 5);
    return `${date} · ${time}`;
  }

  if (success) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7} style={styles.backButton}>
            <Ionicons name="chevron-back" size={28} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t('appointment.title')}</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.centered}>
          <Ionicons name="checkmark-circle" size={64} color={colors.success} />
          <Text style={styles.successTitle}>{t('appointment.booking_success')}</Text>
          <Text style={styles.successBody}>{t('appointment.booking_success_body')}</Text>
          <TouchableOpacity style={styles.doneButton} onPress={() => navigation.goBack()} activeOpacity={0.85}>
            <Text style={styles.doneButtonText}>{t('common.done')}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7} style={styles.backButton}>
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('appointment.title')}</Text>
        <View style={styles.headerSpacer} />
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.form}>

          {/* Slot selection */}
          <Text style={styles.sectionLabel}>{t('appointment.select_slot')}</Text>
          {slots.length === 0 ? (
            <View style={styles.noSlots}>
              <Text style={styles.noSlotsText}>{t('appointment.no_slots')}</Text>
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.slotsRow}>
              {slots.map((slot) => (
                <TouchableOpacity
                  key={slot.id}
                  style={[styles.slotChip, selectedSlotId === slot.id && styles.slotChipActive]}
                  onPress={() => setSelectedSlotId(slot.id)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.slotText, selectedSlotId === slot.id && styles.slotTextActive]}>
                    {formatSlot(slot)}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          {/* Full Name */}
          <Text style={styles.fieldLabel}>{t('appointment.full_name')}</Text>
          <TextInput
            style={styles.input}
            value={fullName}
            onChangeText={setFullName}
            placeholder={t('appointment.full_name')}
            placeholderTextColor={colors.textFaint}
            returnKeyType="next"
          />

          {/* Phone */}
          <Text style={styles.fieldLabel}>{t('appointment.phone')}</Text>
          <TextInput
            style={styles.input}
            value={phone}
            onChangeText={setPhone}
            placeholder={t('appointment.phone')}
            placeholderTextColor={colors.textFaint}
            keyboardType="phone-pad"
            returnKeyType="next"
          />

          {/* Guest count */}
          <Text style={styles.fieldLabel}>{t('appointment.guest_count')}</Text>
          <TextInput
            style={[styles.input, styles.inputSmall]}
            value={guestCount}
            onChangeText={setGuestCount}
            keyboardType="number-pad"
            maxLength={1}
          />

          {/* Try multiple */}
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>{t('appointment.try_multiple')}</Text>
            <Switch
              value={tryMultiple}
              onValueChange={setTryMultiple}
              trackColor={{ true: colors.accent, false: colors.textFaint }}
              thumbColor={colors.white}
            />
          </View>

          {/* Special request */}
          <Text style={styles.fieldLabel}>{t('appointment.special_request')}</Text>
          <TextInput
            style={[styles.input, styles.inputMultiline]}
            value={specialRequest}
            onChangeText={setSpecialRequest}
            placeholder={t('appointment.special_request')}
            placeholderTextColor={colors.textFaint}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />

          {errorMessage ? (
            <Text style={styles.errorText}>{errorMessage}</Text>
          ) : null}

          <TouchableOpacity
            style={[styles.submitButton, !canSubmit && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={!canSubmit}
            activeOpacity={0.85}
          >
            {submitting ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.submitButtonText}>{t('appointment.confirm')}</Text>
            )}
          </TouchableOpacity>

        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.canvas,
    maxWidth: 430,
    alignSelf: 'center',
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.canvas,
  },
  backButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontFamily: fonts.sans600, color: colors.text },
  headerSpacer: { width: 40 },

  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 },
  successTitle: { fontSize: 22, fontFamily: fonts.serif700, color: colors.text, textAlign: 'center' },
  successBody: { fontFamily: fonts.sans400, fontSize: 15, color: colors.textMuted, textAlign: 'center', lineHeight: 24 },
  doneButton: {
    marginTop: 8,
    backgroundColor: colors.accent,
    borderRadius: radii.pill,
    paddingHorizontal: 40,
    paddingVertical: 14,
  },
  doneButtonText: { fontSize: 16, fontFamily: fonts.sans700, color: colors.white },

  form: { padding: 20, gap: 14 },

  sectionLabel: {
    fontSize: 13,
    fontFamily: fonts.sans700,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: -4,
  },
  noSlots: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.card,
    padding: 16,
    alignItems: 'center',
  },
  noSlotsText: { fontFamily: fonts.sans400, fontSize: 14, color: colors.textMuted },
  slotsRow: { gap: 10 },
  slotChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  slotChipActive: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  slotText: { fontSize: 13, fontFamily: fonts.sans500, color: colors.textMuted },
  slotTextActive: { color: colors.accent, fontFamily: fonts.sans700 },

  fieldLabel: {
    fontSize: 13,
    fontFamily: fonts.sans600,
    color: colors.textMuted,
    marginBottom: -6,
  },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: fonts.sans400,
    fontSize: 15,
    color: colors.text,
  },
  inputSmall: { width: 80 },
  inputMultiline: { height: 88, paddingTop: 12 },

  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  switchLabel: { fontSize: 15, color: colors.text, fontFamily: fonts.sans500 },

  errorText: { fontFamily: fonts.sans400, fontSize: 14, color: colors.error, textAlign: 'center' },

  submitButton: {
    backgroundColor: colors.accent,
    borderRadius: radii.pill,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  submitButtonDisabled: { opacity: 0.5 },
  submitButtonText: { fontSize: 16, fontFamily: fonts.sans700, color: colors.white },
});
