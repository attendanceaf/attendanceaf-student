import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  SafeAreaView, ScrollView, ActivityIndicator, Alert,
  KeyboardAvoidingView, Platform, StatusBar, RefreshControl
} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { CameraView, useCameraPermissions } from 'expo-camera';

const API_URL = 'https://attendanceaf.com';

const NAVY   = '#0D1F3C';
const GOLD   = '#C9A84C';
const WHITE  = '#FFFFFF';
const OFF    = '#F7F8FA';
const BORDER = '#E2E6EE';
const MID    = '#4A5568';
const FAINT  = '#8FA3BE';
const GREEN  = '#2E7D52';
const GBKG   = '#EBF7F1';
const RED    = '#C0392B';
const RBKG   = '#FDECEA';

// ─── API helper ───────────────────────────────────────────────
async function api(path, method = 'GET', body = null, token = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);
  try {
    const res = await fetch(`${API_URL}${path}`, opts);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  } catch (e) {
    if (e.message === 'Network request failed') {
      throw new Error('Cannot connect to server. Check your internet connection.');
    }
    throw e;
  }
}

// ─── ROOT ─────────────────────────────────────────────────────
export default function App() {
  const [token, setToken] = useState(null);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [screen, setScreen] = useState('login'); // login | register | home | checkin

  useEffect(() => {
    (async () => {
      try {
        const stored = await SecureStore.getItemAsync('studentToken');
        if (stored) {
          setToken(stored);
          const payload = JSON.parse(atob(stored.split('.')[1]));
          setStudent({ name: payload.full_name || payload.email, email: payload.email });
          setScreen('home');
        }
      } catch (e) {}
      setLoading(false);
    })();
  }, []);

  const signOut = async () => {
    await SecureStore.deleteItemAsync('studentToken');
    setToken(null); setStudent(null); setScreen('login');
  };

  if (loading) return (
    <View style={s.splash}>
      <Text style={s.splashTitle}>Attendance<Text style={{ color: GOLD }}>AF</Text></Text>
      <ActivityIndicator color={GOLD} style={{ marginTop: 24 }} />
    </View>
  );

  if (screen === 'login')    return <LoginScreen    setToken={setToken} setStudent={setStudent} setScreen={setScreen} />;
  if (screen === 'register') return <RegisterScreen setToken={setToken} setStudent={setStudent} setScreen={setScreen} />;
  if (screen === 'checkin')  return <CheckinScreen  token={token} setScreen={setScreen} />;
  return <HomeScreen token={token} student={student} setScreen={setScreen} signOut={signOut} />;
}

// ─── LOGIN ────────────────────────────────────────────────────
function LoginScreen({ setToken, setStudent, setScreen }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotMsg, setForgotMsg] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);

  const forgotPassword = async () => {
    setForgotMsg(''); setForgotLoading(true);
    try {
      const data = await api('/api/students/forgot-password', 'POST', { email: forgotEmail });
      setForgotMsg(data.message || 'Reset link sent!');
    } catch (e) { setForgotMsg(e.message); }
    setForgotLoading(false);
  };

  const login = async () => {
    setError(''); setLoading(true);
    try {
      const data = await api('/api/students/login', 'POST', { email, password });
      await SecureStore.setItemAsync('studentToken', data.token);
      const payload = JSON.parse(atob(data.token.split('.')[1]));
      setStudent({ name: payload.full_name || payload.email, email: payload.email });
      setToken(data.token);
      setScreen('home');
    } catch (e) { setError(e.message); }
    setLoading(false);
  };

  return (
    <SafeAreaView style={s.authBg}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.authInner}>
        <View style={s.authCard}>
          <Text style={s.wordmark}><Text style={{ color: NAVY }}>A</Text><Text style={{ color: GOLD }}>AF</Text></Text>
          <Text style={s.tagline}>ACCOUNTABILITY FOCUSED ATTENDANCE</Text>
          <Text style={s.authTitle}>STUDENT SIGN IN</Text>
          {!!error && <View style={s.errorBox}><Text style={s.errorText}>{error}</Text></View>}
          <View style={s.formGroup}>
            <Text style={s.label}>EMAIL</Text>
            <TextInput style={s.input} value={email} onChangeText={setEmail}
              placeholder="you@university.edu" placeholderTextColor={FAINT}
              keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
          </View>
          <View style={s.formGroup}>
            <Text style={s.label}>PASSWORD</Text>
            <TextInput style={s.input} value={password} onChangeText={setPassword}
              placeholder="••••••••" placeholderTextColor={FAINT} secureTextEntry />
          </View>
          <TouchableOpacity style={s.btnPrimary} onPress={login} disabled={loading}>
            {loading ? <ActivityIndicator color={NAVY} /> : <Text style={s.btnPrimaryText}>Sign In</Text>}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setShowForgot(!showForgot)} style={{ alignItems: 'center', marginTop: 8 }}>
            <Text style={{ fontSize: 12, color: FAINT }}>Forgot password?</Text>
          </TouchableOpacity>
          {showForgot && (
            <View style={{ marginTop: 12, padding: 14, backgroundColor: OFF, borderRadius: 10, borderWidth: 1, borderColor: BORDER }}>
              <Text style={{ fontSize: 12, color: MID, marginBottom: 8 }}>Enter your email to receive a reset link:</Text>
              <TextInput style={[s.input, { marginBottom: 8 }]} value={forgotEmail} onChangeText={setForgotEmail}
                placeholder="you@university.edu" placeholderTextColor={FAINT}
                keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
              <TouchableOpacity style={[s.btnPrimary, { marginTop: 0 }]} onPress={forgotPassword} disabled={forgotLoading}>
                {forgotLoading ? <ActivityIndicator color={NAVY} /> : <Text style={s.btnPrimaryText}>Send Reset Link</Text>}
              </TouchableOpacity>
              {!!forgotMsg && <Text style={{ fontSize: 12, color: GREEN, marginTop: 8, textAlign: 'center' }}>{forgotMsg}</Text>}
            </View>
          )}
          <TouchableOpacity onPress={() => setScreen('register')} style={s.switchRow}>
            <Text style={s.switchText}>New student? <Text style={{ color: GOLD, fontWeight: '600' }}>Create account</Text></Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ─── REGISTER ─────────────────────────────────────────────────
function RegisterScreen({ setToken, setStudent, setScreen }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [studentId, setStudentId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const register = async () => {
    setError('');
    if (!email.endsWith('.edu')) { setError('You must use a .edu email address.'); return; }
    setLoading(true);
    try {
      const data = await api('/api/students/register', 'POST', {
        full_name: name, email, student_id: studentId, password
      });
      setSuccess(data.message || 'Account created! Please check your email to verify your account.');
    } catch (e) { setError(e.message); }
    setLoading(false);
  };

  return (
    <SafeAreaView style={s.authBg}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.authInner}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
          <View style={s.authCard}>
            <Text style={s.wordmark}><Text style={{ color: NAVY }}>A</Text><Text style={{ color: GOLD }}>AF</Text></Text>
            <Text style={s.tagline}>ACCOUNTABILITY FOCUSED ATTENDANCE</Text>
            <Text style={s.authTitle}>CREATE ACCOUNT</Text>
            {!!error && <View style={s.errorBox}><Text style={s.errorText}>{error}</Text></View>}
            {!!success && <View style={{backgroundColor:GBKG,borderWidth:1,borderColor:'rgba(46,125,82,0.2)',borderRadius:8,padding:10,marginBottom:14}}><Text style={{color:GREEN,fontSize:13}}>✓ {success}</Text></View>}
            <View style={s.formGroup}>
              <Text style={s.label}>FULL NAME</Text>
              <TextInput style={s.input} value={name} onChangeText={setName}
                placeholder="Jane Smith" placeholderTextColor={FAINT} />
            </View>
            <View style={s.formGroup}>
              <Text style={s.label}>UNIVERSITY EMAIL</Text>
              <TextInput style={s.input} value={email} onChangeText={setEmail}
                placeholder="you@university.edu" placeholderTextColor={FAINT}
                keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
              <Text style={s.hint}>Must be a .edu email address</Text>
            </View>
            <View style={s.formGroup}>
              <Text style={s.label}>STUDENT ID</Text>
              <TextInput style={s.input} value={studentId} onChangeText={setStudentId}
                placeholder="1234567890" placeholderTextColor={FAINT} keyboardType="number-pad" />
            </View>
            <View style={s.formGroup}>
              <Text style={s.label}>PASSWORD</Text>
              <TextInput style={s.input} value={password} onChangeText={setPassword}
                placeholder="••••••••" placeholderTextColor={FAINT} secureTextEntry />
            </View>
            <TouchableOpacity style={s.btnPrimary} onPress={register} disabled={loading}>
              {loading ? <ActivityIndicator color={NAVY} /> : <Text style={s.btnPrimaryText}>Create Account</Text>}
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setScreen('login')} style={s.switchRow}>
              <Text style={s.switchText}>Already have an account? <Text style={{ color: GOLD, fontWeight: '600' }}>Sign in</Text></Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ─── HOME ─────────────────────────────────────────────────────
function HomeScreen({ token, student, setScreen, signOut }) {
  const [activeSession, setActiveSession] = useState(null);
  const [checkedIn, setCheckedIn] = useState(false);
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState([]);
  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [joinCode, setJoinCode] = useState('');
  const [joinMsg, setJoinMsg] = useState('');
  const [joinErr, setJoinErr] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedCourses, setExpandedCourses] = useState({});
  const idleTimer = useRef(null);
  const IDLE_TIMEOUT = 60 * 60 * 1000; // 60 minutes

  const resetIdleTimer = () => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => {
      signOut();
    }, IDLE_TIMEOUT);
  };
  const pollRef = useRef(null);

  useEffect(() => {
    loadAll();
    pollRef.current = setInterval(pollAll, 30000);
    resetIdleTimer();
    return () => {
      clearInterval(pollRef.current);
      if (idleTimer.current) clearTimeout(idleTimer.current);
    };
  }, []);

  const loadAll = async () => {
    await Promise.all([pollSession(), loadStats(), loadHistory(), loadEnrolledCourses()]);
    setLoading(false);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([pollSession(), loadStats(), loadHistory(), loadEnrolledCourses()]);
    setRefreshing(false);
  };

  const toggleHistory = (code) => {
    setExpandedCourses(prev => ({ ...prev, [code]: !prev[code] }));
  };

  const pollAll = async () => {
    await Promise.all([pollSession(), loadStats(), loadHistory(), loadEnrolledCourses()]);
  };

  const pollSession = async () => {
    try {
      const data = await api('/api/sessions/active-for-student', 'GET', null, token);
      if (data.active && data.sessions && data.sessions.length > 0) {
        setActiveSession(data.sessions[0]);
      } else {
        setActiveSession(null);
        setCheckedIn(false);
      }
    } catch (e) {}
  };

  const loadEnrolledCourses = async () => {
    try {
      const data = await api('/api/enroll/my-courses', 'GET', null, token);
      setEnrolledCourses(data.courses || []);
    } catch (e) {}
  };

  const loadStats = async () => {
    try {
      const data = await api('/api/checkin/my-attendance', 'GET', null, token);
      setStats(data || {});
    } catch (e) {}
  };

  const loadHistory = async () => {
    try {
      const data = await api('/api/checkin/history', 'GET', null, token);
      const h = data.history || data.sessions || data;
      setHistory(Array.isArray(h) ? h : []);
    } catch (e) {}
  };

  const joinCourse = async () => {
    setJoinMsg(''); setJoinErr('');
    if (!joinCode.trim()) { setJoinErr('Enter a join code'); return; }
    try {
      const data = await api('/api/enroll/join', 'POST', { join_code: joinCode.trim().toUpperCase() }, token);
      setJoinMsg(`Enrolled in ${data.course_name || 'course'}!`);
      setJoinCode('');
    } catch (e) { setJoinErr(e.message); }
  };

  const initials = (name) => name ? name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : 'S';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: OFF }}>
      <StatusBar barStyle="light-content" backgroundColor={NAVY} />

      {/* NAV */}
      <View style={s.nav}>
        <Text style={s.navLogo}><Text style={{ color: '#FFFFFF' }}>A</Text><Text style={{ color: '#C9A84C' }}>AF</Text></Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={s.avatar}><Text style={s.avatarText}>{initials(student?.name)}</Text></View>
          <TouchableOpacity onPress={signOut} style={s.signOutBtn}>
            <Text style={s.signOutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 16 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor='#0D1F3C' />}
      >

        {/* CHECK IN HERO */}
        {loading ? (
          <View style={[s.card, { alignItems: 'center', padding: 48 }]}>
            <ActivityIndicator color={NAVY} />
          </View>
        ) : activeSession ? (
          checkedIn ? (
            <View style={[s.card, { alignItems: 'center', padding: 40 }]}>
              <View style={s.checkedRing}>
                <Text style={{ fontSize: 40 }}>✓</Text>
              </View>
              <Text style={s.checkedTitle}>You're Checked In!</Text>
              <Text style={s.checkedSub}>{activeSession.course_name || activeSession.course_code}</Text>
            </View>
          ) : (
            <View style={[s.card, { alignItems: 'center', padding: 32 }]}>
              <View style={s.activeBadge}>
                <Text style={s.activeBadgeText}>{activeSession.course_code || 'Class'}</Text>
              </View>
              <Text style={s.activeTitle}>Class is Live</Text>
              <Text style={s.activeSub}>Tap below to check in or scan the QR code</Text>
              <TouchableOpacity style={s.checkinBtn} onPress={() => setScreen('checkin')}>
                <Text style={s.checkinBtnText}>📷  Scan QR Code</Text>
              </TouchableOpacity>
            </View>
          )
        ) : (
          <View style={[s.card, { alignItems: 'center', padding: 40 }]}>
            <Text style={{ fontSize: 48, opacity: 0.3, marginBottom: 12 }}>🎓</Text>
            <Text style={s.idleTitle}>No Active Class</Text>
            <Text style={s.idleSub}>Your professor will start class soon</Text>
            <View style={s.pollingRow}>
              <View style={s.pollingDot} />
              <Text style={s.pollingText}>Checking every 30 seconds…</Text>
            </View>
          </View>
        )}

        {/* JOIN COURSE */}
        <View style={s.card}>
          <Text style={s.sectionLabel}>JOIN A COURSE</Text>
          <View style={s.joinRow}>
            <TextInput
              style={[s.input, { flex: 1, marginBottom: 0, letterSpacing: 2 }]}
              value={joinCode} onChangeText={setJoinCode}
              placeholder="Enter join code" placeholderTextColor={FAINT}
              autoCapitalize="characters" autoCorrect={false}
            />
            <TouchableOpacity style={s.joinBtn} onPress={joinCourse}>
              <Text style={s.joinBtnText}>Join</Text>
            </TouchableOpacity>
          </View>
          {!!joinErr && <Text style={[s.hint, { color: RED, marginTop: 8 }]}>{joinErr}</Text>}
          {!!joinMsg && <Text style={[s.hint, { color: GREEN, marginTop: 8 }]}>✓ {joinMsg}</Text>}
        </View>


        {/* PER-COURSE ATTENDANCE & HISTORY */}
        {(() => {
          const courses = {};

          // Start with all enrolled courses so they show even with no sessions
          enrolledCourses.forEach(c => {
            const key = c.course_code || 'Unknown';
            courses[key] = { name: c.course_name, sessions: [], courseId: c.course_id };
          });

          // Build from history
          history.forEach(session => {
            const key = session.course_code || 'Unknown';
            if (!courses[key]) courses[key] = { name: session.course_name, sessions: [] };
            courses[key].sessions.push(session);
          });
          // Merge stats
          const att = (stats && stats.attendance) ? stats.attendance : [];
          att.forEach(a => {
            const key = a.course_code || 'Unknown';
            if (!courses[key]) courses[key] = { name: a.course_name, sessions: [] };
            courses[key].statsTotal    = parseInt(a.total_sessions || 0);
            courses[key].statsAttended = parseInt(a.attended || 0);
            courses[key].statsRate     = a.attendance_pct != null ? Math.round(parseFloat(a.attendance_pct)) : null;
          });

          if (Object.keys(courses).length === 0) return (
            <View style={s.card}>
              <Text style={s.sectionLabel}>MY COURSES</Text>
              <Text style={[s.idleSub, { textAlign: 'center', paddingVertical: 24 }]}>No courses enrolled yet</Text>
            </View>
          );

          return Object.entries(courses).map(([code, course]) => {
            const attended = course.statsAttended ?? course.sessions.filter(s => s.status === 'present').length;
            const total    = course.statsTotal    ?? course.sessions.length;
            const rate     = course.statsRate     ?? (total > 0 ? Math.round(attended / total * 100) : null);
            return (
              <View key={code} style={s.card}>
                <Text style={s.courseCardTitle}>{code}</Text>
                {course.name ? <Text style={s.courseCardSub}>{course.name}</Text> : null}
                <View style={s.courseStatsRow}>
                  <View style={s.courseStatItem}>
                    <Text style={s.statLabel}>ATTENDED</Text>
                    <Text style={[s.courseStatValue, { color: GREEN }]}>{attended}</Text>
                  </View>
                  <View style={s.courseStatItem}>
                    <Text style={s.statLabel}>TOTAL</Text>
                    <Text style={s.courseStatValue}>{total}</Text>
                  </View>
                  <View style={s.courseStatItem}>
                    <Text style={s.statLabel}>RATE</Text>
                    <Text style={[s.courseStatValue, { color: GOLD }]}>{rate != null ? rate + '%' : '—'}</Text>
                  </View>
                </View>
                <View style={{ marginTop: 12, borderTopWidth: 1, borderTopColor: BORDER, paddingTop: 10 }}>
                    <TouchableOpacity onPress={() => toggleHistory(code)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                      <Text style={s.statLabel}>SESSION HISTORY</Text>
                      <Text style={{ fontSize: 11, color: FAINT }}>{expandedCourses[code] ? '▲ Hide' : '▼ Show'}</Text>
                    </TouchableOpacity>
                    {expandedCourses[code] && (
                      <View>
                        {course.sessions.length === 0 && (
                          <Text style={[s.historyDate, { textAlign: 'center', paddingVertical: 12, color: FAINT }]}>No sessions yet</Text>
                        )}
                        {course.sessions.length > 0 && course.sessions.map((session, i) => {
                          const status = (session.status || 'absent').toLowerCase();
                          const badgeStyle = status === 'present' ? s.badgePresent : status === 'excused' ? s.badgeExcused : s.badgeAbsent;
                          const badgeTxt   = status === 'present' ? { color: GREEN } : status === 'excused' ? { color: '#92400E' } : { color: RED };
                          const date = session.started_at || session.date
                            ? new Date(session.started_at || session.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
                            : '—';
                          return (
                            <View key={i} style={[s.historyRow, i < course.sessions.length - 1 && s.historyBorder]}>
                              <Text style={s.historyDate}>{date}</Text>
                              <View style={[s.badge, badgeStyle]}>
                                <Text style={[s.badgeText, badgeTxt]}>{status.charAt(0).toUpperCase() + status.slice(1)}</Text>
                              </View>
                            </View>
                          );
                        })}
                      </View>
                    )}
                  </View>
              </View>
            );
          });
        })()}

      </ScrollView>
    </SafeAreaView>
  );
}

// ─── CHECK IN (QR SCANNER) ────────────────────────────────────
function CheckinScreen({ token, setScreen }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [result, setResult] = useState(null); // 'success' | 'error'
  const [message, setMessage] = useState('');

  if (!permission) return <View style={s.splash}><ActivityIndicator color={GOLD} /></View>;

  if (!permission.granted) {
    return (
      <SafeAreaView style={[s.splash, { backgroundColor: NAVY }]}>
        <Text style={[s.wordmark, { marginBottom: 16 }]}>Attendance<Text style={{ color: GOLD }}>AF</Text></Text>
        <Text style={{ color: WHITE, fontSize: 15, textAlign: 'center', marginBottom: 24, paddingHorizontal: 32 }}>
          Camera access is needed to scan the QR code.
        </Text>
        <TouchableOpacity style={s.btnPrimary} onPress={requestPermission}>
          <Text style={s.btnPrimaryText}>Allow Camera</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const handleScan = async ({ data }) => {
    if (scanned) return;
    setScanned(true);
    try {
      const qrData = JSON.parse(data);
      const res = await api('/api/checkin/scan', 'POST', {
        session_id: qrData.sessionId,
        qr_token: qrData.qrToken
      }, token);
      setResult('success');
      setMessage(res.message || 'You are checked in!');
    } catch (e) {
      setResult('error');
      setMessage(e.message || 'Check-in failed');
    }
  };

  if (result) {
    return (
      <SafeAreaView style={[s.splash, { backgroundColor: result === 'success' ? GBKG : RBKG }]}>
        <Text style={{ fontSize: 72, marginBottom: 16 }}>{result === 'success' ? '✓' : '✗'}</Text>
        <Text style={{ fontSize: 24, fontWeight: '700', color: result === 'success' ? GREEN : RED, marginBottom: 8 }}>
          {result === 'success' ? 'Checked In!' : 'Check-in Failed'}
        </Text>
        <Text style={{ fontSize: 14, color: MID, marginBottom: 32, textAlign: 'center', paddingHorizontal: 32 }}>
          {message}
        </Text>
        <TouchableOpacity style={s.btnPrimary} onPress={() => setScreen('home')}>
          <Text style={s.btnPrimaryText}>Back to Home</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <CameraView
        style={{ flex: 1 }}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={scanned ? undefined : handleScan}
      >
        {/* Overlay */}
        <SafeAreaView style={{ flex: 1 }}>
          <View style={s.scannerHeader}>
            <TouchableOpacity onPress={() => setScreen('home')} style={s.backBtn}>
              <Text style={{ color: WHITE, fontSize: 15, fontWeight: '600' }}>✕ Cancel</Text>
            </TouchableOpacity>
            <Text style={s.scannerTitle}>Scan QR Code</Text>
            <View style={{ width: 80 }} />
          </View>

          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            {/* Viewfinder */}
            <View style={s.viewfinder}>
              <View style={[s.corner, s.cornerTL]} />
              <View style={[s.corner, s.cornerTR]} />
              <View style={[s.corner, s.cornerBL]} />
              <View style={[s.corner, s.cornerBR]} />
            </View>
            <Text style={s.scannerHint}>Point at the QR code on the projector</Text>
          </View>
        </SafeAreaView>
      </CameraView>
    </View>
  );
}

// ─── STYLES ───────────────────────────────────────────────────
const s = StyleSheet.create({
  splash: { flex: 1, backgroundColor: NAVY, alignItems: 'center', justifyContent: 'center' },
  splashTitle: { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontSize: 36, fontWeight: '700', color: WHITE },

  // Auth
  authBg: { flex: 1, backgroundColor: NAVY },
  authInner: { flex: 1, justifyContent: 'center', padding: 24 },
  authCard: { backgroundColor: WHITE, borderRadius: 16, padding: 32 },
  wordmark: { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontSize: 28, fontWeight: '700', color: NAVY, textAlign: 'center' },
  tagline: { fontSize: 10, letterSpacing: 2, color: FAINT, textAlign: 'center', marginTop: 4, marginBottom: 28 },
  authTitle: { fontSize: 11, fontWeight: '600', letterSpacing: 1.5, color: GOLD, textAlign: 'center', marginBottom: 20 },
  formGroup: { marginBottom: 14 },
  label: { fontSize: 10, fontWeight: '600', letterSpacing: 1, color: MID, marginBottom: 6 },
  input: { backgroundColor: OFF, borderWidth: 1.5, borderColor: BORDER, borderRadius: 8, padding: 12, fontSize: 14, color: NAVY, marginBottom: 0 },
  hint: { fontSize: 11, color: FAINT, marginTop: 4 },
  btnPrimary: { backgroundColor: NAVY, borderRadius: 8, padding: 14, alignItems: 'center', marginTop: 8 },
  btnPrimaryText: { color: WHITE, fontSize: 15, fontWeight: '700' },
  switchRow: { alignItems: 'center', marginTop: 16 },
  switchText: { fontSize: 13, color: MID },
  errorBox: { backgroundColor: RBKG, borderWidth: 1, borderColor: 'rgba(192,57,43,0.2)', borderRadius: 8, padding: 10, marginBottom: 14 },
  errorText: { color: RED, fontSize: 13 },

  // Nav
  nav: { backgroundColor: NAVY, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  navLogo: { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontSize: 20, fontWeight: '700', color: WHITE },
  avatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: GOLD, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: NAVY, fontSize: 12, fontWeight: '700' },
  signOutBtn: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 5 },
  signOutText: { color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: '500' },

  // Cards
  card: { backgroundColor: WHITE, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: BORDER },
  sectionLabel: { fontSize: 10, fontWeight: '600', letterSpacing: 2, color: FAINT, marginBottom: 14 },

  // Idle
  idleTitle: { fontSize: 20, fontWeight: '700', color: NAVY, marginBottom: 6 },
  idleSub: { fontSize: 14, color: FAINT, marginBottom: 16 },
  pollingRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pollingDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: FAINT },
  pollingText: { fontSize: 12, color: FAINT },

  // Active session
  activeBadge: { backgroundColor: '#FEF3C7', borderWidth: 1, borderColor: 'rgba(201,168,76,0.3)', borderRadius: 100, paddingHorizontal: 14, paddingVertical: 5, marginBottom: 16 },
  activeBadgeText: { color: '#92400E', fontSize: 12, fontWeight: '600', letterSpacing: 1 },
  activeTitle: { fontSize: 20, fontWeight: '700', color: NAVY, marginBottom: 6 },
  activeSub: { fontSize: 14, color: FAINT, marginBottom: 24, textAlign: 'center' },
  checkinBtn: { backgroundColor: GOLD, borderRadius: 12, paddingVertical: 16, paddingHorizontal: 32, alignItems: 'center', width: '100%' },
  checkinBtnText: { color: NAVY, fontSize: 17, fontWeight: '700' },

  // Checked in
  checkedRing: { width: 100, height: 100, borderRadius: 50, backgroundColor: GBKG, borderWidth: 2, borderColor: 'rgba(46,125,82,0.4)', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  checkedTitle: { fontSize: 24, fontWeight: '700', color: GREEN, marginBottom: 6 },
  checkedSub: { fontSize: 14, color: FAINT },

  // Join
  joinRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  joinBtn: { backgroundColor: GOLD, borderRadius: 8, paddingVertical: 12, paddingHorizontal: 20 },
  joinBtnText: { color: NAVY, fontWeight: '700', fontSize: 14 },

  // Stats
  statsRow: { flexDirection: 'row', gap: 10 },
  statCard: { backgroundColor: WHITE, borderRadius: 12, padding: 10, borderWidth: 1, borderColor: BORDER },
  statLabel: { fontSize: 8, fontWeight: '600', letterSpacing: 0.5, color: FAINT, marginBottom: 6 },
  statValue: { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontSize: 14, fontWeight: '700', color: NAVY },

  // History
  historyGroupTitle: { fontSize: 13, fontWeight: '700', color: NAVY, marginBottom: 8, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: BORDER },
  courseCardTitle: { fontSize: 15, fontWeight: '700', color: NAVY, marginBottom: 2 },
  courseCardSub: { fontSize: 12, color: FAINT, marginBottom: 12 },
  courseStatsRow: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  courseStatItem: { flex: 1, backgroundColor: OFF, borderRadius: 8, padding: 10, alignItems: 'center' },
  courseStatValue: { fontSize: 18, fontWeight: '700', color: NAVY, marginTop: 4 },
  historyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10 },
  historyBorder: { borderBottomWidth: 1, borderBottomColor: BORDER },
  historyCourse: { fontSize: 14, fontWeight: '500', color: NAVY },
  historyDate: { fontSize: 12, color: FAINT, marginTop: 2 },
  badge: { borderRadius: 100, paddingHorizontal: 12, paddingVertical: 4 },
  badgePresent: { backgroundColor: GBKG },
  badgeAbsent: { backgroundColor: RBKG },
  badgeExcused: { backgroundColor: '#FEF3C7' },
  badgeText: { fontSize: 11, fontWeight: '600' },

  // Scanner
  scannerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  backBtn: { padding: 8 },
  scannerTitle: { color: WHITE, fontSize: 16, fontWeight: '700' },
  viewfinder: { width: 260, height: 260, position: 'relative', marginBottom: 24 },
  corner: { position: 'absolute', width: 32, height: 32, borderColor: GOLD, borderWidth: 3 },
  cornerTL: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 8 },
  cornerTR: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0, borderTopRightRadius: 8 },
  cornerBL: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 8 },
  cornerBR: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0, borderBottomRightRadius: 8 },
  scannerHint: { color: WHITE, fontSize: 14, textAlign: 'center', paddingHorizontal: 32, opacity: 0.8 },
});

function atob(str) {
  // Use global atob if available, otherwise decode manually
  try {
    if (typeof global.atob === 'function') return global.atob(str);
  } catch(e) {}
  // Add padding if needed
  str = str.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) str += '=';
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
  let output = '';
  str = str.replace(/[^A-Za-z0-9+/=]/g, '');
  let i = 0;
  while (i < str.length) {
    const enc1 = chars.indexOf(str.charAt(i++));
    const enc2 = chars.indexOf(str.charAt(i++));
    const enc3 = chars.indexOf(str.charAt(i++));
    const enc4 = chars.indexOf(str.charAt(i++));
    const chr1 = (enc1 << 2) | (enc2 >> 4);
    const chr2 = ((enc2 & 15) << 4) | (enc3 >> 2);
    const chr3 = ((enc3 & 3) << 6) | enc4;
    output += String.fromCharCode(chr1);
    if (enc3 !== 64) output += String.fromCharCode(chr2);
    if (enc4 !== 64) output += String.fromCharCode(chr3);
  }
  return output;
}
