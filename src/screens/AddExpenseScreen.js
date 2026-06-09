
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  StatusBar,
} from 'react-native';
import { useExpenses } from '../context/ExpenseContext';

const CATEGORIES = [
  { name: 'Food', icon: '🍔', color: '#FF6B6B' },
  { name: 'Transport', icon: '🚗', color: '#4ECDC4' },
  { name: 'Shopping', icon: '🛍️', color: '#FFE66D' },
  { name: 'Bills', icon: '📄', color: '#A29BFE' },
  { name: 'Health', icon: '💊', color: '#6BCB77' },
  { name: 'Other', icon: '📦', color: '#FFA500' },
];

const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
];

const AddExpenseScreen = () => {
  const now = new Date();

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [note, setNote] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // ── Month/Year selector (replaces manual date typing) ──
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());

  const { addExpense } = useExpenses();

  const goToPrevMonth = () => {
    if (selectedMonth === 0) { setSelectedMonth(11); setSelectedYear(y => y - 1); }
    else setSelectedMonth(m => m - 1);
  };

  const goToNextMonth = () => {
    if (selectedMonth === 11) { setSelectedMonth(0); setSelectedYear(y => y + 1); }
    else setSelectedMonth(m => m + 1);
  };

  // ── Validation ──────────────────────────────────────────────────────────────
  const validate = () => {
    const e = {};
    if (!title.trim()) e.title = 'Title is required';
    if (!amount) {
      e.amount = 'Amount is required';
    } else if (isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      e.amount = 'Enter a valid positive amount';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // ── Submit ──────────────────────────────────────────────────────────────────
  const handleAdd = async () => {
    if (!validate()) return;

    setIsLoading(true);
    try {
      // FIX: Save date as LOCAL noon time of selected month
      // Using noon (12:00) avoids any timezone shift issues
      // e.g. July 2026 → 2026-07-15T12:00:00 (local) → always reads as July
      const expenseDate = new Date(
        selectedYear,
        selectedMonth,
        15, // mid-month day so it's clearly in this month
        12, 0, 0  // noon local time — never shifts across midnight
      ).toISOString();

      const result = await addExpense({
        title: title.trim(),
        amount: parseFloat(amount),
        category,
        note: note.trim(),
        date: expenseDate,
      });

      if (result.success) {
        // Reset form but keep selected month
        setTitle('');
        setAmount('');
        setCategory('Food');
        setNote('');
        Alert.alert(
          '✅ Success',
          `Expense added to ${MONTH_NAMES[selectedMonth]} ${selectedYear}!`
        );
      } else {
        Alert.alert('Error', result.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8F9FF" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* ── HEADER ── */}
          <View style={styles.header}>
            <Text style={styles.title}>Add Expense</Text>
            <Text style={styles.subtitle}>Track a new spending</Text>
          </View>

          {/* ── MONTH SELECTOR (replaces date text input) ── */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Month *</Text>
            <View style={styles.monthSelector}>
              <TouchableOpacity onPress={goToPrevMonth} style={styles.monthArrow}>
                <Text style={styles.monthArrowText}>‹</Text>
              </TouchableOpacity>
              <View style={styles.monthCenter}>
                <Text style={styles.monthText}>
                  {MONTH_NAMES[selectedMonth]} {selectedYear}
                </Text>
                <Text style={styles.monthHint}>Expense will be added to this month</Text>
              </View>
              <TouchableOpacity onPress={goToNextMonth} style={styles.monthArrow}>
                <Text style={styles.monthArrowText}>›</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* ── TITLE FIELD ── */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Expense Title *</Text>
            <TextInput
              style={[styles.input, errors.title && styles.inputError]}
              placeholder="e.g. Lunch at Café"
              placeholderTextColor="#BDBDBD"
              value={title}
              onChangeText={(t) => { setTitle(t); setErrors(e => ({ ...e, title: null })); }}
              autoCapitalize="sentences"
              autoCorrect={false}
            />
            {errors.title ? <Text style={styles.errorText}>{errors.title}</Text> : null}
          </View>

          {/* ── AMOUNT FIELD ── */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Amount (PKR) *</Text>
            <View style={[styles.amountRow, errors.amount && styles.inputError]}>
              <Text style={styles.currency}>PKR</Text>
              <TextInput
                style={styles.amountInput}
                placeholder="0.00"
                placeholderTextColor="#BDBDBD"
                value={amount}
                onChangeText={(t) => { setAmount(t); setErrors(e => ({ ...e, amount: null })); }}
                keyboardType="numeric"
              />
            </View>
            {errors.amount ? <Text style={styles.errorText}>{errors.amount}</Text> : null}
          </View>

          {/* ── CATEGORY SELECTOR ── */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Category</Text>
            <View style={styles.categoryGrid}>
              {CATEGORIES.map(cat => (
                <TouchableOpacity
                  key={cat.name}
                  style={[
                    styles.catBtn,
                    category === cat.name && {
                      ...styles.catBtnActive,
                      borderColor: cat.color,
                      backgroundColor: cat.color + '22',
                    },
                  ]}
                  onPress={() => setCategory(cat.name)}
                >
                  <Text style={styles.catBtnIcon}>{cat.icon}</Text>
                  <Text style={[
                    styles.catBtnText,
                    category === cat.name && { color: cat.color, fontWeight: '700' }
                  ]}>
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* ── NOTE FIELD ── */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Note (Optional)</Text>
            <TextInput
              style={[styles.input, styles.noteInput]}
              placeholder="Add a note..."
              placeholderTextColor="#BDBDBD"
              value={note}
              onChangeText={setNote}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>

          {/* ── PREVIEW CARD ── */}
          {(title || amount) ? (
            <View style={styles.previewCard}>
              <Text style={styles.previewLabel}>Preview</Text>
              <View style={styles.previewContent}>
                <Text style={styles.previewTitle}>{title || 'Expense title'}</Text>
                <Text style={styles.previewAmount}>
                  PKR {parseFloat(amount || 0).toLocaleString()}
                </Text>
              </View>
              <Text style={styles.previewMeta}>
                {category} · {MONTH_NAMES[selectedMonth]} {selectedYear}
              </Text>
            </View>
          ) : null}

          {/* ── SUBMIT BUTTON ── */}
          <TouchableOpacity
            style={[styles.btnAdd, isLoading && styles.btnDisabled]}
            onPress={handleAdd}
            disabled={isLoading}
            activeOpacity={0.85}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.btnText}>
                💾 Save to {MONTH_NAMES[selectedMonth]}
              </Text>
            )}
          </TouchableOpacity>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8F9FF' },
  scroll: { paddingHorizontal: 24, paddingBottom: 40 },
  header: { paddingTop: 20, marginBottom: 24 },
  title: { fontSize: 26, fontWeight: '800', color: '#1A1A2E' },
  subtitle: { fontSize: 14, color: '#888', marginTop: 4 },
  fieldGroup: { marginBottom: 20 },
  label: {
    fontSize: 12, fontWeight: '700', color: '#555',
    marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5,
  },

  // Month selector
  monthSelector: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FFFFFF', borderRadius: 14,
    borderWidth: 1.5, borderColor: '#6C63FF', overflow: 'hidden',
    elevation: 2,
  },
  monthArrow: { paddingVertical: 14, paddingHorizontal: 20 },
  monthArrowText: { fontSize: 26, color: '#6C63FF', fontWeight: '700' },
  monthCenter: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  monthText: { fontSize: 16, fontWeight: '800', color: '#1A1A2E' },
  monthHint: { fontSize: 10, color: '#999', marginTop: 3 },

  input: {
    backgroundColor: '#FFFFFF', borderRadius: 12,
    paddingHorizontal: 16, paddingVertical: 13,
    fontSize: 15, color: '#1A1A2E',
    borderWidth: 1.5, borderColor: '#E8E8F0', elevation: 1,
  },
  inputError: { borderColor: '#FF5252' },
  noteInput: { height: 80, textAlignVertical: 'top', paddingTop: 12 },
  amountRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FFFFFF', borderRadius: 12,
    borderWidth: 1.5, borderColor: '#E8E8F0', elevation: 1,
  },
  currency: { paddingLeft: 16, paddingRight: 8, fontSize: 15, fontWeight: '700', color: '#6C63FF' },
  amountInput: {
    flex: 1, paddingVertical: 13, paddingRight: 16,
    fontSize: 16, color: '#1A1A2E', fontWeight: '700',
  },
  errorText: { color: '#FF5252', fontSize: 12, marginTop: 4 },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  catBtn: {
    width: '30%', alignItems: 'center', paddingVertical: 12,
    borderRadius: 12, borderWidth: 1.5, borderColor: '#E8E8F0', backgroundColor: '#FFFFFF',
  },
  catBtnActive: { borderWidth: 2 },
  catBtnIcon: { fontSize: 22, marginBottom: 4 },
  catBtnText: { fontSize: 11, color: '#888', fontWeight: '600' },
  previewCard: {
    backgroundColor: '#F0EEFF', borderRadius: 14, padding: 16,
    marginBottom: 16, borderLeftWidth: 4, borderLeftColor: '#6C63FF',
  },
  previewLabel: {
    fontSize: 10, fontWeight: '700', color: '#6C63FF',
    textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8,
  },
  previewContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  previewTitle: { fontSize: 15, fontWeight: '700', color: '#1A1A2E', flex: 1 },
  previewAmount: { fontSize: 18, fontWeight: '900', color: '#6C63FF' },
  previewMeta: { fontSize: 11, color: '#888', marginTop: 4 },
  btnAdd: {
    backgroundColor: '#6C63FF', borderRadius: 14, paddingVertical: 16,
    alignItems: 'center', elevation: 4,
    shadowColor: '#6C63FF', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8,
  },
  btnDisabled: { opacity: 0.7 },
  btnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});

export default AddExpenseScreen;