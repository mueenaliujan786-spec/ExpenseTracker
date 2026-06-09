import React, { useMemo, useState, useEffect } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  SafeAreaView, StatusBar, Alert, ScrollView,
  RefreshControl, Dimensions, TextInput, Modal,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../context/AuthContext';
import { useExpenses } from '../context/ExpenseContext';

const SCREEN_WIDTH = Dimensions.get('window').width;
const CATEGORIES = ['All', 'Food', 'Transport', 'Shopping', 'Bills', 'Health', 'Other'];
const CATEGORY_COLORS = {
  Food: '#FF6B6B', Transport: '#4ECDC4', Shopping: '#FFE66D',
  Bills: '#A29BFE', Health: '#6BCB77', Other: '#FFA500',
};
const CATEGORY_ICONS = {
  Food: '🍔', Transport: '🚗', Shopping: '🛍️',
  Bills: '📄', Health: '💊', Other: '📦',
};
const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
];

// ── EXPENSE CARD ──────────────────────────────────────────────────────────────
const ExpenseCard = ({ item, onDelete }) => {
  const color = CATEGORY_COLORS[item.category] || '#888';
  const icon = CATEGORY_ICONS[item.category] || '💰';
  const date = new Date(item.date).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
  const handleDelete = () => {
    Alert.alert('Delete Expense', `Remove "${item.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => onDelete(item.id) },
    ]);
  };
  return (
    <View style={styles.card}>
      <View style={[styles.categoryDot, { backgroundColor: color }]}>
        <Text style={styles.categoryIcon}>{icon}</Text>
      </View>
      <View style={styles.cardContent}>
        <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
        <Text style={styles.cardMeta}>{item.category} · {date}</Text>
        {item.note ? <Text style={styles.cardNote} numberOfLines={1}>{item.note}</Text> : null}
      </View>
      <View style={styles.cardRight}>
        <Text style={styles.cardAmount}>- PKR {item.amount.toLocaleString()}</Text>
        <TouchableOpacity onPress={handleDelete} style={styles.deleteBtn}>
          <Text style={styles.deleteIcon}>🗑️</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

// ── PERCENTAGE BAR ────────────────────────────────────────────────────────────
const PercentageBar = ({ spent, salary }) => {
  if (!salary || salary <= 0) return null;
  const spentPct = Math.min((spent / salary) * 100, 100);
  const remainPct = Math.max(100 - spentPct, 0);
  const remaining = salary - spent;
  const isOverBudget = spent > salary;
  const barColor = spentPct >= 90 ? '#FF5252' : spentPct >= 70 ? '#FFB300' : '#4CAF50';
  return (
    <View style={styles.budgetCard}>
      <View style={styles.budgetRow}>
        <View>
          <Text style={styles.budgetLabel}>Remaining Balance</Text>
          <Text style={[styles.budgetRemaining, { color: isOverBudget ? '#FF5252' : '#4CAF50' }]}>
            {isOverBudget ? '- ' : ''}PKR {Math.abs(remaining).toLocaleString()}
          </Text>
        </View>
        <View style={styles.pctCircle}>
          <Text style={[styles.pctNumber, { color: isOverBudget ? '#FF5252' : '#4CAF50' }]}>
            {isOverBudget ? '0' : Math.round(remainPct)}%
          </Text>
          <Text style={styles.pctLabel}>left</Text>
        </View>
      </View>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${spentPct}%`, backgroundColor: barColor }]} />
      </View>
      <View style={styles.budgetLegend}>
        <Text style={styles.legendSpent}>🔴 Spent: PKR {spent.toLocaleString()} ({Math.round(spentPct)}%)</Text>
        <Text style={styles.legendRemain}>🟢 Left: PKR {Math.max(remaining, 0).toLocaleString()}</Text>
      </View>
      {isOverBudget && (
        <View style={styles.overBudgetBadge}>
          <Text style={styles.overBudgetText}>⚠️ Over budget by PKR {Math.abs(remaining).toLocaleString()}</Text>
        </View>
      )}
    </View>
  );
};

// ── CATEGORY BAR CHART ────────────────────────────────────────────────────────
const CategoryChart = ({ expensesByCategory, totalSpent }) => {
  const entries = Object.entries(expensesByCategory);
  if (!entries.length) return null;
  const maxVal = Math.max(...entries.map(([, v]) => v));
  return (
    <View style={styles.chartContainer}>
      <Text style={styles.chartTitle}>📊 Spending by Category</Text>
      {entries.map(([cat, amt]) => {
        const barPct = maxVal > 0 ? (amt / maxVal) * 100 : 0;
        const ofTotal = totalSpent > 0 ? Math.round((amt / totalSpent) * 100) : 0;
        return (
          <View key={cat} style={styles.chartRow}>
            <Text style={styles.chartLabel}>{CATEGORY_ICONS[cat]} {cat}</Text>
            <View style={styles.barTrack}>
              <View style={[
                styles.barFill,
                { width: `${barPct}%`, backgroundColor: CATEGORY_COLORS[cat] || '#888' }
              ]} />
            </View>
            <Text style={styles.chartPct}>{ofTotal}%</Text>
          </View>
        );
      })}
    </View>
  );
};

// ── HOME SCREEN ───────────────────────────────────────────────────────────────
const HomeScreen = () => {
  const { user } = useAuth();
  const { expenses, deleteExpense, reload } = useExpenses();
  const [refreshing, setRefreshing] = useState(false);

  // ── Month navigation state
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [showAllTime, setShowAllTime] = useState(false);

  // ── Category filter — LOCAL to HomeScreen, resets when month changes
  const [activeFilter, setActiveFilter] = useState('All');

  // ── Per-month salary
  const [salary, setSalary] = useState(0);
  const [salaryInput, setSalaryInput] = useState('');
  const [showSalaryModal, setShowSalaryModal] = useState(false);

  // Reset category filter when month changes so expenses always show
  useEffect(() => {
    setActiveFilter('All');
  }, [selectedMonth, selectedYear, showAllTime]);

  // Unique key per user per month
  const salaryKey = `salary_${user?.id}_${selectedYear}_${selectedMonth}`;

  // Load salary for selected month, carry forward from previous if not set
  useEffect(() => {
    const loadSalary = async () => {
      try {
        // Check current month first
        const saved = await AsyncStorage.getItem(salaryKey);
        if (saved !== null) {
          setSalary(parseFloat(saved));
          return;
        }
        // Carry forward: look back up to 24 months
        let checkYear = selectedYear;
        let checkMonth = selectedMonth - 1;
        for (let i = 0; i < 24; i++) {
          if (checkMonth < 0) { checkMonth = 11; checkYear--; }
          const prevKey = `salary_${user?.id}_${checkYear}_${checkMonth}`;
          const prevSaved = await AsyncStorage.getItem(prevKey);
          if (prevSaved !== null) {
            setSalary(parseFloat(prevSaved));
            return;
          }
          checkMonth--;
        }
        setSalary(0);
      } catch (e) {}
    };
    if (user) loadSalary();
  }, [user, selectedMonth, selectedYear]);

  const openSalaryModal = () => {
    setSalaryInput(salary > 0 ? salary.toString() : '');
    setShowSalaryModal(true);
  };

  // Save salary ONLY for this specific month
  const saveSalary = async () => {
    const val = parseFloat(salaryInput);
    if (!salaryInput || isNaN(val) || val <= 0) {
      Alert.alert('Invalid', 'Please enter a valid salary amount');
      return;
    }
    try {
      await AsyncStorage.setItem(salaryKey, val.toString());
      setSalary(val);
      setShowSalaryModal(false);
      setSalaryInput('');
    } catch (e) {
      Alert.alert('Error', 'Could not save salary');
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  };

  const goToPrevMonth = () => {
    if (selectedMonth === 0) { setSelectedMonth(11); setSelectedYear(y => y - 1); }
    else setSelectedMonth(m => m - 1);
  };

  const goToNextMonth = () => {
    if (selectedMonth === 11) { setSelectedMonth(0); setSelectedYear(y => y + 1); }
    else setSelectedMonth(m => m + 1);
  };

  // ── EXPENSES FOR SELECTED MONTH ONLY
  const monthlyExpenses = useMemo(() => {
    if (showAllTime) return expenses;
    return expenses.filter(e => {
      const d = new Date(e.date);
      return d.getMonth() === selectedMonth && d.getFullYear() === selectedYear;
    });
  }, [expenses, selectedMonth, selectedYear, showAllTime]);

  // ── CATEGORY FILTER applied on top of monthly expenses
  const filteredExpenses = useMemo(() => {
    if (activeFilter === 'All') return monthlyExpenses;
    return monthlyExpenses.filter(e => e.category === activeFilter);
  }, [monthlyExpenses, activeFilter]);

  // ── TOTALS for the month
  const monthlyTotal = useMemo(
    () => monthlyExpenses.reduce((sum, e) => sum + e.amount, 0),
    [monthlyExpenses]
  );

  // ── CATEGORY BREAKDOWN for chart — always from monthlyExpenses (not filtered)
  const monthlyByCategory = useMemo(() => {
    return monthlyExpenses.reduce((acc, e) => {
      acc[e.category] = (acc[e.category] || 0) + e.amount;
      return acc;
    }, {});
  }, [monthlyExpenses]);

  const topCategory = useMemo(() => {
    const entries = Object.entries(monthlyByCategory);
    if (!entries.length) return null;
    return entries.reduce((a, b) => (a[1] > b[1] ? a : b));
  }, [monthlyByCategory]);

  const ListHeader = () => (
    <View>
      {/* TOP BAR */}
      <View style={styles.topBar}>
        <View>
          <Text style={styles.greeting}>Hello, {user?.name?.split(' ')[0]} 👋</Text>
          <Text style={styles.subGreeting}>Here's your spending overview</Text>
        </View>
      </View>

      {/* SALARY BANNER */}
      <TouchableOpacity style={styles.salaryBanner} onPress={openSalaryModal} activeOpacity={0.8}>
        <View>
          <Text style={styles.salaryBannerLabel}>
            💰 Salary — {MONTH_NAMES[selectedMonth]} {selectedYear}
          </Text>
          <Text style={styles.salaryBannerAmount}>
            {salary > 0 ? `PKR ${salary.toLocaleString()}` : 'Tap to set salary for this month'}
          </Text>
        </View>
        <View style={styles.editSalaryBtn}>
          <Text style={styles.editSalaryText}>✏️ Edit</Text>
        </View>
      </TouchableOpacity>

      {/* MONTH SELECTOR */}
      <View style={styles.monthSelector}>
        <TouchableOpacity onPress={goToPrevMonth} style={styles.monthArrow} disabled={showAllTime}>
          <Text style={[styles.monthArrowText, showAllTime && styles.disabledText]}>‹</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.monthCenter} onPress={() => setShowAllTime(p => !p)}>
          <Text style={styles.monthText}>
            {showAllTime ? '📅 All Time' : `${MONTH_NAMES[selectedMonth]} ${selectedYear}`}
          </Text>
          <Text style={styles.monthToggleHint}>
            {showAllTime ? 'Tap to filter by month' : 'Tap for all time'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={goToNextMonth} style={styles.monthArrow} disabled={showAllTime}>
          <Text style={[styles.monthArrowText, showAllTime && styles.disabledText]}>›</Text>
        </TouchableOpacity>
      </View>

      {/* TOTAL CARD */}
      <View style={styles.totalCard}>
        <Text style={styles.totalLabel}>
          {showAllTime ? 'Total Spent (All Time)' : `Total Spent in ${MONTH_NAMES[selectedMonth]} ${selectedYear}`}
        </Text>
        <Text style={styles.totalAmount}>PKR {monthlyTotal.toLocaleString()}</Text>
        {topCategory && (
          <Text style={styles.topCategoryText}>
            Top: {topCategory[0]} — PKR {topCategory[1].toLocaleString()}
          </Text>
        )}
        <Text style={styles.expenseCount}>{monthlyExpenses.length} transactions</Text>
      </View>

      {/* REMAINING BALANCE — only in monthly view with salary set */}
      {salary > 0 && !showAllTime && (
        <PercentageBar spent={monthlyTotal} salary={salary} />
      )}

      {/* CATEGORY CHART — only shows if there are expenses this month */}
      {Object.keys(monthlyByCategory).length > 0 && (
        <CategoryChart expensesByCategory={monthlyByCategory} totalSpent={monthlyTotal} />
      )}

      {/* CATEGORY CHIPS */}
      {Object.keys(monthlyByCategory).length > 0 && (
        <View style={styles.categoryRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {Object.entries(monthlyByCategory).map(([cat, amt]) => (
              <View key={cat} style={[styles.catChip, { borderLeftColor: CATEGORY_COLORS[cat] }]}>
                <Text style={styles.catChipIcon}>{CATEGORY_ICONS[cat]}</Text>
                <Text style={styles.catChipName}>{cat}</Text>
                <Text style={styles.catChipAmt}>PKR {amt.toLocaleString()}</Text>
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      {/* FILTER TABS */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}
        style={styles.filterScroll} contentContainerStyle={styles.filterContent}>
        {CATEGORIES.map(cat => (
          <TouchableOpacity key={cat}
            style={[styles.filterTab, activeFilter === cat && styles.filterTabActive]}
            onPress={() => setActiveFilter(cat)}>
            <Text style={[styles.filterTabText, activeFilter === cat && styles.filterTabTextActive]}>
              {cat !== 'All' ? `${CATEGORY_ICONS[cat]} ` : ''}{cat}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          {activeFilter === 'All' ? `${MONTH_NAMES[selectedMonth]} Expenses` : `${activeFilter} Expenses`}
        </Text>
        <Text style={styles.sectionCount}>{filteredExpenses.length} items</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8F9FF" />

      {/* SALARY MODAL */}
      <Modal visible={showSalaryModal} transparent animationType="slide" onRequestClose={() => setShowSalaryModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>💰 Set Salary</Text>
            <Text style={styles.modalSubtitle}>
              For {MONTH_NAMES[selectedMonth]} {selectedYear} only. Other months unchanged.
            </Text>
            <View style={styles.modalInputRow}>
              <Text style={styles.modalCurrency}>PKR</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. 50000"
                placeholderTextColor="#BDBDBD"
                value={salaryInput}
                onChangeText={setSalaryInput}
                keyboardType="numeric"
                autoFocus
              />
            </View>
            {salary > 0 && (
              <Text style={styles.currentSalary}>Current: PKR {salary.toLocaleString()}</Text>
            )}
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.modalCancel}
                onPress={() => { setShowSalaryModal(false); setSalaryInput(''); }}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSave} onPress={saveSalary}>
                <Text style={styles.modalSaveText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <FlatList
        data={filteredExpenses}
        renderItem={({ item }) => <ExpenseCard item={item} onDelete={deleteExpense} />}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>📭</Text>
            <Text style={styles.emptyTitle}>No expenses found</Text>
            <Text style={styles.emptySubtitle}>
              {showAllTime
                ? 'Tap the + tab below to add your first expense'
                : `No expenses in ${MONTH_NAMES[selectedMonth]} ${selectedYear}`}
            </Text>
          </View>
        }
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#6C63FF']} />}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8F9FF' },
  listContent: { paddingBottom: 30 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 10 },
  greeting: { fontSize: 20, fontWeight: '800', color: '#1A1A2E' },
  subGreeting: { fontSize: 13, color: '#888', marginTop: 2 },
  salaryBanner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#FFFFFF', marginHorizontal: 20, marginBottom: 10, borderRadius: 14, padding: 14, borderWidth: 1.5, borderColor: '#E8E8F0', elevation: 1 },
  salaryBannerLabel: { fontSize: 11, color: '#888', fontWeight: '600' },
  salaryBannerAmount: { fontSize: 18, fontWeight: '800', color: '#1A1A2E', marginTop: 2 },
  editSalaryBtn: { backgroundColor: '#F0EEFF', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8 },
  editSalaryText: { color: '#6C63FF', fontWeight: '700', fontSize: 13 },
  monthSelector: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 20, marginBottom: 8, backgroundColor: '#FFFFFF', borderRadius: 14, borderWidth: 1.5, borderColor: '#E8E8F0', elevation: 1, overflow: 'hidden' },
  monthArrow: { paddingVertical: 12, paddingHorizontal: 18 },
  monthArrowText: { fontSize: 24, color: '#6C63FF', fontWeight: '700' },
  disabledText: { color: '#CCC' },
  monthCenter: { flex: 1, alignItems: 'center', paddingVertical: 10 },
  monthText: { fontSize: 15, fontWeight: '800', color: '#1A1A2E' },
  monthToggleHint: { fontSize: 10, color: '#999', marginTop: 2 },
  totalCard: { backgroundColor: '#6C63FF', marginHorizontal: 20, marginVertical: 12, borderRadius: 20, padding: 22, elevation: 6, shadowColor: '#6C63FF', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10 },
  totalLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: '600' },
  totalAmount: { color: '#FFFFFF', fontSize: 34, fontWeight: '900', marginTop: 4 },
  topCategoryText: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 8 },
  expenseCount: { color: 'rgba(255,255,255,0.6)', fontSize: 11, marginTop: 4 },
  budgetCard: { backgroundColor: '#FFFFFF', marginHorizontal: 20, marginBottom: 12, borderRadius: 16, padding: 16, elevation: 2 },
  budgetRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  budgetLabel: { fontSize: 11, color: '#888', fontWeight: '600' },
  budgetRemaining: { fontSize: 22, fontWeight: '900', marginTop: 2 },
  pctCircle: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#F0EEFF', alignItems: 'center', justifyContent: 'center' },
  pctNumber: { fontSize: 16, fontWeight: '900' },
  pctLabel: { fontSize: 9, color: '#999', marginTop: 1 },
  progressTrack: { height: 12, backgroundColor: '#F0F0F8', borderRadius: 6, overflow: 'hidden', marginBottom: 10 },
  progressFill: { height: 12, borderRadius: 6 },
  budgetLegend: { flexDirection: 'row', justifyContent: 'space-between' },
  legendSpent: { fontSize: 11, color: '#E53935', fontWeight: '600' },
  legendRemain: { fontSize: 11, color: '#4CAF50', fontWeight: '600' },
  overBudgetBadge: { backgroundColor: '#FFF0F0', borderRadius: 8, padding: 8, marginTop: 10, alignItems: 'center' },
  overBudgetText: { color: '#E53935', fontWeight: '700', fontSize: 12 },
  chartContainer: { backgroundColor: '#FFFFFF', marginHorizontal: 20, marginBottom: 12, borderRadius: 16, padding: 16, elevation: 2 },
  chartTitle: { fontSize: 13, fontWeight: '800', color: '#1A1A2E', marginBottom: 14 },
  chartRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  chartLabel: { fontSize: 11, color: '#555', width: 90, fontWeight: '600' },
  barTrack: { flex: 1, height: 10, backgroundColor: '#F0F0F8', borderRadius: 5, marginHorizontal: 6, overflow: 'hidden' },
  barFill: { height: 10, borderRadius: 5 },
  chartPct: { fontSize: 11, color: '#888', width: 35, textAlign: 'right', fontWeight: '700' },
  categoryRow: { paddingLeft: 20, marginBottom: 8 },
  catChip: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 12, marginRight: 10, borderLeftWidth: 4, minWidth: 100, elevation: 2 },
  catChipIcon: { fontSize: 18, marginBottom: 4 },
  catChipName: { fontSize: 11, color: '#888', fontWeight: '600' },
  catChipAmt: { fontSize: 13, color: '#1A1A2E', fontWeight: '800', marginTop: 2 },
  filterScroll: { paddingLeft: 20 },
  filterContent: { paddingRight: 20, paddingVertical: 8 },
  filterTab: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#FFFFFF', marginRight: 8, borderWidth: 1.5, borderColor: '#E8E8F0' },
  filterTabActive: { backgroundColor: '#6C63FF', borderColor: '#6C63FF' },
  filterTabText: { fontSize: 13, color: '#888', fontWeight: '600' },
  filterTabTextActive: { color: '#FFFFFF' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 8, paddingBottom: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#1A1A2E' },
  sectionCount: { fontSize: 12, color: '#999' },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', marginHorizontal: 20, marginVertical: 5, borderRadius: 14, padding: 14, elevation: 2 },
  categoryDot: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  categoryIcon: { fontSize: 20 },
  cardContent: { flex: 1 },
  cardTitle: { fontSize: 14, fontWeight: '700', color: '#1A1A2E' },
  cardMeta: { fontSize: 11, color: '#999', marginTop: 2 },
  cardNote: { fontSize: 11, color: '#BBB', marginTop: 1 },
  cardRight: { alignItems: 'flex-end' },
  cardAmount: { fontSize: 15, fontWeight: '800', color: '#E53935' },
  deleteBtn: { marginTop: 6 },
  deleteIcon: { fontSize: 16 },
  emptyContainer: { alignItems: 'center', paddingTop: 60 },
  emptyEmoji: { fontSize: 56, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#1A1A2E' },
  emptySubtitle: { fontSize: 14, color: '#999', textAlign: 'center', marginTop: 6, paddingHorizontal: 40 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalBox: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 28, paddingBottom: 40 },
  modalTitle: { fontSize: 20, fontWeight: '800', color: '#1A1A2E', marginBottom: 6 },
  modalSubtitle: { fontSize: 13, color: '#888', marginBottom: 20 },
  modalInputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8F9FF', borderRadius: 12, borderWidth: 1.5, borderColor: '#E8E8F0', marginBottom: 10 },
  modalCurrency: { paddingLeft: 16, paddingRight: 8, fontSize: 16, fontWeight: '700', color: '#6C63FF' },
  modalInput: { flex: 1, paddingVertical: 14, paddingRight: 16, fontSize: 18, color: '#1A1A2E', fontWeight: '700' },
  currentSalary: { fontSize: 12, color: '#999', marginBottom: 16 },
  modalBtns: { flexDirection: 'row', gap: 12, marginTop: 10 },
  modalCancel: { flex: 1, paddingVertical: 14, borderRadius: 12, borderWidth: 1.5, borderColor: '#E8E8F0', alignItems: 'center' },
  modalCancelText: { color: '#888', fontWeight: '700', fontSize: 15 },
  modalSave: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: '#6C63FF', alignItems: 'center' },
  modalSaveText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
});

export default HomeScreen;