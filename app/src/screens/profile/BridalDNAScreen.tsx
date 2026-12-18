import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';

import { supabase } from '../../lib/supabase';
import { saveBridalDNA } from '../../services/profile/bridalDNAService';
import logger from '../../lib/logger';
import { t } from '../../i18n';
import { ProfileStackParamList } from '../../types/navigation';
import { colors, fonts, radii } from '../../theme';

type Props = StackScreenProps<ProfileStackParamList, 'BridalDNAScreen'>;

// ─── Questions ────────────────────────────────────────────────────────────────

// Option strings are the stored values (bridal_dna_responses, and the keys the
// backend's dnaRanking scores), so they stay in English. What the bride sees
// comes from i18n: bridal_dna.questions.<id>.label and .o<index>.
type Question = {
  id: string;
  type: 'single' | 'multi';
  maxSelect?: number;
  options: string[];
};

const QUESTIONS: Question[] = [
  {
    id: 'energy_anchor',
    type: 'single',
    options: [
      'Ethereal & Dreamy',
      'Bold & Powerful',
      'Romantic & Tender',
      'Playful & Whimsical',
      'Timeless & Classic',
      'Modern & Chic',
      'Free & Natural',
    ],
  },
  {
    id: 'construction_priority',
    type: 'single',
    options: [
      'A corset that sculpts my silhouette',
      'Fabric that drapes and flows beautifully',
      'Coverage that makes me feel comfortable',
      'Structure that holds everything in place',
      'Freedom of movement above all',
    ],
  },
  {
    id: 'budget_range',
    type: 'single',
    options: [
      'Under 10 million VND',
      '10–20 million VND',
      '20–50 million VND',
      '50–100 million VND',
      '100 million VND+',
    ],
  },
  {
    id: 'silhouette',
    type: 'multi',
    maxSelect: 2,
    options: [
      'Ball Gown',
      'A-Line',
      'Mermaid / Trumpet',
      'Sheath / Column',
      'Tea-Length',
      'Jumpsuit / Two-Piece',
      'Mini',
    ],
  },
  {
    id: 'detail_draw',
    type: 'multi',
    maxSelect: 3,
    options: [
      'Lace & Embroidery',
      'Beading & Crystals',
      'Ruffles & Layers',
      'Clean & Minimal',
      'Dramatic Train',
      'Open Back',
      'Statement Sleeves',
    ],
  },
  {
    id: 'inspiration_source',
    type: 'multi',
    maxSelect: 2,
    options: [
      'Film & TV',
      'Bridal Magazines & Editorials',
      'Social Media (Pinterest, Instagram)',
      'Cultural Heritage',
      'Nature & Seasons',
      'Architecture & Art',
      'A Person I Admire',
    ],
  },
  {
    id: 'non_negotiables',
    type: 'multi',
    maxSelect: 2,
    options: [
      'Pockets',
      'Detachable Skirt',
      'Modest Coverage',
      'Breathable Fabric (for hot weather)',
      'Under 5kg Weight',
      'Easy to Alter',
      'Designer Label',
    ],
  },
  {
    id: 'soul_weight',
    type: 'single',
    options: [
      'Light & Airy — I want to float',
      'Balanced — present but not heavy',
      'Substantial — I want to feel the weight of the moment',
    ],
  },
];

function questionLabel(q: Question): string {
  return t(`bridal_dna.questions.${q.id}.label`);
}

function optionLabel(q: Question, index: number): string {
  return t(`bridal_dna.questions.${q.id}.o${index}`);
}

// ─── Answer helpers ───────────────────────────────────────────────────────────

type Answers = Record<string, string | string[]>;

function getSingle(answers: Answers, id: string): string | null {
  const val = answers[id];
  return typeof val === 'string' ? val : null;
}

function getMulti(answers: Answers, id: string): string[] {
  const val = answers[id];
  return Array.isArray(val) ? val : [];
}

function toggleMulti(answers: Answers, id: string, option: string, max: number): Answers {
  const current = getMulti(answers, id);
  if (current.includes(option)) {
    return { ...answers, [id]: current.filter((x) => x !== option) };
  }
  if (current.length >= max) return answers;
  return { ...answers, [id]: [...current, option] };
}

function isAnswered(answers: Answers, q: Question): boolean {
  if (q.type === 'single') return getSingle(answers, q.id) !== null;
  return getMulti(answers, q.id).length > 0;
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function BridalDNAScreen({ navigation }: Props) {
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const question = QUESTIONS[currentQ];
  const isLast = currentQ === QUESTIONS.length - 1;
  const canAdvance = isAnswered(answers, question);

  async function handleSubmit() {
    setSaving(true);
    setSaveError(null);

    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session?.user.id;
    if (!userId) {
      logger.error('BridalDNAScreen: no signed-in user, cannot save');
      setSaveError(t('bridal_dna.sign_in_again'));
      setSaving(false);
      return;
    }

    const { error } = await saveBridalDNA(userId, {
      energy_anchor: getSingle(answers, 'energy_anchor'),
      construction_priority: getSingle(answers, 'construction_priority'),
      budget_range: getSingle(answers, 'budget_range'),
      silhouette: getMulti(answers, 'silhouette'),
      detail_draw: getMulti(answers, 'detail_draw'),
      inspiration_source: getMulti(answers, 'inspiration_source'),
      non_negotiables: getMulti(answers, 'non_negotiables'),
      soul_weight: getSingle(answers, 'soul_weight'),
    });

    if (error) {
      logger.error('BridalDNAScreen: save failed', error);
      setSaveError(t('bridal_dna.save_failed'));
      setSaving(false);
    } else {
      setSaving(false);
      setSubmitted(true);
    }
  }

  // ── Result placeholder ────────────────────────────────────────────────────
  if (submitted) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t('bridal_dna.title')}</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.resultContainer}>
          <Ionicons name="sparkles" size={56} color={colors.accent} />
          <Text style={styles.resultTitle}>{t('bridal_dna.all_set')}</Text>
          <Text style={styles.resultSubtitle}>{t('bridal_dna.results_soon')}</Text>
          <TouchableOpacity
            style={styles.doneButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.8}
          >
            <Text style={styles.doneButtonText}>{t('bridal_dna.back_to_profile')}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── Quiz ──────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('bridal_dna.title')}</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Progress */}
      <View style={styles.progressContainer}>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${((currentQ + 1) / QUESTIONS.length) * 100}%` }]} />
        </View>
        <Text style={styles.progressLabel}>{currentQ + 1} / {QUESTIONS.length}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.questionText}>{questionLabel(question)}</Text>

        {question.type === 'multi' && (
          <Text style={styles.maxHint}>
            {t('bridal_dna.select_up_to').replace('{n}', String(question.maxSelect ?? ''))}
          </Text>
        )}

        <View style={styles.optionsList}>
          {question.options.map((option, index) => {
            const isSelected = question.type === 'single'
              ? getSingle(answers, question.id) === option
              : getMulti(answers, question.id).includes(option);

            return (
              <TouchableOpacity
                key={option}
                style={[styles.optionCard, isSelected && styles.optionCardSelected]}
                onPress={() => {
                  if (question.type === 'single') {
                    setAnswers((prev) => ({ ...prev, [question.id]: option }));
                  } else {
                    setAnswers((prev) => toggleMulti(prev, question.id, option, question.maxSelect ?? 99));
                  }
                }}
                activeOpacity={0.7}
              >
                <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                  {optionLabel(question, index)}
                </Text>
                {isSelected && (
                  <Ionicons name="checkmark-circle" size={20} color={colors.accent} />
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {saveError && <Text style={styles.errorText}>{saveError}</Text>}

        {/* Back / Next / Submit */}
        <View style={styles.navRow}>
          {currentQ > 0 && (
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => setCurrentQ((q) => q - 1)}
              activeOpacity={0.7}
            >
              <Ionicons name="arrow-back" size={18} color={colors.textMuted} />
              <Text style={styles.backButtonText}>{t('bridal_dna.back')}</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[
              styles.nextButton,
              !canAdvance && styles.nextButtonDisabled,
              currentQ === 0 && styles.nextButtonFull,
            ]}
            onPress={() => {
              if (!canAdvance) return;
              if (isLast) {
                handleSubmit();
              } else {
                setCurrentQ((q) => q + 1);
              }
            }}
            activeOpacity={0.8}
            disabled={!canAdvance || saving}
          >
            {saving ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Text style={styles.nextButtonText}>{isLast ? t('bridal_dna.submit') : t('bridal_dna.next')}</Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.canvas },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.canvas,
  },
  headerTitle: { flex: 1, fontSize: 18, fontFamily: fonts.sans700, color: colors.text, textAlign: 'center' },
  headerSpacer: { width: 24 },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  progressTrack: {
    flex: 1,
    height: 4,
    backgroundColor: colors.surfaceMuted,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: colors.accent, borderRadius: 2 },
  progressLabel: { fontFamily: fonts.sans400, fontSize: 12, color: colors.textMuted, width: 36, textAlign: 'right' },
  scroll: { padding: 20 },
  questionText: { fontSize: 20, fontFamily: fonts.serif700, color: colors.text, marginBottom: 8, lineHeight: 28 },
  maxHint: { fontFamily: fonts.sans400, fontSize: 13, color: colors.textMuted, marginBottom: 20 },
  optionsList: { gap: 10, marginTop: 12 },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.card,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  optionCardSelected: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  optionText: { fontFamily: fonts.sans400, fontSize: 15, color: colors.text, flex: 1 },
  optionTextSelected: { color: colors.accent, fontFamily: fonts.sans600 },
  navRow: { flexDirection: 'row', gap: 12, marginTop: 32 },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  backButtonText: { fontFamily: fonts.sans400, fontSize: 15, color: colors.textMuted },
  nextButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 15,
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
  },
  nextButtonFull: { flex: 1 },
  nextButtonDisabled: { backgroundColor: colors.surfaceMuted },
  nextButtonText: { fontSize: 16, fontFamily: fonts.sans600, color: colors.white },
  errorText: { fontFamily: fonts.sans400, fontSize: 14, color: colors.error, textAlign: 'center', marginTop: 12 },
  resultContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 16,
  },
  resultTitle: { fontSize: 24, fontFamily: fonts.serif700, color: colors.text },
  resultSubtitle: { fontFamily: fonts.sans400, fontSize: 16, color: colors.textMuted, textAlign: 'center', lineHeight: 24 },
  doneButton: {
    marginTop: 16,
    backgroundColor: colors.accent,
    paddingVertical: 15,
    paddingHorizontal: 48,
    borderRadius: radii.pill,
  },
  doneButtonText: { fontSize: 16, fontFamily: fonts.sans600, color: colors.white },
});
