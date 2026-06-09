import React, { useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Alert,
  StatusBar,
  Dimensions,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useExpenses } from '../context/ExpenseContext';

const SCREEN_WIDTH = Dimensions.get('window').width;

const MONTH_NAMES = [
  'Jan','Feb','Mar','Apr','May','Jun',
  'Jul','Aug','Sep','Oct','Nov','Dec'
];

const CATEGORY_COLORS = {
  Food: '#FF6B6B',
  Transport: '#4ECDC4',
  Shopping: '#FFE66D',
  Bills: '#A29BFE',
  Health: '#6BCB77',
  Other: '#FFA500',
};

const CATEGORY_ICONS = {
  Food: '🍔',
  Transport: '🚗',
  Shopping: '🛍️',
  Bills: '📄',
  Health: '💊',
  Other: '📦',
};

const ProfileScreen = () => {
  const { user, logout } = useAuth();
  const { expenses, totalExpenses, expensesByCategory } = useExpenses();

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out of your account?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => { await logout(); },
        },
      ]
    );
  };

  const totalEntries = expenses.length;
  const avgExpense = totalEntries > 0 ? (totalExpenses / totalEntries).toFixed(0) : 0;
  const topCategory = Object.entries(expensesByCategory).sort((a, b) => b[1] - a[1])[0];

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()
    : '?';

  // ── Build monthly breakdown from all expenses ─────────────────────────────
  const monthlyBreakdown = useMemo(() => {
    const map = {};
    expenses.forEach(e => {
      const d = new Date(e.date);
      const key = `${d.getFullYear()}_${d.getMonth()}`;
      if (!map[key]) {
        map[key] = {
          key,
          year: d.getFullYear(),
          month: d.getMonth(),
          total: 0,
          count: 0,
          byCategory: {},
        };
      }
      map[key].total += e.amount;
      map[key].count += 1;
      map[key].byCategory[e.category] = (map[key].byCategory[e.category] || 0) + e.amount;
    });
    // Sort by most recent first
    return Object.values(map).sort((a, b) =>
      b.year !== a.year ? b.year - a.year : b.month - a.month
    );
  }, [expenses]);

  const maxMonthlyTotal = useMemo(
    () => Math.max(...monthlyBreakdown.map(m => m.total), 1),
    [monthlyBreakdown]
  );

  // ── Components ─────────────────────────────────────────────────────────────
  const StatCard = ({ label, value, icon }) => (
    <View style={styles.statCard}>
      <Text style={styles.statIcon}>{icon}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );

  const InfoRow = ({ icon, label, value }) => (
    <View style={styles.infoRow}>
      <Text style={styles.infoIcon}>{icon}</Text>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );

  // Monthly bar card with category breakdown
  const MonthCard = ({ data }) => {
    const barPct = maxMonthlyTotal > 0 ? (data.total / maxMonthlyTotal) * 100 : 0;
    const categoryEntries = Object.entries(data.byCategory).sort((a, b) => b[1] - a[1]);
    const barColor =
      barPct >= 90 ? '#FF5252' : barPct >= 60 ? '#FFB300' : '#6C63FF';

    return (
      <View style={styles.monthCard}>
        {/* Month header */}
        <View style={styles.monthCardHeader}>
          <View>
            <Text style={styles.monthCardTitle}>
              {MONTH_NAMES[data.month]} {data.year}
            </Text>
            <Text style={styles.monthCardCount}>{data.count} transactions</Text>
          </View>
          <Text style={styles.monthCardTotal}>
            PKR {data.total.toLocaleString()}
          </Text>
        </View>

        {/* Main progress bar */}
        <View style={styles.monthBarTrack}>
          <View style={[styles.monthBarFill, { width: `${barPct}%`, backgroundColor: barColor }]} />
        </View>

        {/* Category breakdown bars */}
        <View style={styles.catBreakdown}>
          {categoryEntries.map(([cat, amt]) => {
            const catPct = data.total > 0 ? (amt / data.total) * 100 : 0;
            return (
              <View key={cat} style={styles.catBreakRow}>
                <Text style={styles.catBreakIcon}>{CATEGORY_ICONS[cat] || '📦'}</Text>
                <Text style={styles.catBreakName}>{cat}</Text>
                <View style={styles.catBreakTrack}>
                  <View style={[
                    styles.catBreakFill,
                    { width: `${catPct}%`, backgroundColor: CATEGORY_COLORS[cat] || '#888' }
                  ]} />
                </View>
                <Text style={styles.catBreakAmt}>PKR {amt.toLocaleString()}</Text>
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8F9FF" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* ── PROFILE HEADER ── */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <Text style={styles.userName}>{user?.name}</Text>
          <Text style={styles.userEmail}>{user?.email}</Text>
          <View style={styles.memberBadge}>
            <Text style={styles.memberText}>💼 Active Member</Text>
          </View>
        </View>

        {/* ── STATS ── */}
        <Text style={styles.sectionTitle}>Your Summary</Text>
        <View style={styles.statsRow}>
          <StatCard label="Total Spent" value={`PKR ${totalExpenses.toLocaleString()}`} icon="💰" />
          <StatCard label="Entries" value={totalEntries} icon="📝" />
          <StatCard label="Avg/Entry" value={`PKR ${parseInt(avgExpense).toLocaleString()}`} icon="📊" />
        </View>

        {/* ── MONTHLY BREAKDOWN ── */}
        <Text style={styles.sectionTitle}>Monthly Breakdown</Text>

        {monthlyBreakdown.length === 0 ? (
          <View style={styles.noDataCard}>
            <Text style={styles.noDataEmoji}>📭</Text>
            <Text style={styles.noDataText}>No expenses recorded yet</Text>
          </View>
        ) : (
          <>
            {/* Mini bar chart overview */}
            <View style={styles.overviewChart}>
              <Text style={styles.overviewTitle}>📅 Spending Overview</Text>
              <View style={styles.overviewBars}>
                {[...monthlyBreakdown].reverse().map(data => {
                  const barH = maxMonthlyTotal > 0
                    ? Math.max((data.total / maxMonthlyTotal) * 80, 4)
                    : 4;
                  const barColor =
                    (data.total / maxMonthlyTotal) >= 0.9 ? '#FF5252' :
                    (data.total / maxMonthlyTotal) >= 0.6 ? '#FFB300' : '#6C63FF';
                  return (
                    <View key={data.key} style={styles.overviewBarCol}>
                      <Text style={styles.overviewBarAmt}>
                        {data.total >= 1000 ? `${Math.round(data.total/1000)}k` : data.total}
                      </Text>
                      <View style={styles.overviewBarTrack}>
                        <View style={[
                          styles.overviewBarFill,
                          { height: barH, backgroundColor: barColor }
                        ]} />
                      </View>
                      <Text style={styles.overviewBarLabel}>
                        {MONTH_NAMES[data.month]}
                      </Text>
                      <Text style={styles.overviewBarYear}>
                        {data.year}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* Detailed month cards */}
            {monthlyBreakdown.map(data => (
              <MonthCard key={data.key} data={data} />
            ))}
          </>
        )}

        {/* ── ACCOUNT INFO ── */}
        <Text style={styles.sectionTitle}>Account Details</Text>
        <View style={styles.infoCard}>
          <InfoRow icon="👤" label="Name" value={user?.name || '—'} />
          <View style={styles.divider} />
          <InfoRow icon="📧" label="Email" value={user?.email || '—'} />
          <View style={styles.divider} />
          <InfoRow icon="🆔" label="User ID" value={`#${user?.id?.slice(-6) || '—'}`} />
          {topCategory && (
            <>
              <View style={styles.divider} />
              <InfoRow icon="🏆" label="Top Category" value={topCategory[0]} />
            </>
          )}
        </View>

        {/* ── APP INFO ── */}
        <Text style={styles.sectionTitle}>About</Text>
        <View style={styles.infoCard}>
          <InfoRow icon="📱" label="App Version" value="1.0.0" />
          <View style={styles.divider} />
          <InfoRow icon="⚛️" label="Built With" value="React Native" />
          <View style={styles.divider} />
          <InfoRow icon="🗄️" label="Storage" value="AsyncStorage" />
          <View style={styles.divider} />
          <InfoRow icon="🔐" label="Auth" value="Local (offline)" />
        </View>

        {/* ── LOGOUT BUTTON ── */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.85}>
          <Text style={styles.logoutIcon}>🚪</Text>
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8F9FF' },
  scroll: { paddingHorizontal: 20, paddingBottom: 40 },

  profileCard: {
    alignItems: 'center', backgroundColor: '#6C63FF', borderRadius: 20,
    paddingVertical: 30, marginTop: 16, marginBottom: 20, elevation: 6,
    shadowColor: '#6C63FF', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 10,
  },
  avatar: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.3)', alignItems: 'center',
    justifyContent: 'center', marginBottom: 12, borderWidth: 2.5,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  avatarText: { fontSize: 26, fontWeight: '800', color: '#FFFFFF' },
  userName: { fontSize: 20, fontWeight: '800', color: '#FFFFFF' },
  userEmail: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 3 },
  memberBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 14,
    paddingVertical: 6, borderRadius: 20, marginTop: 10,
  },
  memberText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },

  sectionTitle: { fontSize: 15, fontWeight: '800', color: '#1A1A2E', marginBottom: 10, marginTop: 4 },

  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  statCard: {
    flex: 1, backgroundColor: '#FFFFFF', borderRadius: 14, padding: 14,
    alignItems: 'center', elevation: 2,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 4,
  },
  statIcon: { fontSize: 22, marginBottom: 6 },
  statValue: { fontSize: 13, fontWeight: '800', color: '#1A1A2E', textAlign: 'center' },
  statLabel: { fontSize: 10, color: '#888', marginTop: 2, textAlign: 'center' },

  // Overview bar chart
  overviewChart: {
    backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16,
    marginBottom: 12, elevation: 2,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 4,
  },
  overviewTitle: { fontSize: 13, fontWeight: '800', color: '#1A1A2E', marginBottom: 16 },
  overviewBars: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around' },
  overviewBarCol: { alignItems: 'center', flex: 1 },
  overviewBarAmt: { fontSize: 9, color: '#888', fontWeight: '700', marginBottom: 4 },
  overviewBarTrack: {
    width: 28, height: 80, backgroundColor: '#F0F0F8',
    borderRadius: 6, justifyContent: 'flex-end', overflow: 'hidden',
  },
  overviewBarFill: { width: '100%', borderRadius: 6 },
  overviewBarLabel: { fontSize: 10, color: '#555', fontWeight: '700', marginTop: 6 },
  overviewBarYear: { fontSize: 9, color: '#BBB', marginTop: 1 },

  // No data
  noDataCard: {
    backgroundColor: '#FFFFFF', borderRadius: 16, padding: 30,
    alignItems: 'center', marginBottom: 12, elevation: 2,
  },
  noDataEmoji: { fontSize: 40, marginBottom: 8 },
  noDataText: { fontSize: 14, color: '#999', fontWeight: '600' },

  // Month card
  monthCard: {
    backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16,
    marginBottom: 12, elevation: 2,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 4,
  },
  monthCardHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 10,
  },
  monthCardTitle: { fontSize: 14, fontWeight: '800', color: '#1A1A2E' },
  monthCardCount: { fontSize: 11, color: '#999', marginTop: 2 },
  monthCardTotal: { fontSize: 16, fontWeight: '900', color: '#6C63FF' },
  monthBarTrack: {
    height: 8, backgroundColor: '#F0F0F8', borderRadius: 4,
    overflow: 'hidden', marginBottom: 14,
  },
  monthBarFill: { height: 8, borderRadius: 4 },

  // Category breakdown inside month card
  catBreakdown: { gap: 8 },
  catBreakRow: { flexDirection: 'row', alignItems: 'center' },
  catBreakIcon: { fontSize: 14, width: 22 },
  catBreakName: { fontSize: 11, color: '#555', fontWeight: '600', width: 70 },
  catBreakTrack: {
    flex: 1, height: 6, backgroundColor: '#F0F0F8',
    borderRadius: 3, overflow: 'hidden', marginHorizontal: 8,
  },
  catBreakFill: { height: 6, borderRadius: 3 },
  catBreakAmt: { fontSize: 11, color: '#1A1A2E', fontWeight: '700', width: 80, textAlign: 'right' },

  // Info card
  infoCard: {
    backgroundColor: '#FFFFFF', borderRadius: 16, overflow: 'hidden',
    marginBottom: 20, elevation: 2,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 4,
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
  infoIcon: { fontSize: 18, marginRight: 12, width: 28, textAlign: 'center' },
  infoLabel: { flex: 1, fontSize: 14, color: '#555', fontWeight: '500' },
  infoValue: { fontSize: 13, color: '#1A1A2E', fontWeight: '700' },
  divider: { height: 1, backgroundColor: '#F0F0F0', marginLeft: 56 },

  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#FFF0F0', borderRadius: 14, paddingVertical: 15,
    borderWidth: 1.5, borderColor: '#FFCDD2', marginBottom: 20,
  },
  logoutIcon: { fontSize: 18, marginRight: 8 },
  logoutText: { color: '#E53935', fontSize: 15, fontWeight: '700' },
});

export default ProfileScreen;