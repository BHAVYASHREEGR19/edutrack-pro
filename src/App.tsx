import React, { useState, useEffect } from 'react';
import { 
  User, 
  Calendar, 
  Users, 
  LogOut, 
  CheckCircle2, 
  XCircle, 
  BookOpen, 
  GraduationCap,
  LayoutDashboard,
  ClipboardList,
  UserCircle,
  Camera,
  Moon,
  Sun,
  Search,
  Clock,
  Upload,
  Download,
  FileText,
  Award,
  TrendingUp,
  MessageSquare,
  CalendarRange,
  ShieldCheck,
  FileBadge,
  ShieldAlert,
  Trash2,
  Briefcase,
  Bell
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer, Label, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { toPng } from 'html-to-image';

// --- Types ---
interface UserData {
  id: number;
  email: string;
  role: 'college' | 'student';
}

interface StudentProfile {
  id: number;
  name: string;
  roll_no: string;
  department: string;
  mentor_id?: number | null;
  mentor_name: string | null;
  mentor_user_id?: number | null;
  present_count?: number;
  total_count?: number;
  profile_image?: string | null;
  admission_year?: string | null;
  batch?: string | null;
}

interface TimetableItem {
  id: number;
  day: string;
  subject: string;
  start_time: string;
  end_time: string;
}

interface AttendanceRecord {
  id: number;
  subject: string;
  date: string;
  status: number;
  day: string;
  start_time: string;
}

interface Mentor {
  id: number;
  name: string;
  department: string;
}

interface Announcement {
  id: number;
  title: string;
  content: string;
  date: string;
  type: 'academic' | 'event' | 'urgent';
}

export default function App() {
  const [user, setUser] = useState<UserData | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [view, setView] = useState<'landing' | 'login' | 'register' | 'dashboard'>('landing');
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [toast, setToast] = useState<{ message: string, type: 'success' | 'error' } | null>(null);
  
  // Auth Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'college' | 'student'>('student');
  const [name, setName] = useState('');
  const [rollNo, setRollNo] = useState('');
  const [dept, setDept] = useState('');

  // Data State
  const [timetable, setTimetable] = useState<TimetableItem[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [allStudents, setAllStudents] = useState<StudentProfile[]>([]);
  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [marks, setMarks] = useState<any[]>([]);
  const [leaves, setLeaves] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [placements, setPlacements] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  
  const getNotifications = () => {
    let notifs: any[] = [];
    if (user?.role === 'student') {
      announcements.forEach(a => notifs.push({ id: `ann_${a.id}`, type: 'Announcement', text: a.title, date: a.date }));
      leaves.filter(l => l.status !== 'pending').forEach(l => notifs.push({ id: `leave_${l.id}`, type: 'Leave Update', text: `Your leave request is ${l.status}`, date: l.request_date }));
      placements.filter(p => p.application_status && p.application_status !== 'Applied').forEach(p => notifs.push({ id: `place_${p.id}`, type: 'Placement', text: `${p.company_name} status: ${p.application_status}`, date: p.interview_date }));
    }
    return notifs.slice(0, 5);
  };
  const notifications = getNotifications();
  
  const [isDarkMode, setIsDarkMode] = useState(() => {
    return localStorage.getItem('theme') === 'dark';
  });

  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const getGreeting = () => {
    const hour = currentTime.getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    const savedProfile = localStorage.getItem('profile');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
      if (savedProfile) setProfile(JSON.parse(savedProfile));
      setView('dashboard');
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchInitialData();
    }
  }, [user]);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchLeaves = async (studentId?: number) => {
    let url = '/api/leaves';
    if (studentId) {
      url = `/api/leaves?student_id=${studentId}`;
    } else if (user?.role === 'mentor') {
      url = `/api/leaves?mentor_user_id=${user.id}`;
    }
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      setLeaves(data);
    }
  };

  const fetchInitialData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      if (user.role === 'student' || user.role === 'parent') {
        const studentUserId = (user as any).parent_student_id || user.id;
        const attRes = await fetch(`/api/student/${studentUserId}/attendance`);
        const attData = await attRes.json();
        setAttendance(attData);

        const profRes = await fetch(`/api/student/${studentUserId}/profile?t=${Date.now()}`);
        if (profRes.ok) {
          const profData = await profRes.json();
          setProfile(profData);
          localStorage.setItem('profile', JSON.stringify(profData));
          await fetchLeaves(profData.id);
        }
      } else if (user.role === 'mentor') {
        const stuRes = await fetch(`/api/students?mentor_user_id=${user.id}`);
        const stuData = await stuRes.json();
        setAllStudents(stuData);
        
        const attRes = await fetch(`/api/attendance?mentor_user_id=${user.id}`);
        const attData = await attRes.json();
        setAttendance(attData);
        
        await fetchLeaves();
      } else {
        const stuRes = await fetch('/api/students');
        const stuData = await stuRes.json();
        setAllStudents(stuData);
        await fetchLeaves();
      }

      const menRes = await fetch('/api/mentors');
      const menData = await menRes.json();
      setMentors(menData);

      const ttRes = await fetch('/api/timetable');
      const ttData = await ttRes.json();
      setTimetable(ttData);

      const annRes = await fetch('/api/announcements');
      const annData = await annRes.json();
      setAnnouncements(annData);

      let studentIdForPlacement = null;
      if (user.role === 'student') {
        const profStr = localStorage.getItem('profile');
        if (profStr) {
           const parsed = JSON.parse(profStr);
           studentIdForPlacement = parsed.id;
        }
      }

      const placeRes = await fetch(studentIdForPlacement ? `/api/placements.php?student_id=${studentIdForPlacement}` : '/api/placements.php');
      const placeData = await placeRes.json();
      setPlacements(placeData);

      await fetchMarks();
    } catch (e: any) {
      showToast('Failed to fetch data: ' + e.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'marks') {
      fetchMarks();
    }
  }, [activeTab]);

  const fetchMarks = async () => {
    if (!user) return;
    try {
      let url = '/api/marks';
      if (user.role === 'student') {
        url = `/api/marks?student_id=${profile?.id || user.id}`;
      } else if (user.role === 'mentor') {
        url = `/api/marks?mentor_user_id=${user.id}`;
      }
      const res = await fetch(url);
      const data = await res.json();
      setMarks(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error('Failed to fetch marks', e);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (data.success) {
        setUser(data.user);
        setProfile(data.profile);
        localStorage.setItem('user', JSON.stringify(data.user));
        if (data.profile) localStorage.setItem('profile', JSON.stringify(data.profile));
        setView('dashboard');
        showToast('Welcome back!');
      } else {
        showToast(data.error || 'Invalid credentials', 'error');
      }
    } catch (e) {
      console.error('Login Error:', e);
      showToast('Server error. Check database/connection in XAMPP.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role, name, roll_no: rollNo, department: dept })
      });
      const data = await res.json();
      if (data.success) {
        showToast('Registration successful! Please login.');
        setView('login');
      } else {
        showToast(data.error || 'Registration failed', 'error');
      }
    } catch (e) {
      console.error('Register Error:', e);
      showToast('Registration failed. Check XAMPP server/DB.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const markAttendance = async (ttId: number, status: number, studentUserId?: number, customDate?: string) => {
    if (!user) return;
    const targetId = studentUserId || user.id;
    const date = customDate || new Date().toISOString().split('T')[0];
    try {
      const res = await fetch('/api/attendance/mark', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: targetId, timetableId: ttId, date, status })
      });
      if (res.ok) {
        showToast(status === 1 ? 'Attendance marked: Present' : 'Attendance marked: Absent');
        fetchInitialData();
      }
    } catch (e) {
      showToast('Failed to mark attendance', 'error');
    }
  };

  const assignMentor = async (studentId: number, mentorId: number) => {
    try {
      const res = await fetch('/api/college/assign-mentor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId, mentorId })
      });
      if (res.ok) {
        showToast('Mentor assigned successfully');
        fetchInitialData();
      }
    } catch (e) {
      showToast('Failed to assign mentor', 'error');
    }
  };

  if (view === 'landing') {
    return (
      <div className="min-h-screen bg-white dark:bg-gray-900 font-sans overflow-x-hidden">
        {/* Navigation */}
        <nav className="flex justify-between items-center px-8 py-6 max-w-7xl mx-auto">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200">
              <GraduationCap className="text-white w-6 h-6" />
            </div>
            <span className="font-bold text-2xl text-gray-900 dark:text-gray-50 tracking-tight">EduTrack Pro</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm font-semibold text-gray-600 dark:text-gray-300">
            <a href="#features" className="hover:text-indigo-600 transition-colors">Features</a>
            <a href="#about" className="hover:text-indigo-600 transition-colors">About</a>
            <button onClick={() => setView('login')} className="bg-indigo-600 text-white px-6 py-2.5 rounded-full hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100">Sign In</button>
          </div>
        </nav>

        {/* Hero Section */}
        <main className="max-w-7xl mx-auto px-8 pt-20 pb-32">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-700 rounded-full text-sm font-bold mb-6">
                <span className="w-2 h-2 bg-indigo-600 rounded-full animate-pulse"></span>
                Trusted by 50+ Universities
              </div>
              <h1 className="text-6xl font-bold text-gray-900 dark:text-gray-50 leading-[1.1] tracking-tight mb-8">
                The Future of <span className="text-indigo-600">Campus</span> Management.
              </h1>
              <p className="text-xl text-gray-500 dark:text-gray-400 leading-relaxed mb-10">
                Streamline attendance, mentorship, and student profiles in one unified platform. Designed for modern educational institutions.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <button 
                  onClick={() => setView('login')}
                  className="bg-indigo-600 text-white px-10 py-4 rounded-2xl font-bold text-lg hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-200 flex items-center justify-center gap-2"
                >
                  Access Portal <LayoutDashboard size={20} />
                </button>
                <button 
                  onClick={() => setView('register')}
                  className="bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-50 border-2 border-gray-100 dark:border-gray-700 px-10 py-4 rounded-2xl font-bold text-lg hover:bg-gray-50 dark:bg-gray-800 transition-all flex items-center justify-center gap-2"
                >
                  Register Institution
                </button>
              </div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="relative"
            >
              <div className="absolute -inset-4 bg-indigo-100 rounded-[3rem] rotate-3 -z-10"></div>
              <img 
                src="https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&q=80&w=1200&h=800" 
                alt="Campus" 
                className="rounded-[2.5rem] shadow-2xl w-full object-cover h-[500px]"
                referrerPolicy="no-referrer"
              />
            </motion.div>
          </div>
        </main>

        {/* Stats Section */}
        <section className="py-20 border-y border-gray-100 dark:border-gray-700">
          <div className="max-w-7xl mx-auto px-8 grid grid-cols-2 md:grid-cols-4 gap-12 text-center">
            <div>
              <p className="text-4xl font-bold text-gray-900 dark:text-gray-50 mb-2">50k+</p>
              <p className="text-gray-500 dark:text-gray-400 font-medium">Students</p>
            </div>
            <div>
              <p className="text-4xl font-bold text-gray-900 dark:text-gray-50 mb-2">200+</p>
              <p className="text-gray-500 dark:text-gray-400 font-medium">Colleges</p>
            </div>
            <div>
              <p className="text-4xl font-bold text-gray-900 dark:text-gray-50 mb-2">99.9%</p>
              <p className="text-gray-500 dark:text-gray-400 font-medium">Uptime</p>
            </div>
            <div>
              <p className="text-4xl font-bold text-gray-900 dark:text-gray-50 mb-2">24/7</p>
              <p className="text-gray-500 dark:text-gray-400 font-medium">Support</p>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="bg-gray-50 dark:bg-gray-800 py-32">
          <div className="max-w-7xl mx-auto px-8">
            <div className="text-center mb-20">
              <h2 className="text-4xl font-bold text-gray-900 dark:text-gray-50 mb-4">Everything you need to succeed</h2>
              <p className="text-gray-500 dark:text-gray-400 text-lg">Powerful tools for students and faculty alike.</p>
            </div>
            <div className="grid md:grid-cols-3 gap-8">
              <FeatureCard 
                image="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&q=80&w=800&h=600"
                icon={<ClipboardList className="text-indigo-600" size={32} />}
                title="Smart Attendance"
                description="Automated attendance tracking based on real-time timetables with instant reporting."
              />
              <FeatureCard 
                image="https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&q=80&w=800&h=600"
                icon={<Users className="text-emerald-600" size={32} />}
                title="Mentorship Portal"
                description="Connect students with faculty advisors for personalized academic guidance and support."
              />
              <FeatureCard 
                image="https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&q=80&w=800&h=600"
                icon={<LayoutDashboard className="text-amber-600" size={32} />}
                title="Unified Dashboard"
                description="A clean, intuitive interface for students to manage their academic life effortlessly."
              />
            </div>
          </div>
        </section>

        {/* About Section */}
        <section id="about" className="py-32 bg-white dark:bg-gray-900">
          <div className="max-w-7xl mx-auto px-8">
            <div className="grid lg:grid-cols-2 gap-16 items-center">
              <div>
                <h2 className="text-4xl font-bold text-gray-900 dark:text-gray-50 mb-6">Built for the Modern University</h2>
                <p className="text-lg text-gray-500 dark:text-gray-400 mb-12 leading-relaxed">
                  EduTrack Pro was designed from the ground up to meet the evolving needs of higher education. We believe that technology should empower educators and students, not get in their way.
                </p>
                <div className="grid sm:grid-cols-2 gap-6">
                  {[
                    'Real-time data synchronization',
                    'Mobile-first responsive design',
                    'Robust security and privacy',
                    'Intuitive administrative tools'
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-3 text-gray-700 dark:text-gray-200 font-medium p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl">
                      <div className="w-6 h-6 bg-emerald-100 rounded-full flex items-center justify-center">
                        <div className="w-2 h-2 bg-emerald-600 rounded-full"></div>
                      </div>
                      {item}
                    </div>
                  ))}
                </div>
              </div>
              <div className="relative">
                <div className="absolute -inset-4 bg-emerald-50 rounded-[3rem] -rotate-3 -z-10"></div>
                <img 
                  src="https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&q=80&w=1200&h=800" 
                  alt="Students" 
                  className="rounded-[2.5rem] shadow-2xl w-full object-cover h-[400px]"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Gallery Section */}
        <section className="py-32 bg-gray-50 dark:bg-gray-800 overflow-hidden">
          <div className="max-w-7xl mx-auto px-8">
            <div className="text-center mb-20">
              <h2 className="text-4xl font-bold text-gray-900 dark:text-gray-50 mb-4">Campus Life</h2>
              <p className="text-gray-500 dark:text-gray-400 text-lg">Experience the vibrant community at our partner institutions.</p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <motion.div 
                  key={i}
                  whileHover={{ scale: 1.05 }}
                  className="h-64 rounded-3xl overflow-hidden shadow-lg"
                >
                  <img 
                    src={[
                      "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4",
                      "https://images.unsplash.com/photo-1523580494863-6f3031224c94",
                      "https://images.unsplash.com/photo-1560785496-3c9d27877182",
                      "https://images.unsplash.com/photo-1519389950473-47ba0277781c"
                    ][i-1] + "?auto=format&fit=crop&q=80&w=600&h=600"} 
                    alt={`Campus ${i}`} 
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-700 py-12">
          <div className="max-w-7xl mx-auto px-8 flex flex-col md:flex-row justify-between items-center gap-8">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
                <GraduationCap className="text-white w-5 h-5" />
              </div>
              <span className="font-bold text-xl text-gray-900 dark:text-gray-50 tracking-tight">EduTrack Pro</span>
            </div>
            <p className="text-gray-400 text-sm">© 2024 EduTrack Pro. All rights reserved.</p>
            <div className="flex gap-6 text-gray-400">
              <a href="#" className="hover:text-indigo-600 transition-colors">Privacy</a>
              <a href="#" className="hover:text-indigo-600 transition-colors">Terms</a>
              <a href="#" className="hover:text-indigo-600 transition-colors">Contact</a>
            </div>
          </div>
        </footer>
      </div>
    );
  }

  if (view === 'login' || view === 'register') {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-800 flex items-center justify-center p-6 font-sans">
        <div className="max-w-5xl w-full bg-white dark:bg-gray-900 rounded-[2.5rem] shadow-2xl shadow-indigo-100 border border-gray-100 dark:border-gray-700 overflow-hidden flex flex-col md:flex-row">
          <div className="hidden md:block md:w-1/2 relative">
            <img 
              src="https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&q=80&w=800&h=1200" 
              alt="Auth" 
              className="absolute inset-0 w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-indigo-600/20 backdrop-blur-[2px]"></div>
            <div className="absolute bottom-12 left-12 right-12 text-white">
              <h3 className="text-3xl font-bold mb-4">Empowering Education</h3>
              <p className="text-indigo-50 font-medium">Join thousands of students and faculty members in the most advanced campus management system.</p>
            </div>
          </div>
          <div className="flex-1 p-10 md:p-16">
            <div className="text-center mb-10">
              <div 
                className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-indigo-200 cursor-pointer"
                onClick={() => setView('landing')}
              >
                <GraduationCap className="text-white w-10 h-10" />
              </div>
              <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-50 mb-2">
                {view === 'login' ? 'Welcome Back' : 'Join EduTrack'}
              </h2>
              <p className="text-gray-500 dark:text-gray-400">
                {view === 'login' ? 'Sign in to access your portal' : 'Create your institution account'}
              </p>
            </div>

            <form onSubmit={view === 'login' ? handleLogin : handleRegister} className="space-y-5">
              {view === 'register' && (
                <>
                  <div className="flex gap-4 p-1 bg-gray-100 dark:bg-gray-800 rounded-2xl mb-6">
                    <button 
                      type="button"
                      onClick={() => setRole('student')}
                      className={`flex-1 py-2 rounded-xl font-bold text-sm transition-all ${role === 'student' ? 'bg-white dark:bg-gray-900 text-indigo-600 shadow-sm dark:shadow-none' : 'text-gray-500 dark:text-gray-400'}`}
                    >
                      Student
                    </button>
                    <button 
                      type="button"
                      onClick={() => setRole('college')}
                      className={`flex-1 py-2 rounded-xl font-bold text-sm transition-all ${role === 'college' ? 'bg-white dark:bg-gray-900 text-indigo-600 shadow-sm dark:shadow-none' : 'text-gray-500 dark:text-gray-400'}`}
                    >
                      College
                    </button>
                    <button 
                      type="button"
                      onClick={() => setRole('mentor')}
                      className={`flex-1 py-2 rounded-xl font-bold text-sm transition-all ${role === 'mentor' ? 'bg-white dark:bg-gray-900 text-indigo-600 shadow-sm dark:shadow-none' : 'text-gray-500 dark:text-gray-400'}`}
                    >
                      Mentor
                    </button>
                  </div>
                  <input 
                    type="text" 
                    placeholder="Full Name" 
                    className="w-full p-4 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    required
                  />
                  {role === 'student' && (
                    <div className="grid grid-cols-2 gap-4">
                      <input 
                        type="text" 
                        placeholder="Roll No" 
                        className="w-full p-4 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                        value={rollNo}
                        onChange={e => setRollNo(e.target.value)}
                        required
                      />
                      <input 
                        type="text" 
                        placeholder="Dept" 
                        className="w-full p-4 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                        value={dept}
                        onChange={e => setDept(e.target.value)}
                        required
                      />
                    </div>
                  )}
                </>
              )}
              <input 
                type="email" 
                placeholder="Email Address" 
                className="w-full p-4 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
              <input 
                type="password" 
                placeholder="Password" 
                className="w-full p-4 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
              <button 
                type="submit" 
                disabled={loading}
                className={`w-full bg-indigo-600 text-white p-4 rounded-2xl font-bold text-lg hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 mt-4 flex items-center justify-center gap-2 ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
              >
                {loading && <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>}
                {view === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            </form>

            <div className="mt-8 text-center">
              <p className="text-gray-500 dark:text-gray-400">
                {view === 'login' ? "Don't have an account?" : "Already have an account?"}
                <button 
                  onClick={() => setView(view === 'login' ? 'register' : 'login')}
                  className="ml-2 text-indigo-600 font-bold hover:underline"
                >
                  {view === 'login' ? 'Register Now' : 'Login Here'}
                </button>
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    setView('landing');
    return null;
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex font-sans">
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div 
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 20 }}
            exit={{ opacity: 0, y: -50 }}
            className={`fixed top-0 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 font-bold ${toast.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'}`}
          >
            {toast.type === 'success' ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className="w-64 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700 flex flex-col sticky top-0 h-screen">
        <div className="p-6 flex items-center gap-3 cursor-pointer" onClick={() => setView('landing')}>
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-md shadow-indigo-100">
            <GraduationCap className="text-white w-6 h-6" />
          </div>
          <span className="font-bold text-xl text-gray-900 dark:text-gray-50 tracking-tight">EduTrack</span>
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-4">
          <SidebarItem 
            icon={<LayoutDashboard size={20} />} 
            label="Overview" 
            active={activeTab === 'overview'} 
            onClick={() => setActiveTab('overview')} 
          />
          <SidebarItem 
            icon={<ClipboardList size={20} />} 
            label="Attendance" 
            active={activeTab === 'attendance'} 
            onClick={() => setActiveTab('attendance')} 
          />
          {user?.role === 'college' && (
            <SidebarItem 
              icon={<Users size={20} />} 
              label="Mentorship" 
              active={activeTab === 'mentorship'} 
              onClick={() => setActiveTab('mentorship')} 
            />
          )}
          {user?.role === 'student' && (
            <SidebarItem 
              icon={<UserCircle size={20} />} 
              label="Profile" 
              active={activeTab === 'profile'} 
              onClick={() => setActiveTab('profile')} 
            />
          )}
          {(user?.role === 'college' || user?.role === 'mentor') && (
            <SidebarItem 
              icon={<GraduationCap size={20} />} 
              label="Students" 
              active={activeTab === 'students'} 
              onClick={() => setActiveTab('students')} 
            />
          )}
          <SidebarItem 
            icon={<Award size={20} />} 
            label="Marks" 
            active={activeTab === 'marks'} 
            onClick={() => setActiveTab('marks')} 
          />
          <SidebarItem 
            icon={<CalendarRange size={20} />} 
            label="Leaves" 
            active={activeTab === 'leaves'} 
            onClick={() => setActiveTab('leaves')} 
          />
          {user?.role !== 'college' && (
            <SidebarItem 
              icon={<MessageSquare size={20} />} 
              label="Messages" 
              active={activeTab === 'messages'} 
              onClick={() => setActiveTab('messages')} 
            />
          )}
          <SidebarItem 
            icon={<Briefcase size={20} />} 
            label="Placements" 
            active={activeTab === 'placements'} 
            onClick={() => setActiveTab('placements')} 
          />
          {(user?.role === 'student' || user?.role === 'mentor') && (
            <SidebarItem 
              icon={<FileBadge size={20} />} 
              label="Certificates" 
              active={activeTab === 'certificates'} 
              onClick={() => setActiveTab('certificates')} 
            />
          )}
        </nav>

        <div className="p-4 border-t border-gray-100 dark:border-gray-700">
          <button 
            onClick={() => { 
                setUser(null); 
                setView('landing'); 
                localStorage.removeItem('user');
                localStorage.removeItem('profile');
            }}
            className="flex items-center gap-3 w-full p-3 text-gray-500 dark:text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
          >
            <LogOut size={20} />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-8">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-50 tracking-tight">
              {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}
            </h2>
            <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 mt-1">
              <span>{getGreeting()}, {user?.role === 'student' ? profile?.name : 'Administrator'}</span>
              <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full mx-1"></span>
              <div className="flex items-center gap-1.5 font-bold text-gray-700 dark:text-gray-300">
                <Clock size={16} className="text-indigo-600" />
                {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {user?.role === 'student' && (
              <div className="relative">
                <button 
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="relative w-10 h-10 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full flex items-center justify-center text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 shadow-sm transition-colors"
                >
                  <Bell size={20} />
                  {notifications.length > 0 && (
                    <span className="absolute top-2 right-2.5 w-2 h-2 bg-red-500 rounded-full animate-pulse border border-white"></span>
                  )}
                </button>
                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-xl overflow-hidden z-50">
                    <div className="bg-gray-50 dark:bg-gray-800 px-4 py-3 border-b border-gray-100 dark:border-gray-700 font-bold flex justify-between items-center">
                      <span>Notifications</span>
                      <span className="bg-indigo-100 text-indigo-700 text-[10px] px-2 py-0.5 rounded-full">{notifications.length} new</span>
                    </div>
                    <div className="max-h-80 overflow-y-auto">
                      {notifications.length > 0 ? (
                        notifications.map(n => (
                          <div key={n.id} className="p-4 border-b border-gray-50 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition cursor-pointer">
                            <p className="text-[10px] font-bold text-indigo-500 uppercase tracking-wide mb-1">{n.type}</p>
                            <p className="text-sm text-gray-800 dark:text-gray-200 font-medium">{n.text}</p>
                          </div>
                        ))
                      ) : (
                        <div className="p-8 text-center text-gray-400 text-sm">No new notifications</div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
            <button 
              onClick={() => setIsDarkMode(!isDarkMode)} 
              className="w-10 h-10 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full flex items-center justify-center text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 shadow-sm transition-colors"
              title="Toggle Dark Mode"
            >
              {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <div className="text-right">
              <p className="font-semibold text-gray-900 dark:text-gray-50">{user?.email}</p>
              <p className="text-xs text-indigo-600 font-bold uppercase tracking-wider">{user?.role}</p>
            </div>
            <div className="w-12 h-12 bg-gray-200 rounded-full border-2 border-white shadow-sm dark:shadow-none overflow-hidden">
              <img 
                src={user?.role === 'student' && profile?.profile_image ? profile.profile_image : `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.email}`} 
                alt="avatar" 
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </header>

        <AnimatePresence mode="wait">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : (
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >              {(user?.role === 'student' || user?.role === 'parent') ? (
                <StudentDashboard 
                  tab={activeTab} 
                  profile={profile} 
                  timetable={timetable} 
                  attendance={attendance} 
                  markAttendance={markAttendance}
                  announcements={announcements}
                  setActiveTab={setActiveTab}
                  user={user}
                  showToast={showToast}
                  fetchInitialData={fetchInitialData}
                  fetchLeaves={fetchLeaves}
                  marks={marks}
                  fetchMarks={fetchMarks}
                  leaves={leaves}
                  mentors={mentors}
                  allStudents={allStudents}
                  placements={placements}
                />
              ) : (
                <CollegeDashboard 
                  user={user}
                  profile={profile}
                  tab={activeTab} 
                  students={allStudents} 
                  mentors={mentors}
                  assignMentor={assignMentor}
                  fetchInitialData={fetchInitialData}
                  fetchLeaves={fetchLeaves}
                  showToast={showToast}
                  timetable={timetable}
                  markAttendance={markAttendance}
                  marks={marks}
                  fetchMarks={fetchMarks}
                  leaves={leaves}
                  attendance={attendance}
                  placements={placements}
                />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

function FeatureCard({ icon, title, description, image }: { icon: any, title: string, description: string, image: string }) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm dark:shadow-none hover:shadow-xl hover:-translate-y-2 transition-all duration-300 overflow-hidden group">
      <div className="h-48 overflow-hidden">
        <img src={image} alt={title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" referrerPolicy="no-referrer" />
      </div>
      <div className="p-8">
        <div className="mb-6">{icon}</div>
        <h3 className="text-xl font-bold text-gray-900 dark:text-gray-50 mb-3">{title}</h3>
        <p className="text-gray-500 dark:text-gray-400 leading-relaxed">{description}</p>
      </div>
    </div>
  );
}

// --- Sub-Components ---

function SidebarItem({ icon, label, active, onClick }: { icon: any, label: string, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={`flex items-center gap-3 w-full p-3 rounded-xl transition-all ${active ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:bg-gray-800 hover:text-gray-900 dark:text-gray-50'}`}
    >
      {icon}
      <span className="font-semibold">{label}</span>
    </button>
  );
}

function StudentDashboard({ tab, profile, timetable, attendance, markAttendance, announcements, setActiveTab, user, showToast, fetchInitialData, fetchLeaves, marks, fetchMarks, leaves, mentors, allStudents, placements }: any) {
  const studentTimetable = timetable.filter((t: any) => !t.department || t.department === profile?.department);
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const todayClasses = studentTimetable.filter((t: any) => t.day === today);

  if (tab === 'overview') {
    const presentCount = attendance.filter((a: any) => a.status === 1).length;
    const totalCount = attendance.length;
    const percentage = totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0;

    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard title="Attendance Rate" value={`${percentage}%`} subtitle={`${presentCount}/${totalCount} sessions`} color="indigo" icon={<Calendar />} />
        <StatCard title="Today's Classes" value={todayClasses.length} subtitle="Scheduled for today" color="emerald" icon={<BookOpen />} />
        <StatCard title="Mentor" value={profile?.mentor_name || 'Not Assigned'} subtitle="Academic Advisor" color="amber" icon={<Users />} />
        
        <div className="md:col-span-2 bg-gradient-to-br from-indigo-600 to-indigo-800 p-8 rounded-[2.5rem] text-white shadow-xl shadow-indigo-100 flex flex-col justify-center relative overflow-hidden">
          <div className="absolute -right-10 -top-10 w-64 h-64 bg-white/5 rounded-full blur-3xl"></div>
          <div className="absolute -bottom-10 right-20 w-40 h-40 bg-indigo-400/20 rounded-full blur-2xl"></div>
          
          <div className="relative z-10 flex flex-col md:flex-row items-center gap-8">
            <div className="flex-1">
              <h3 className="text-3xl font-bold mb-4">Academic Progress</h3>
              <p className="text-indigo-100 text-lg mb-8 leading-relaxed">
                You've attended <span className="font-bold text-white">{percentage}%</span> of your classes so far. Keep it up! 
                Check the Attendance tab for your full weekly timetable and marking.
              </p>
              <div className="flex gap-4">
                 <button onClick={() => setActiveTab('attendance')} className="bg-white dark:bg-gray-900 text-indigo-600 px-8 py-3 rounded-2xl font-bold hover:bg-indigo-50 transition-all shadow-lg">
                    View Timetable
                 </button>
                 <button onClick={() => setActiveTab('profile')} className="bg-white dark:bg-gray-900/10 text-white border border-white/20 px-8 py-3 rounded-2xl font-bold hover:bg-white dark:bg-gray-900/20 transition-all">
                    Update Profile
                 </button>
              </div>
            </div>
            
            <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
               <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="40" className="stroke-white/20" strokeWidth="8" fill="none" />
                  <motion.circle 
                    cx="50" cy="50" r="40" className="stroke-white" strokeWidth="8" fill="none" strokeLinecap="round"
                    initial={{ strokeDasharray: "0 251" }}
                    animate={{ strokeDasharray: `${(percentage / 100) * 251} 251` }}
                    transition={{ duration: 1.5, ease: "easeOut", delay: 0.2 }}
                  />
               </svg>
               <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-3xl font-extrabold">{percentage}%</span>
               </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none">
          <h3 className="text-xl font-bold mb-4">Announcements</h3>
          <div className="space-y-4">
            {announcements.map((ann: any) => (
              <div key={ann.id} className="p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700">
                <div className="flex justify-between items-start mb-1">
                  <h4 className="font-bold text-gray-900 dark:text-gray-50 text-sm">{ann.title}</h4>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                    ann.type === 'urgent' ? 'bg-red-100 text-red-700' : 
                    ann.type === 'event' ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                  }`}>
                    {ann.type}
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2">{ann.content}</p>
                <p className="text-[10px] text-gray-400 mt-2">{ann.date}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (tab === 'attendance') {
    const presentCount = attendance.filter((a: any) => a.status === 1).length;
    const absentCount = attendance.filter((a: any) => a.status === 0).length;
    const totalCount = attendance.length;
    const todayStr = new Date().toISOString().split('T')[0];

    const subjectSummary = Object.values(attendance.reduce((acc: any, record: any) => {
        if (!acc[record.subject]) {
          const match = record.subject.match(/(.+)\s\((.+)\)/);
          acc[record.subject] = {
            name: match ? match[1] : record.subject,
            code: match ? match[2] : '-',
            conducted: 0,
            present: 0,
            absent: 0
          };
        }
        acc[record.subject].conducted++;
        if (record.status === 1) acc[record.subject].present++;
        else acc[record.subject].absent++;
        return acc;
      }, {}));

    return (
      <div className="space-y-8">
        {/* Statistics Report Card */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard title="Total Present" value={presentCount} subtitle="Sessions Attended" color="emerald" icon={<CheckCircle2 />} />
          <StatCard title="Total Absent" value={absentCount} subtitle="Sessions Missed" color="red" icon={<XCircle />} />
          <StatCard title="Attendance Rate" value={totalCount > 0 ? Math.round((presentCount / totalCount) * 100) + '%' : '0%'} subtitle="Academic Standing" color="indigo" icon={<Calendar />} />
        </div>

        {/* Weekly Timetable & Marking Grid */}
        <div className="bg-white dark:bg-gray-900 rounded-[2.5rem] border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none overflow-hidden">
          <div className="p-8 border-b border-gray-100 dark:border-gray-700 flex flex-col md:flex-row justify-between items-center gap-4 bg-gradient-to-r from-indigo-50/50 to-white">
            <div>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-50 flex items-center gap-3">
                 <ClipboardList className="text-indigo-600" /> Weekly Schedule & Marking
              </h3>
              <p className="text-gray-500 dark:text-gray-400 mt-1">Mark your attendance for today's classes based on the timetable.</p>
            </div>
            <div className="flex items-center gap-3 bg-white dark:bg-gray-900 px-6 py-3 rounded-2xl border border-indigo-100 shadow-sm dark:shadow-none text-indigo-700 font-bold">
               <Calendar size={20} /> Today: {today}
            </div>
          </div>
          
          <div className="p-8">
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map(dayName => {
                const dayClasses = studentTimetable.filter((t: any) => t.day === dayName);
                const isToday = dayName === today;
                
                return (
                  <div key={dayName} className={`flex flex-col rounded-3xl border transition-all duration-300 ${isToday ? 'border-indigo-300 bg-indigo-50/20 ring-4 ring-indigo-50/50 scale-[1.02]' : 'border-gray-100 dark:border-gray-700 bg-gray-50/30'}`}>
                    <div className={`p-4 text-center border-b font-extrabold tracking-wider ${isToday ? 'bg-indigo-600 text-white rounded-t-[1.4rem]' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded-t-[1.4rem]'}`}>
                      {dayName.toUpperCase()}
                    </div>
                    <div className="p-4 flex-1 space-y-4">
                      {dayClasses.length > 0 ? dayClasses.map((item: any) => {
                         return (
                          <div key={item.id} className="p-4 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm dark:shadow-none hover:shadow-md transition-shadow">
                            <p className="font-bold text-gray-900 dark:text-gray-50 leading-tight mb-1">{item.subject}</p>
                            <div className="flex items-center gap-1.5 text-[11px] text-gray-400 font-bold">
                               <Calendar size={12} /> {item.start_time} - {item.end_time}
                            </div>
                          </div>
                        );
                      }) : (
                        <div className="flex flex-col items-center justify-center py-8 opacity-40">
                           <BookOpen size={24} className="text-gray-300 mb-2" />
                           <p className="text-[10px] font-bold text-gray-400 uppercase">Empty</p>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Subject wise Summary Table */}
        <div className="bg-white dark:bg-gray-900 rounded-[2.5rem] border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none overflow-hidden text-sm">
           <div className="p-8 border-b border-gray-100 dark:border-gray-700 bg-gradient-to-r from-emerald-50/50 to-white">
              <h3 className="text-xl font-bold flex items-center gap-3">
                 <ClipboardList className="text-emerald-600" /> Subject-wise Attendance Summary
              </h3>
           </div>
           <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700">
                <tr>
                  <th className="p-6 font-bold text-gray-700 dark:text-gray-200">Subject Name</th>
                  <th className="p-6 font-bold text-gray-700 dark:text-gray-200">Code</th>
                  <th className="p-6 font-bold text-gray-700 dark:text-gray-200 text-center">Conducted</th>
                  <th className="p-6 font-bold text-gray-700 dark:text-gray-200 text-center">Present</th>
                  <th className="p-6 font-bold text-gray-700 dark:text-gray-200 text-center">Absent</th>
                  <th className="p-6 font-bold text-gray-700 dark:text-gray-200 text-center">Percentage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {subjectSummary.length > 0 ? (subjectSummary as any[]).map((subj: any, i: number) => (
                  <tr key={i} className="hover:bg-gray-50 dark:bg-gray-800 transition-colors">
                    <td className="p-6 font-bold text-gray-900 dark:text-gray-50">{subj.name}</td>
                    <td className="p-6 text-gray-600 dark:text-gray-300 font-medium">{subj.code}</td>
                    <td className="p-6 text-center font-bold text-gray-700 dark:text-gray-200">{subj.conducted}</td>
                    <td className="p-6 text-center font-bold text-emerald-600">{subj.present}</td>
                    <td className="p-6 text-center font-bold text-red-600">{subj.absent}</td>
                    <td className="p-6 text-center">
                       <span className={`px-4 py-1.5 rounded-full text-[10px] font-extrabold ${
                         (subj.present / subj.conducted) * 100 >= 75 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                       }`}>
                          {Math.round((subj.present / subj.conducted) * 100)}%
                       </span>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={6} className="p-12 text-center text-gray-400 font-medium italic">No subjects tracked yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
           </div>
        </div>

        {/* Detailed Report Table */}
        <div className="bg-white dark:bg-gray-900 rounded-[2.5rem] border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none overflow-hidden text-sm">
           <div className="p-8 border-b border-gray-100 dark:border-gray-700">
              <h3 className="text-xl font-bold flex items-center gap-3">
                 <ClipboardList className="text-indigo-600" /> Attendance History Report
              </h3>
           </div>
           <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700">
                <tr>
                  <th className="p-6 font-bold text-gray-700 dark:text-gray-200">Date</th>
                  <th className="p-6 font-bold text-gray-700 dark:text-gray-200">Subject</th>
                  <th className="p-6 font-bold text-gray-700 dark:text-gray-200">Scheduled Time</th>
                  <th className="p-6 font-bold text-gray-700 dark:text-gray-200">Attendance Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {attendance.length > 0 ? attendance.map((record: any, idx: number) => {
                  const statusCount = attendance.slice(idx).filter((r: any) => r.status === record.status).length;
                  return (
                    <tr key={record.id} className="hover:bg-gray-50 dark:bg-gray-800 transition-colors">
                      <td className="p-6 text-gray-600 dark:text-gray-300 font-medium">{record.date}</td>
                      <td className="p-6 font-bold text-gray-900 dark:text-gray-50">{record.subject}</td>
                      <td className="p-6 text-gray-500 dark:text-gray-400 font-medium">{record.start_time}</td>
                      <td className="p-6">
                        <span className={`px-4 py-1.5 rounded-full text-[10px] font-extrabold flex items-center gap-2 w-fit ${record.status === 1 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                          {record.status === 1 ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                          {statusCount} {record.status === 1 ? 'PRESENT' : 'ABSENT'}
                        </span>
                      </td>
                    </tr>
                  );
                }) : (
                  <tr>
                    <td colSpan={4} className="p-12 text-center text-gray-400 font-medium italic">No attendance data available yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
           </div>
        </div>
      </div>
    );
  }

  if (tab === 'mentorship') {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none text-center">
          <div className="w-24 h-24 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Users className="text-amber-600 w-12 h-12" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-50 mb-2">Your Mentor</h3>
          {profile?.mentor_name ? (
            <>
              <p className="text-xl text-indigo-600 font-semibold mb-4">{profile.mentor_name}</p>
              <p className="text-gray-500 dark:text-gray-400 mb-8">Your mentor is here to guide you through your academic journey, provide career advice, and help with any challenges you face.</p>
              <button onClick={() => setActiveTab('messages')} className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-indigo-700 transition-all">
                Send Message
              </button>
            </>
          ) : (
            <p className="text-gray-500 dark:text-gray-400">No mentor has been assigned to you yet. Please contact the administration.</p>
          )}
        </div>
      </div>
    );
  }

  if (tab === 'leaves') {
    return <LeaveManagement user={user} leaves={leaves} fetchLeaves={fetchLeaves} profile={profile} showToast={showToast} />;
  }

  if (tab === 'messages') {
    return <ChatSystem user={user} profile={profile} mentors={mentors} allStudents={allStudents} showToast={showToast} />;
  }

  if (tab === 'certificates') {
    return <CertificateGenerator profile={profile} attendance={attendance} />;
  }

  if (tab === 'profile') {
    const [editMode, setEditMode] = useState(false);
    const [formData, setFormData] = useState({ ...profile });

    useEffect(() => {
      setFormData({ ...profile });
    }, [profile]);

    const handleUpdate = async (e: React.FormEvent) => {
      e.preventDefault();
      const endpoint = '/api/student/profile/update';
      const { id, user_id, mentor_name, present_count, total_count, ...cleanData } = formData;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, ...cleanData })
      });
      const result = await res.json();
      if (res.ok) {
        showToast('Profile updated successfully!', 'success');
        setEditMode(false);
        fetchInitialData();
      } else {
        showToast(`Error: ${result.error || 'Failed to update profile'}`, 'error');
      }
    };

    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <form onSubmit={handleUpdate} className="space-y-6 pb-12">
          {/* Header */}
          <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none overflow-hidden p-8 flex flex-col md:flex-row items-center gap-8">
            <div className="relative group">
              <div className="w-32 h-32 bg-indigo-50 rounded-3xl border-4 border-white shadow-md overflow-hidden shrink-0">
                <img 
                  src={formData.profile_image || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile?.name}`} 
                  alt="profile" 
                  className="w-full h-full object-cover"
                />
              </div>
              {editMode && (
                <label className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-3xl cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity">
                   <Camera className="text-white w-8 h-8" />
                   <input 
                     type="file" 
                     className="hidden" 
                     accept="image/*"
                     onChange={(e) => {
                       const file = e.target.files?.[0];
                       if (file) {
                         const reader = new FileReader();
                         reader.onload = (event) => {
                           const img = new Image();
                           img.onload = () => {
                             const canvas = document.createElement('canvas');
                             const MAX_SIZE = 500;
                             let width = img.width;
                             let height = img.height;

                             if (width > height) {
                               if (width > MAX_SIZE) {
                                 height *= MAX_SIZE / width;
                                 width = MAX_SIZE;
                               }
                             } else {
                               if (height > MAX_SIZE) {
                                 width *= MAX_SIZE / height;
                                 height = MAX_SIZE;
                               }
                             }
                             canvas.width = width;
                             canvas.height = height;
                             const ctx = canvas.getContext('2d');
                             ctx?.drawImage(img, 0, 0, width, height);
                             const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
                             setFormData({ ...formData, profile_image: dataUrl });
                           };
                           img.src = event.target?.result as string;
                         };
                         reader.readAsDataURL(file);
                       }
                     }}
                   />
                </label>
              )}
            </div>
            <div className="text-center md:text-left flex-1">
              <h3 className="text-3xl font-bold text-gray-900 dark:text-gray-50 mb-1">{profile?.name}</h3>
              <p className="text-indigo-600 font-semibold mb-4">{profile?.department} Student • Roll No: {profile?.roll_no}</p>
              {!editMode && (
                <button 
                  type="button"
                  onClick={() => setEditMode(true)}
                  className="bg-indigo-600 text-white px-6 py-2 rounded-xl font-bold hover:bg-indigo-700 transition-all flex items-center gap-2 mx-auto md:mx-0"
                >
                  Edit Student Details
                </button>
              )}
            </div>
            {editMode && (
              <div className="flex gap-2">
                <button 
                  type="button"
                  onClick={() => setEditMode(false)}
                  className="bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 px-6 py-2 rounded-xl font-bold hover:bg-gray-200 transition-all"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="bg-indigo-600 text-white px-6 py-2 rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg"
                >
                  Save Changes
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Section 1: Application and Course Details (Read-only) */}
            <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none col-span-1 md:col-span-2">
              <h4 className="text-lg font-bold text-gray-900 dark:text-gray-50 mb-6 flex items-center gap-2">
                <GraduationCap size={20} className="text-indigo-600" /> Application & Course Details
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <ProfileInfo label="Full Name" value={profile?.name} />
                <ProfileInfo label="Roll Number" value={profile?.roll_no} />
                <ProfileInfo label="Department" value={profile?.department} />
                <ProfileInfo label="Current Mentor" value={profile?.mentor_name || 'Unassigned'} />
                <ProfileInfo label="Admission Year" value={profile?.admission_year} />
                <ProfileInfo label="Batch" value={profile?.batch} />
              </div>
              <p className="mt-4 text-[10px] text-gray-400 font-medium italic">* Application details are managed by the administration and cannot be changed by the student.</p>
            </div>

            {/* Section 2: Student Details (Editable) */}
            <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none col-span-1 md:col-span-2">
              <h4 className="text-lg font-bold text-gray-900 dark:text-gray-50 mb-6 flex items-center gap-2">
                <User size={20} className="text-indigo-600" /> Personal Information
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <ProfileInfo label="Full Name" value={profile?.name} />
                <EditableField editMode={editMode} label="Email Address" value={formData.email || profile?.email} onChange={v => setFormData({...formData, email: v})} />
                <EditableField editMode={editMode} label="Mobile Number" value={formData.mobile_no} onChange={v => setFormData({...formData, mobile_no: v})} />
                <EditableField editMode={editMode} label="Date of Birth" type="date" value={formData.dob} onChange={v => setFormData({...formData, dob: v})} />
                <EditableField editMode={editMode} label="Gender" value={formData.gender} onChange={v => setFormData({...formData, gender: v})} />
                <EditableField editMode={editMode} label="Religion" value={formData.religion} onChange={v => setFormData({...formData, religion: v})} />
                <div className="col-span-1 md:col-span-3">
                  <EditableField editMode={editMode} label="Permanent Address" value={formData.address} onChange={v => setFormData({...formData, address: v})} isTextArea />
                </div>
              </div>
            </div>

            {/* Section 3: Father's Information */}
            <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none">
              <h4 className="text-lg font-bold text-gray-900 dark:text-gray-50 mb-6 flex items-center gap-2">
                <User size={20} className="text-amber-600" /> Father's Information
              </h4>
              <div className="space-y-4">
                <EditableField editMode={editMode} label="Father's Name" value={formData.father_name} onChange={v => setFormData({...formData, father_name: v})} />
                <EditableField editMode={editMode} label="Occupation" value={formData.father_occupation} onChange={v => setFormData({...formData, father_occupation: v})} />
                <EditableField editMode={editMode} label="Annual Income" value={formData.father_income} onChange={v => setFormData({...formData, father_income: v})} />
                <EditableField editMode={editMode} label="Mobile Number" value={formData.father_mobile} onChange={v => setFormData({...formData, father_mobile: v})} />
                <EditableField editMode={editMode} label="Email" value={formData.father_email} onChange={v => setFormData({...formData, father_email: v})} />
              </div>
            </div>

            {/* Section 4: Mother's Information */}
            <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none">
              <h4 className="text-lg font-bold text-gray-900 dark:text-gray-50 mb-6 flex items-center gap-2">
                <User size={20} className="text-emerald-600" /> Mother's Information
              </h4>
              <div className="space-y-4">
                <EditableField editMode={editMode} label="Mother's Name" value={formData.mother_name} onChange={v => setFormData({...formData, mother_name: v})} />
                <EditableField editMode={editMode} label="Occupation" value={formData.mother_occupation} onChange={v => setFormData({...formData, mother_occupation: v})} />
                <EditableField editMode={editMode} label="Annual Income" value={formData.mother_income} onChange={v => setFormData({...formData, mother_income: v})} />
                <EditableField editMode={editMode} label="Mobile Number" value={formData.mother_mobile} onChange={v => setFormData({...formData, mother_mobile: v})} />
                <EditableField editMode={editMode} label="Email" value={formData.mother_email} onChange={v => setFormData({...formData, mother_email: v})} />
              </div>
            </div>
          </div>
        </form>
      </div>
    );
  }

  if (tab === 'marks') {
    const marksData = Array.isArray(marks) ? marks : [];
    return (
      <div className="space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard title="Overall CGPA" value={(marksData.length > 0 ? (marksData.reduce((acc, m) => acc + (m.marks_obtained / m.total_marks), 0) / marksData.length * 10).toFixed(2) : "0.00")} subtitle="Academic Performance" color="indigo" icon={<Award />} />
          <StatCard title="Courses Completed" value={marksData.length} subtitle="With valid grades" color="emerald" icon={<BookOpen />} />
          <StatCard title="Current Semester" value={marksData.length > 0 ? Math.max(...marksData.map((m: any) => m.semester)) : 1} subtitle="Ongoing Term" color="amber" icon={<Calendar />} />
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-[2.5rem] border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none overflow-hidden">
          <div className="p-8 border-b border-gray-100 dark:border-gray-700 bg-gradient-to-r from-indigo-50/50 to-white flex justify-between items-center">
            <div>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-50 flex items-center gap-3">
                <Award className="text-indigo-600" /> Academic Results
              </h3>
              <p className="text-gray-500 dark:text-gray-400 mt-1">View your performance across different subjects and semesters.</p>
            </div>
            <button onClick={() => window.print()} className="flex items-center gap-2 px-6 py-2 bg-white border border-gray-200 rounded-xl font-bold text-sm hover:bg-gray-50 transition-all">
              <Download size={18} /> Download Transcript
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700">
                <tr>
                  <th className="p-6 font-bold text-gray-700 dark:text-gray-200">Semester</th>
                  <th className="p-6 font-bold text-gray-700 dark:text-gray-200">Subject</th>
                  <th className="p-6 font-bold text-gray-700 dark:text-gray-200">Exam Type</th>
                  <th className="p-6 font-bold text-gray-700 dark:text-gray-200 text-center">Score</th>
                  <th className="p-6 font-bold text-gray-700 dark:text-gray-200">Mentor Remarks</th>
                  <th className="p-6 font-bold text-gray-700 dark:text-gray-200 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {marksData.length > 0 ? marksData.map((m: any) => (
                  <tr key={m.id} className="hover:bg-gray-50 dark:bg-gray-800 transition-colors">
                    <td className="p-6 font-bold text-indigo-600">Sem {m.semester}</td>
                    <td className="p-6 font-bold text-gray-900 dark:text-gray-50">{m.subject}</td>
                    <td className="p-6 text-gray-500 font-medium">{m.exam_type}</td>
                    <td className="p-6 text-center">
                      <div className="flex flex-col items-center">
                        <span className="font-extrabold text-gray-900 dark:text-gray-50">{m.marks_obtained} / {m.total_marks}</span>
                        <div className="w-24 h-1.5 bg-gray-100 rounded-full mt-2 overflow-hidden">
                          <div className={`h-full ${m.marks_obtained/m.total_marks >= 0.75 ? 'bg-emerald-500' : 'bg-amber-500'}`} style={{ width: `${(m.marks_obtained/m.total_marks)*100}%` }}></div>
                        </div>
                      </div>
                    </td>
                    <td className="p-6">
                       {m.mentor_feedback ? (
                         <div className="flex items-center gap-2 text-indigo-600 font-bold italic text-sm">
                           <MessageSquare size={14} /> {m.mentor_feedback}
                         </div>
                       ) : (
                         <span className="text-gray-300 italic text-xs">Waiting for feedback...</span>
                       )}
                    </td>
                    <td className="p-6 text-center">
                      <span className={`px-4 py-1.5 rounded-full text-[10px] font-extrabold ${m.marks_obtained/m.total_marks >= 0.4 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                        {m.marks_obtained/m.total_marks >= 0.4 ? 'PASSED' : 'FAILED'}
                      </span>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={5} className="p-12 text-center text-gray-400 font-medium italic">No marks recorded yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (tab === 'placements') {
    const handleApply = async (placementId: number) => {
      try {
        const res = await fetch('/api/placements.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'apply', placement_id: placementId, student_id: profile?.id })
        });
        if (res.ok) {
          showToast('Applied successfully!');
          fetchInitialData();
        } else {
          const data = await res.json();
          showToast(data.error || 'Application failed', 'error');
        }
      } catch (err) {
        showToast('Connection error', 'error');
      }
    };

    return (
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-3xl p-8 text-white flex justify-between items-center shadow-lg shadow-indigo-600/20">
          <div>
            <h2 className="text-3xl font-extrabold mb-2">Career & Placements</h2>
            <p className="text-indigo-100 font-medium">Explore and apply for upcoming placement drives</p>
          </div>
          <Briefcase size={48} className="text-indigo-200" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(placements || []).map((p: any) => (
            <div key={p.id} className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm p-6 flex flex-col h-full group hover:-translate-y-1 transition-all overflow-hidden relative">
              <div className="absolute top-0 right-0 p-4">
                {p.application_status ? (
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${p.application_status === 'Selected' ? 'bg-emerald-100 text-emerald-700' : p.application_status === 'Shortlisted' ? 'bg-indigo-100 text-indigo-700' : p.application_status === 'Rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                    {p.application_status}
                  </span>
                ) : null}
              </div>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-50 mb-1">{p.company_name}</h3>
              <p className="font-medium text-emerald-600 mb-4">{p.job_role} • {p.package}</p>
              
              <div className="space-y-2 mb-6 flex-1">
                <p className="text-sm text-gray-500 dark:text-gray-400"><strong>Criteria:</strong> {p.eligibility_criteria}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400"><strong>Deadline:</strong> {p.deadline}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400"><strong>Interview:</strong> {p.interview_date}</p>
              </div>

              {!p.application_status ? (
                <button 
                  onClick={() => handleApply(p.id)}
                  className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition"
                >
                  Apply Now
                </button>
              ) : (
                <div className="w-full py-3 bg-gray-100 dark:bg-gray-800 text-gray-500 rounded-xl font-bold text-center">
                  Application Submitted
                </div>
              )}
            </div>
          ))}
          {(!placements || placements.length === 0) && (
            <div className="col-span-full py-12 text-center text-gray-400 italic">No placement drives available right now.</div>
          )}
        </div>
      </div>
    );
  }

  return null;
}

function CollegeDashboard({ user, profile, tab, students: allStudentsInput, mentors, assignMentor, fetchInitialData, fetchLeaves, showToast, timetable, markAttendance, marks, fetchMarks, leaves: allLeavesInput, attendance, placements }: any) {
  const students = (user.role === 'mentor' && profile) 
    ? allStudentsInput.filter((s: any) => s.mentor_id === profile.id)
    : allStudentsInput;
    
  const leaves = (user.role === 'mentor' && profile)
    ? allLeavesInput.filter((l: any) => students.some((s: any) => s.id === l.student_id))
    : allLeavesInput;
  const [markingForm, setMarkingForm] = useState({ student_id: '', subject: '', marks_obtained: '', total_marks: '100', exam_type: 'Mid-Term', semester: '1' });
  const [newPlacement, setNewPlacement] = useState({ company_name: '', job_role: '', package: '', eligibility_criteria: '', deadline: '', interview_date: '' });
  const [selectedPlacement, setSelectedPlacement] = useState<any>(null);
  const [placementApplicants, setPlacementApplicants] = useState<any[]>([]);
  const [newAnnouncement, setNewAnnouncement] = useState({ title: '', content: '', type: 'academic' });
  const [newMentor, setNewMentor] = useState({ name: '', department: '', email: '' });
  const [newTT, setNewTT] = useState({ day: 'Monday', subject: '', department: '', start_time: '09:00', end_time: '10:00' });
  const [ttDepartmentFilter, setTtDepartmentFilter] = useState('');
  const [selectedMarkingSlot, setSelectedMarkingSlot] = useState<number | null>(null);
  const [markingDate, setMarkingDate] = useState(new Date().toISOString().split('T')[0]);
  const [markingDepartment, setMarkingDepartment] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  
  const [editingStudent, setEditingStudent] = useState<any>(null);
  const [editForm, setEditForm] = useState({ name: '', roll_no: '', department: '', email: '', mobile_no: '' });
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [newStudent, setNewStudent] = useState({ name: '', email: '', password: '', role: 'student', roll_no: '', department: '' });

  const handleUpdateStudent = async () => {
      const res = await fetch('/api/students', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: editingStudent, ...editForm })
      });
      if (res.ok) {
          showToast('Student updated successfully!');
          setEditingStudent(null);
          fetchInitialData();
      } else {
          showToast('Failed to update student', 'error');
      }
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    const dataToSend = {
      ...newStudent,
      password: "Password123!",
      roll_no: "S-" + Math.floor(100000 + Math.random() * 900000)
    };
    const res = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dataToSend)
    });
    const data = await res.json();
    if (data.success) {
      showToast('Student added successfully!', 'success');
      setNewStudent({ name: '', email: '', password: '', role: 'student', roll_no: '', department: '' });
      setShowAddStudent(false);
      fetchInitialData();
    } else {
      showToast(data.error || 'Failed to add student', 'error');
    }
  };

  const handleDeleteStudent = async (id: number) => {
      if (!window.confirm('Are you sure you want to delete this student?')) return;
      const res = await fetch(`/api/students?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
          showToast('Student deleted successfully!');
          fetchInitialData();
      } else {
          showToast('Failed to delete student', 'error');
      }
  };

  const exportToExcel = () => {
    const ws = XLSX.utils.json_to_sheet(students.map((s: any) => ({
      'Full Name': s.name,
      'Email': s.email || '-',
      'Roll No': s.roll_no,
      'Department': s.department,
      'Mobile No': s.mobile_no || '-',
      'Present Sessions': s.present_count,
      'Total Sessions': s.total_count
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Students");
    XLSX.writeFile(wb, "EduTrack_Students.xlsx");
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    doc.text("EduTrack Pro - Students List", 14, 15);
    
    const tableBody = students.map((s: any) => [
      '', 
      s.name, 
      s.email || '-', 
      s.roll_no, 
      s.department, 
      s.mobile_no || '-'
    ]);

    autoTable(doc, {
      startY: 20,
      head: [['Photo', 'Name', 'Email', 'Roll No', 'Department', 'Mobile']],
      body: tableBody,
      bodyStyles: { minCellHeight: 15 },
      didDrawCell: function(data) {
        if (data.column.index === 0 && data.cell.section === 'body') {
          const student = students[data.row.index];
          if (student?.profile_image) {
            try {
              // Extract the image format from data URI if present (e.g. data:image/jpeg;base64,...)
              let imgFormat = 'JPEG';
              if (student.profile_image.includes('image/png')) imgFormat = 'PNG';
              
              doc.addImage(
                student.profile_image, 
                imgFormat, 
                data.cell.x + 2, 
                data.cell.y + 2, 
                10, 
                10
              );
            } catch (e) {
              console.error("Error adding image to PDF", e);
            }
          }
        }
      }
    });
    
    doc.save("EduTrack_Students.pdf");
  };

  const importFromExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws);
        
        let successCount = 0;
        for(const row of data as any[]) {
          const reqStudent = {
            name: row['Full Name'] || row['name'] || '',
            email: row['Email'] || row['email'] || '',
            password: "Password123!",
            role: 'student',
            roll_no: row['Roll No'] || row['roll_no'] || ("S-" + Math.floor(100000 + Math.random() * 900000)),
            department: row['Department'] || row['department'] || '',
            mobile_no: row['Mobile No'] || row['Phone'] || row['mobile_no'] || ''
          };
          
          if(reqStudent.name && reqStudent.email && reqStudent.department) {
             const res = await fetch('/api/register', {
               method: 'POST',
               headers: { 'Content-Type': 'application/json' },
               body: JSON.stringify(reqStudent)
             });
             if(res.ok) successCount++;
          }
        }
        
        showToast(`Imported ${successCount} students successfully!`, 'success');
        fetchInitialData();
      } catch (err) {
        showToast('Failed to import data', 'error');
      }
    };
    reader.readAsBinaryString(file);
    e.target.value = '';
  };

  const filteredStudents = students.filter((s: any) => 
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    s.roll_no.toLowerCase().includes(searchQuery.toLowerCase()) || 
    s.department.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAddAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/announcements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newAnnouncement)
    });
    if (res.ok) {
      showToast('Announcement posted!');
      setNewAnnouncement({ title: '', content: '', type: 'academic' });
      fetchInitialData();
    }
  };

  const handleAddMentor = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/mentors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newMentor)
      });
      const data = await res.json();
      if (res.ok) {
        showToast('Mentor added successfully!');
        setNewMentor({ name: '', department: '', email: '' });
        fetchInitialData();
      } else {
        showToast(data.error || 'Failed to add mentor', 'error');
      }
    } catch (err) {
      showToast('Connection error', 'error');
    }
  };

  const deleteMentor = async (id: number) => {
    if (!window.confirm('Delete this mentor and their linked user account?')) return;
    try {
      const res = await fetch(`/api/mentors?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast('Mentor deleted successfully');
        fetchInitialData();
      } else {
        const data = await res.json();
        showToast(data.error || 'Failed to delete mentor', 'error');
      }
    } catch (err) {
      showToast('Connection error', 'error');
    }
  };

  const handleAddTT = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/timetable', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newTT)
    });
    if (res.ok) {
      showToast('Timetable updated!');
      setNewTT({ day: 'Monday', subject: '', department: '', start_time: '09:00', end_time: '10:00' });
      fetchInitialData();
    }
  };

  const deleteTT = async (id: number) => {
    const res = await fetch(`/api/timetable/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast('Entry removed');
      fetchInitialData();
    }
  };

  if (tab === 'students') {
    return (
      <div className="space-y-6">
        <div className="bg-white dark:bg-gray-900 rounded-[2.5rem] border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none overflow-hidden min-h-[500px]">
          <div className="p-8 border-b border-gray-100 dark:border-gray-700 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-indigo-50/50 to-white">
            <div>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-50 flex items-center gap-3">
                 <GraduationCap className="text-indigo-600" /> Manage Students
              </h3>
              <p className="text-gray-500 dark:text-gray-400 mt-1">View, update, or remove student accounts.</p>
            </div>
            <div className="flex gap-4 items-center w-full md:w-auto flex-wrap justify-end">
              <label className="cursor-pointer flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 font-bold rounded-xl hover:bg-gray-200 transition-all text-sm">
                <Upload size={16} /> Import Excel
                <input type="file" accept=".xlsx, .xls, .csv" className="hidden" onChange={importFromExcel} />
              </label>
              <div className="flex bg-gray-100 dark:bg-gray-800 rounded-xl overflow-hidden text-sm font-bold">
                <button onClick={exportToExcel} className="flex items-center gap-2 px-4 py-2 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 transition-all border-r border-gray-200 dark:border-gray-700">
                  <Download size={16} /> Excel
                </button>
                <button onClick={exportToPDF} className="flex items-center gap-2 px-4 py-2 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 transition-all">
                  <FileText size={16} /> PDF
                </button>
              </div>
              <div className="relative w-full md:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input 
                  type="text" 
                  placeholder="Search students..." 
                  className="w-full pl-11 pr-4 py-2 bg-white dark:bg-gray-800 border border-indigo-100 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
              </div>
              <button 
                onClick={() => setShowAddStudent(!showAddStudent)}
                className="whitespace-nowrap px-6 py-2 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-all shadow-md"
              >
                {showAddStudent ? 'Close Form' : '+ Add Student'}
              </button>
            </div>
          </div>
          
          <AnimatePresence>
            {showAddStudent && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-[500px] shadow-2xl overflow-hidden flex flex-col relative"
                >
                  <div className="p-6 pb-2 flex justify-between items-center">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-gray-50">Add New Student</h3>
                    <button onClick={() => setShowAddStudent(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                      <XCircle size={24} />
                    </button>
                  </div>
                  
                  <div className="p-8 pt-4 overflow-y-auto max-h-[85vh]">
                    <div className="flex flex-col items-center mb-8">
                       <div className="w-20 h-20 rounded-full border border-dashed border-gray-300 flex items-center justify-center mb-2 bg-gray-50 dark:bg-gray-800 text-indigo-900 dark:text-indigo-400">
                          <User size={36} fill="currentColor" />
                       </div>
                       <button className="text-purple-600 dark:text-purple-400 font-medium text-sm hover:underline">Change Photo</button>
                    </div>

                    <form onSubmit={handleAddStudent} className="space-y-5">
                      <div>
                        <label className="block text-sm font-semibold text-gray-600 dark:text-gray-300 mb-1.5">Full Name</label>
                        <input type="text" placeholder="Enter student name" className="w-full p-3.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm" value={newStudent.name} onChange={e => setNewStudent({...newStudent, name: e.target.value})} required />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-semibold text-gray-600 dark:text-gray-300 mb-1.5">Email</label>
                        <input type="email" placeholder="Enter student email" className="w-full p-3.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm" value={newStudent.email} onChange={e => setNewStudent({...newStudent, email: e.target.value})} required />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-600 dark:text-gray-300 mb-1.5">Phone</label>
                        <input type="text" placeholder="Enter phone number" className="w-full p-3.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm" value={newStudent.mobile_no || ''} onChange={e => setNewStudent({...newStudent, mobile_no: e.target.value})} />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-semibold text-gray-600 dark:text-gray-300 mb-1.5">Course</label>
                        <input type="text" placeholder="Enter course name" className="w-full p-3.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm" value={newStudent.department} onChange={e => setNewStudent({...newStudent, department: e.target.value})} required />
                      </div>
                      
                      <div className="pt-2 hidden">
                        <button id="hidden-submit" type="submit" className="w-full py-3.5 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-all shadow-md">
                          Save Student
                        </button>
                      </div>
                    </form>
                  </div>
                  
                  <div className="p-4 border-t border-gray-100 dark:border-gray-800 flex justify-end gap-3 bg-gray-50/50 dark:bg-gray-900">
                    <button onClick={() => setShowAddStudent(false)} type="button" className="px-6 py-2.5 rounded-xl font-bold bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50">Cancel</button>
                    <button onClick={() => document.getElementById('hidden-submit')?.click()} type="button" className="px-6 py-2.5 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-all shadow-md">Save</button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700">
                <tr>
                  <th className="p-6 font-bold text-gray-700 dark:text-gray-200">Name</th>
                  <th className="p-6 font-bold text-gray-700 dark:text-gray-200">Roll No</th>
                  <th className="p-6 font-bold text-gray-700 dark:text-gray-200">Department</th>
                  <th className="p-6 font-bold text-gray-700 dark:text-gray-200">Email</th>
                  <th className="p-6 font-bold text-gray-700 dark:text-gray-200">Mobile No</th>
                  <th className="p-6 font-bold text-gray-700 dark:text-gray-200 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {filteredStudents.length > 0 ? filteredStudents.map((student: any) => (
                  <tr key={student.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                    <td className="p-6">
                      {editingStudent === student.id ? (
                        <input type="text" value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} className="w-full p-2 border rounded-lg dark:bg-gray-800 dark:border-gray-700 font-medium" />
                      ) : (
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800">
                            <img src={student.profile_image || `https://api.dicebear.com/7.x/avataaars/svg?seed=${student.name}`} alt="" className="w-full h-full object-cover" />
                          </div>
                          <span className="font-bold text-gray-900 dark:text-gray-50">{student.name}</span>
                        </div>
                      )}
                    </td>
                    <td className="p-6 text-gray-600 dark:text-gray-300 font-medium">
                      {editingStudent === student.id ? (
                        <input type="text" value={editForm.roll_no} onChange={e => setEditForm({...editForm, roll_no: e.target.value})} className="w-full p-2 border rounded-lg dark:bg-gray-800 dark:border-gray-700" />
                      ) : student.roll_no}
                    </td>
                    <td className="p-6 text-gray-600 dark:text-gray-300 font-medium">
                      {editingStudent === student.id ? (
                        <input type="text" value={editForm.department} onChange={e => setEditForm({...editForm, department: e.target.value})} className="w-full p-2 border rounded-lg dark:bg-gray-800 dark:border-gray-700" />
                      ) : student.department}
                    </td>
                    <td className="p-6 text-gray-600 dark:text-gray-300 font-medium whitespace-nowrap">
                      {editingStudent === student.id ? (
                        <input type="email" value={editForm.email} onChange={e => setEditForm({...editForm, email: e.target.value})} className="w-full p-2 border rounded-lg dark:bg-gray-800 dark:border-gray-700" />
                      ) : (student.email || '—')}
                    </td>
                    <td className="p-6 text-gray-600 dark:text-gray-300 font-medium whitespace-nowrap">
                      {editingStudent === student.id ? (
                        <input type="text" value={editForm.mobile_no} onChange={e => setEditForm({...editForm, mobile_no: e.target.value})} className="w-full p-2 border rounded-lg dark:bg-gray-800 dark:border-gray-700" />
                      ) : (student.mobile_no || '—')}
                    </td>
                    <td className="p-6 text-center">
                      {editingStudent === student.id ? (
                        <div className="flex justify-center gap-2">
                          <button onClick={handleUpdateStudent} className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-bold hover:bg-emerald-700 transition-all">Save</button>
                          <button onClick={() => setEditingStudent(null)} className="px-4 py-2 bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300 rounded-lg text-sm font-bold hover:bg-gray-300 transition-all">Cancel</button>
                        </div>
                      ) : (
                        <div className="flex justify-center gap-2">
                          <button 
                            onClick={() => {
                              setEditingStudent(student.id);
                              setEditForm({ name: student.name, roll_no: student.roll_no, department: student.department, email: student.email, mobile_no: student.mobile_no });
                            }} 
                            className="px-4 py-2 bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400 rounded-lg text-sm font-bold hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
                          >
                            Edit
                          </button>
                          <button 
                            onClick={() => showToast(`Parent credentials for ${student.name} sent to ${student.father_email || 'guardian'}`)} 
                            className="p-2 bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400 rounded-lg text-sm font-bold hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
                            title="Parent Access"
                          >
                            <ShieldCheck size={18} />
                          </button>
                          <button 
                            onClick={() => handleDeleteStudent(student.id)} 
                            className="px-4 py-2 bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400 rounded-lg text-sm font-bold hover:bg-red-600 hover:text-white transition-all shadow-sm"
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={4} className="p-12 text-center text-gray-400 font-medium italic">No students found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (tab === 'overview') {
    const totalPresent = students.reduce((acc: number, s: any) => acc + (s.present_count || 0), 0);
    const totalPossible = students.reduce((acc: number, s: any) => acc + (s.total_count || 0), 0);
    const totalAbsent = Math.max(0, totalPossible - totalPresent);
    const avgAttendance = totalPossible > 0 ? Math.round((totalPresent / totalPossible) * 100) : 0;

    const pieData = [
      { name: 'Present', value: totalPresent },
      { name: 'Absent', value: totalAbsent }
    ];
    const COLORS = ['#22c55e', '#ef4444']; // full green, full red

    const deptDataMap: any = {};
    students.forEach((s: any) => {
      const dept = s.department || 'Other';
      if (!deptDataMap[dept]) {
        deptDataMap[dept] = { name: dept, present: 0, total: 0 };
      }
      deptDataMap[dept].present += (s.present_count || 0);
      deptDataMap[dept].total += (s.total_count || 0);
    });
    const barData = Object.values(deptDataMap).map((d: any) => {
      const presentPerc = d.total > 0 ? Math.round((d.present / d.total) * 100) : 0;
      return {
        name: d.name,
        Present: presentPerc,
        Absent: 100 - presentPerc
      };
    });

    const exportChartToPDF = async () => {
      const chartElement = document.getElementById('attendance-charts-combined');
      if (!chartElement) return;
      try {
        const imgData = await toPng(chartElement, { backgroundColor: '#ffffff', pixelRatio: 2 });
        const pdf = new jsPDF('l', 'mm', 'a4');
        pdf.text('Overall Student Attendance Report', 14, 15);
        pdf.addImage(imgData, 'PNG', 15, 20, 260, 120);
        pdf.save('Attendance_Report.pdf');
        showToast('Chart exported to PDF successfully!');
      } catch (err) {
        console.error("PDF Export Error: ", err);
        showToast('Failed to export chart', 'error');
      }
    };

    return (
      <div className="space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard title="Total Students" value={students.length} subtitle="Enrolled this semester" color="indigo" icon={<Users />} />
          <StatCard title="Avg. Attendance" value={`${avgAttendance}%`} subtitle="Across all departments" color="emerald" icon={<ClipboardList />} />
          <StatCard title="Active Mentors" value={mentors.length} subtitle="Faculty members" color="amber" icon={<GraduationCap />} />
        </div>

        {/* Attendance Visualizations Section */}
        <div className="bg-white dark:bg-gray-900 p-8 rounded-[2.5rem] border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none relative">
          <div className="flex justify-between items-center mb-8">
             <h3 className="text-xl font-bold flex items-center gap-2 text-gray-900 dark:text-gray-50 uppercase tracking-tight">
               <Calendar className="text-indigo-600" /> Attendance Intelligence
             </h3>
             <button 
               onClick={exportChartToPDF}
               className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-all text-sm shadow-md"
             >
               <FileText size={18} /> Export Full Report
             </button>
          </div>
          
          <div id="attendance-charts-combined" className="grid grid-cols-1 lg:grid-cols-2 gap-12 bg-white dark:bg-gray-900">
            {/* Pie Chart Column */}
            <div className="flex flex-col items-center">
              <h4 className="text-xs font-extrabold text-gray-400 mb-6 uppercase tracking-[0.2em]">Overall Attendance Rate</h4>
              <div className="w-full h-[300px]">
                {totalPossible > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieData}
                          cx="50%"
                          cy="50%"
                          innerRadius={0}
                          outerRadius={90}
                          dataKey="value"
                          label={({name, percent}) => `${name} ${(percent * 100).toFixed(0)}%`}
                          labelLine={true}
                        >
                          {pieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontWeight: 'bold' }}
                          itemStyle={{ fontWeight: 'bold' }}
                        />
                        <Legend 
                          verticalAlign="bottom" 
                          height={36} 
                          iconType="circle"
                          wrapperStyle={{ fontWeight: 'bold', paddingTop: '20px' }} 
                          formatter={(value, entry: any) => {
                            const total = pieData.reduce((acc, item) => acc + item.value, 0);
                            const percent = total > 0 ? ((entry.payload.value / total) * 100).toFixed(0) : 0;
                            return <span style={{ color: entry.color }}>{value}: {percent}%</span>;
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                ) : null}
              </div>
            </div>

            {/* Bar Chart Column */}
            <div className="flex flex-col items-center">
              <h4 className="text-xs font-extrabold text-gray-400 mb-6 uppercase tracking-[0.2em]">Departmental Performance (%)</h4>
              <div className="w-full h-[300px]">
                {barData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barData} margin={{ top: 10, right: 30, left: 0, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                      <XAxis 
                        dataKey="name" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fill: '#9ca3af', fontSize: 10, fontWeight: 800 }} 
                        dy={10}
                      />
                      <YAxis 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fill: '#9ca3af', fontSize: 10, fontWeight: 800 }} 
                        domain={[0, 100]}
                      />
                      <Tooltip 
                        cursor={{ fill: '#f9fafb' }}
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontWeight: 'bold' }}
                      />
                      <Legend 
                        verticalAlign="bottom" 
                        height={36} 
                        iconType="circle"
                        wrapperStyle={{ fontWeight: 'bold', paddingTop: '20px' }} 
                        formatter={(value, entry: any) => <span style={{ color: entry.color }}>{value} (%)</span>}
                      />
                      <Bar 
                        dataKey="Present" 
                        stackId="a"
                        fill="#22c55e" 
                        radius={[0, 0, 4, 4]} 
                        barSize={40}
                      />
                      <Bar 
                        dataKey="Absent" 
                        stackId="a"
                        fill="#ef4444" 
                        radius={[4, 4, 0, 0]} 
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : null}
              </div>
            </div>

            {totalPossible === 0 && (
               <div className="col-span-full h-[300px] flex flex-col items-center justify-center text-gray-400">
                  <ClipboardList size={48} className="mb-2 opacity-50" />
                  <p className="font-medium italic">No attendance data available yet.</p>
               </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Post Announcement */}
          <div className="lg:col-span-1 bg-white dark:bg-gray-900 p-6 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none self-start">
            <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
              <ClipboardList className="text-indigo-600" /> Post Announcement
            </h3>
            <form onSubmit={handleAddAnnouncement} className="space-y-4">
              <input 
                type="text" 
                placeholder="Title" 
                className="w-full p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
                value={newAnnouncement.title}
                onChange={e => setNewAnnouncement({...newAnnouncement, title: e.target.value})}
                required
              />
              <textarea 
                placeholder="Content..." 
                className="w-full p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 h-24"
                value={newAnnouncement.content}
                onChange={e => setNewAnnouncement({...newAnnouncement, content: e.target.value})}
                required
              />
              <select 
                className="w-full p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
                value={newAnnouncement.type}
                onChange={e => setNewAnnouncement({...newAnnouncement, type: e.target.value as any})}
              >
                <option value="academic">Academic</option>
                <option value="event">Event</option>
                <option value="urgent">Urgent</option>
              </select>
              <button type="submit" className="w-full bg-indigo-600 text-white p-3 rounded-xl font-bold hover:bg-indigo-700 transition-all">
                Post to Portal
              </button>
            </form>
          </div>

          {/* Student Directory & Marking */}
          <div className="lg:col-span-2 bg-white dark:bg-gray-900 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none overflow-hidden min-h-[500px]">
            <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <h3 className="text-xl font-bold flex items-center gap-2">
                <Users className="text-emerald-600" /> Student Attendance Marking
              </h3>
              <div className="relative w-full sm:w-auto">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input 
                  type="text" 
                  placeholder="Search students..." 
                  className="w-full sm:w-64 pl-10 pr-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 text-sm transition-all"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700">
                  <tr>
                    <th className="p-4 font-bold text-gray-700 dark:text-gray-200">Student Info</th>
                    <th className="p-4 font-bold text-gray-700 dark:text-gray-200">Roll No</th>
                    <th className="p-4 font-bold text-gray-700 dark:text-gray-200 text-center">Mark Attendance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredStudents.map((student: any) => (
                    <tr key={student.id} className="hover:bg-gray-50 dark:bg-gray-800 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                             <img 
                               src={student.profile_image || `https://api.dicebear.com/7.x/avataaars/svg?seed=${student.name}`} 
                               alt="avatar" 
                               className="w-full h-full object-cover"
                             />
                          </div>
                          <div>
                            <span className="font-semibold text-gray-900 dark:text-gray-50 text-sm block">{student.name}</span>
                            <span className="text-[10px] text-gray-400 font-bold">{student.department}</span>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 text-gray-600 dark:text-gray-300 font-medium text-sm">{student.roll_no}</td>
                      <td className="p-4">
                         <div className="flex justify-center gap-1">
                          {timetable.filter(t => t.day === new Date().toLocaleDateString('en-US', { weekday: 'long' })).map(slot => (
                            <div key={slot.id} className="flex gap-1">
                              <button 
                                onClick={() => markAttendance(slot.id, 1, student.user_id)}
                                className="w-8 h-8 bg-emerald-50 text-emerald-600 rounded-lg flex items-center justify-center hover:bg-emerald-600 hover:text-white transition-all text-xs font-bold"
                                title={`Mark Present: ${slot.subject}`}
                              >
                                P
                              </button>
                              <button 
                                onClick={() => markAttendance(slot.id, 0, student.user_id)}
                                className="w-8 h-8 bg-red-50 text-red-600 rounded-lg flex items-center justify-center hover:bg-red-600 hover:text-white transition-all text-xs font-bold"
                                title={`Mark Absent: ${slot.subject}`}
                              >
                                A
                              </button>
                            </div>
                          ))}
                          {timetable.filter(t => t.day === new Date().toLocaleDateString('en-US', { weekday: 'long' })).length === 0 && (
                            <span className="text-xs text-gray-400 italic">No classes today</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (tab === 'attendance') {
    if (user?.role === 'mentor') {
      return (
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-900 rounded-[2.5rem] border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none overflow-hidden">
            <div className="p-8 border-b border-gray-100 dark:border-gray-700">
              <h3 className="text-xl font-bold flex items-center gap-3">
                <ClipboardList className="text-emerald-600" /> My Students Overview
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700">
                  <tr>
                    <th className="p-6 font-bold text-gray-700 dark:text-gray-200">Student Name</th>
                    <th className="p-6 font-bold text-gray-700 dark:text-gray-200">Roll No</th>
                    <th className="p-6 font-bold text-gray-700 dark:text-gray-200">Subject Breakdown</th>
                    <th className="p-6 font-bold text-gray-700 dark:text-gray-200 text-center">Attendance %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {students.length > 0 ? students.map((s: any) => {
                    const perc = s.total_count > 0 ? Math.round((s.present_count / s.total_count) * 100) : 0;
                    let subjectSummary: Array<{name: string, present: number, absent: number}> = [];
                    try {
                        const studentAttendance = (Array.isArray(attendance) ? attendance : []).filter((a: any) => String(a.student_id) === String(s.id));
                        subjectSummary = Object.values(studentAttendance.reduce((acc: any, record: any) => {
                            const subjName = record?.subject || 'Unknown';
                            if (!acc[subjName]) {
                                acc[subjName] = { name: String(subjName), present: 0, absent: 0 };
                            }
                            if (Number(record?.status) === 1) acc[subjName].present++;
                            else acc[subjName].absent++;
                            return acc;
                        }, {}));
                    } catch (e) {
                        console.error("Attendance Summary Error:", e);
                    }

                    return (
                      <tr key={s.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                        <td className="p-6 font-bold text-gray-900 dark:text-gray-50">{s.name}</td>
                        <td className="p-6 text-sm text-gray-500">{s.roll_no}</td>
                        <td className="p-6">
                            <div className="flex flex-wrap gap-2">
                                {subjectSummary.map((sub) => {
                                    const safeName = sub.name || 'Unknown';
                                    return (
                                    <span key={safeName} className="px-3 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 text-[10px] font-bold text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 flex items-center gap-1.5">
                                        {safeName.substring(0, 15)}{safeName.length > 15 ? '...' : ''}:
                                        <span className="text-emerald-600 dark:text-emerald-400">{sub.present}P</span>
                                        <span className="text-gray-300 dark:text-gray-600">/</span>
                                        <span className="text-red-500 dark:text-red-400">{sub.absent}A</span>
                                    </span>
                                )})}
                                {subjectSummary.length === 0 && <span className="text-xs text-gray-400 italic">No attendance data</span>}
                            </div>
                        </td>
                        <td className="p-6 text-center">
                          <span className={`px-4 py-1.5 rounded-full text-[11px] font-extrabold ${perc >= 75 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>
                            {perc}% ({s.present_count}/{s.total_count})
                          </span>
                        </td>
                      </tr>
                    );
                  }) : (
                    <tr>
                      <td colSpan={4} className="p-12 text-center text-gray-400 font-medium italic">No students assigned.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      );
    }

    const selectedSlotInfo = timetable.find((t: any) => t.id === selectedMarkingSlot);
    const dayOfWeek = new Date(markingDate).toLocaleDateString('en-US', { weekday: 'long' });
    const availableSlots = timetable.filter((t: any) => t.day === dayOfWeek && (!markingDepartment || t.department === markingDepartment));

    // Get unique departments for the dropdown
    const availableDepartments = Array.from(new Set([...students.map((s: any) => s.department), 'Computer Science', 'Electrical Engineering'])).filter(Boolean);

    // Filter students for attendance marking table
    const attendanceStudents = markingDepartment ? filteredStudents.filter((s:any) => s.department === markingDepartment) : filteredStudents;

    return (
      <div className="space-y-6">
        {/* Step 1: Selection */}
        <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none">
          <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
            <ClipboardList className="text-emerald-600" /> Take Attendance
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Step 1: Select Date</label>
              <input 
                type="date" 
                className="w-full p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" 
                value={markingDate} 
                onChange={e => {
                  setMarkingDate(e.target.value);
                  setSelectedMarkingSlot(null);
                }} 
              />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Step 2: Select Dept</label>
              <select 
                className="w-full p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
                value={markingDepartment}
                onChange={e => {
                  setMarkingDepartment(e.target.value);
                  setSelectedMarkingSlot(null);
                }}
              >
                <option value="">-- Choose Department --</option>
                {availableDepartments.map(dept => (
                  <option key={dept as string} value={dept as string}>{dept as string}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Step 3: Select Subject</label>
              <select 
                className="w-full p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
                value={selectedMarkingSlot || ''}
                onChange={e => setSelectedMarkingSlot(Number(e.target.value))}
                disabled={!markingDepartment}
              >
                <option value="">-- Choose Subject --</option>
                {availableSlots.map((slot: any) => (
                  <option key={slot.id} value={slot.id}>{slot.subject} ({slot.start_time}-{slot.end_time})</option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
               {markingDepartment && availableSlots.length === 0 && (
                 <p className="text-xs text-red-500 font-bold mb-2 italic">! No classes scheduled</p>
               )}
            </div>
          </div>
        </div>

        {/* Step 2: Student List for Selection */}
        {selectedMarkingSlot && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none overflow-hidden"
          >
            <div className="p-6 border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-gray-50">Marking for {selectedSlotInfo?.subject}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">{markingDate} • {selectedSlotInfo?.start_time} - {selectedSlotInfo?.end_time}</p>
              </div>
              <div className="flex gap-2">
                 <button 
                   onClick={() => attendanceStudents.forEach((s: any) => markAttendance(selectedMarkingSlot, 1, s.user_id, markingDate))}
                   className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-all"
                 >
                   Mark Filtered Present
                 </button>
                 <button 
                    onClick={() => attendanceStudents.forEach((s: any) => markAttendance(selectedMarkingSlot, 0, s.user_id, markingDate))}
                    className="px-4 py-2 bg-red-600 text-white rounded-xl text-xs font-bold hover:bg-red-700 transition-all"
                 >
                   Mark Filtered Absent
                 </button>
              </div>
            </div>
            <div className="p-4 border-b border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-900">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input 
                  type="text" 
                  placeholder="Filter by name, roll no or department..." 
                  className="w-full pl-11 pr-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 text-sm transition-all shadow-sm"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50/50 border-b border-gray-100 dark:border-gray-700">
                  <tr>
                    <th className="p-4 font-bold text-gray-700 dark:text-gray-200">Student</th>
                    <th className="p-4 font-bold text-gray-700 dark:text-gray-200">Roll No</th>
                    <th className="p-4 font-bold text-gray-700 dark:text-gray-200 text-right pr-12">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {attendanceStudents.map((student: any) => (
                    <tr key={student.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800">
                            <img src={student.profile_image || `https://api.dicebear.com/7.x/avataaars/svg?seed=${student.name}`} alt="" className="w-full h-full object-cover" />
                          </div>
                          <span className="font-bold text-sm text-gray-900 dark:text-gray-50">{student.name}</span>
                        </div>
                      </td>
                      <td className="p-4 text-sm text-gray-500 dark:text-gray-400 font-medium">{student.roll_no}</td>
                      <td className="p-4 text-right pr-8">
                        <div className="flex justify-end gap-2">
                          <button 
                            onClick={() => markAttendance(selectedMarkingSlot, 1, student.user_id, markingDate)}
                            className="px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl text-xs font-bold hover:bg-emerald-600 hover:text-white transition-all w-24"
                          >
                            Present
                          </button>
                          <button 
                            onClick={() => markAttendance(selectedMarkingSlot, 0, student.user_id, markingDate)}
                            className="px-4 py-2 bg-red-50 text-red-600 rounded-xl text-xs font-bold hover:bg-red-600 hover:text-white transition-all w-24"
                          >
                            Absent
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {/* Manage Timetable Form */}
        <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none">
          <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
            <Calendar className="text-indigo-600" /> Manage Timetable
          </h3>
          <form onSubmit={handleAddTT} className="grid grid-cols-1 md:grid-cols-6 gap-4 mb-4 items-end">
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Day</label>
              <select className="w-full p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" value={newTT.day} onChange={e => setNewTT({...newTT, day: e.target.value})}>
                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Department</label>
              <input type="text" placeholder="e.g. Computer Science" className="w-full p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" value={newTT.department} onChange={e => setNewTT({...newTT, department: e.target.value})} required />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Subject</label>
              <input type="text" placeholder="Name" className="w-full p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" value={newTT.subject} onChange={e => setNewTT({...newTT, subject: e.target.value})} required />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Start</label>
              <input type="time" className="w-full p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" value={newTT.start_time} onChange={e => setNewTT({...newTT, start_time: e.target.value})} required />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">End</label>
              <input type="time" className="w-full p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" value={newTT.end_time} onChange={e => setNewTT({...newTT, end_time: e.target.value})} required />
            </div>
            <button type="submit" className="bg-emerald-600 text-white p-3 rounded-xl font-bold hover:bg-emerald-700 transition-all">Add Slot</button>
          </form>
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold">Current Timetable</h3>
            <select 
              className="p-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
              value={ttDepartmentFilter}
              onChange={e => setTtDepartmentFilter(e.target.value)}
            >
              <option value="">All Departments</option>
              {Array.from(new Set([...students.map((s: any) => s.department), 'Computer Science', 'Electrical Engineering'])).filter(Boolean).map(dept => (
                <option key={dept as string} value={dept as string}>{dept as string}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(day => {
              const daySlots = timetable.filter((t: any) => t.day === day && (ttDepartmentFilter ? t.department === ttDepartmentFilter : true));
              return (
              <div key={day} className="bg-gray-50 dark:bg-gray-800 rounded-2xl p-4 border border-gray-100 dark:border-gray-700">
                <h4 className="font-bold text-gray-900 dark:text-gray-50 mb-3 border-b border-gray-200 dark:border-gray-700 pb-2">{day}</h4>
                <div className="space-y-3">
                  {daySlots.length > 0 ? (
                    daySlots.map((slot: any) => (
                      <div key={slot.id} className="bg-white dark:bg-gray-900 p-3 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none flex justify-between items-center group">
                        <div>
                          <p className="font-bold text-gray-900 dark:text-gray-50 text-sm">{slot.subject}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">{slot.start_time} - {slot.end_time} • {slot.department}</p>
                        </div>
                        <button onClick={() => deleteTT(slot.id)} className="text-red-400 opacity-0 group-hover:opacity-100 hover:text-red-600 transition-opacity">
                          <XCircle size={16} />
                        </button>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-gray-400 italic">No classes</p>
                  )}
                </div>
              </div>
            )})}
          </div>
        </div>
      </div>
    );
  }

  if (tab === 'placements') {
    const handleAddPlacement = async (e: React.FormEvent) => {
      e.preventDefault();
      try {
        const res = await fetch('/api/placements.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'create_placement', ...newPlacement })
        });
        if (res.ok) {
          showToast('Placement drive added!');
          setNewPlacement({ company_name: '', job_role: '', package: '', eligibility_criteria: '', deadline: '', interview_date: '' });
          fetchInitialData();
        }
      } catch (err) {
        showToast('Failed to add drive', 'error');
      }
    };

    const deletePlacement = async (id: number) => {
      if (!window.confirm('Delete this drive? All applications will be removed.')) return;
      try {
        const res = await fetch(`/api/placements.php?id=${id}`, { method: 'DELETE' });
        if (res.ok) {
          showToast('Drive deleted!');
          fetchInitialData();
          if (selectedPlacement?.id === id) setSelectedPlacement(null);
        }
      } catch (err) {
        showToast('Failed to delete', 'error');
      }
    };

    const viewApplicants = async (p: any) => {
      try {
        const res = await fetch(`/api/placements.php?placement_id=${p.id}`);
        if (res.ok) {
          const data = await res.json();
          setPlacementApplicants(data);
          setSelectedPlacement(p);
        }
      } catch (err) {
        showToast('Failed to load applications', 'error');
      }
    };

    const updateApplicationStatus = async (appId: number, status: string) => {
      try {
        const res = await fetch('/api/placements.php', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ application_id: appId, status })
        });
        if (res.ok) {
          showToast('Status updated!');
          const freshRes = await fetch(`/api/placements.php?placement_id=${selectedPlacement.id}`);
          setPlacementApplicants(await freshRes.json());
        }
      } catch (err) {
        showToast('Failed to update status', 'error');
      }
    };

    if (selectedPlacement) {
      return (
        <div className="space-y-6">
          <button onClick={() => setSelectedPlacement(null)} className="text-indigo-600 font-bold hover:underline flex items-center gap-2">
            ← Back to All Drives
          </button>
          
          <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm p-6">
            <h3 className="text-2xl font-bold mb-2">{selectedPlacement.company_name} Applications</h3>
            <p className="text-gray-500 mb-6">{selectedPlacement.job_role} • {selectedPlacement.package}</p>
            
            <table className="w-full text-left">
              <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700">
                <tr>
                  <th className="p-4 font-bold text-gray-700 dark:text-gray-200">Applicant Name</th>
                  <th className="p-4 font-bold text-gray-700 dark:text-gray-200">Roll No</th>
                  <th className="p-4 font-bold text-gray-700 dark:text-gray-200">Department</th>
                  <th className="p-4 font-bold text-gray-700 dark:text-gray-200">Applied On</th>
                  <th className="p-4 font-bold text-gray-700 dark:text-gray-200">Action/Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {placementApplicants.map((a: any) => (
                  <tr key={a.id}>
                    <td className="p-4 font-semibold text-gray-900 dark:text-gray-50">{a.name}</td>
                    <td className="p-4 text-sm text-gray-500">{a.roll_no}</td>
                    <td className="p-4 text-sm text-gray-500">{a.department}</td>
                    <td className="p-4 text-sm text-gray-500">{new Date(a.applied_at).toLocaleDateString()}</td>
                    <td className="p-4">
                      <select 
                        className={`text-xs font-bold px-3 py-1.5 rounded-xl border-none outline-none cursor-pointer ${
                          a.status === 'Selected' ? 'bg-emerald-100 text-emerald-700' :
                          a.status === 'Shortlisted' ? 'bg-indigo-100 text-indigo-700' :
                          a.status === 'Rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                        }`}
                        value={a.status}
                        onChange={(e) => updateApplicationStatus(a.id, e.target.value)}
                      >
                        <option value="Applied">Applied</option>
                        <option value="Shortlisted">Shortlisted</option>
                        <option value="Interviewing">Interviewing</option>
                        <option value="Selected">Selected</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </td>
                  </tr>
                ))}
                {placementApplicants.length === 0 && (
                  <tr><td colSpan={5} className="p-12 text-center text-gray-400 italic">No applications yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-8">
        {/* Add Placement Form */}
        <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none">
          <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
            <Briefcase className="text-indigo-600" /> Post Placement Drive
          </h3>
          <form onSubmit={handleAddPlacement} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Company Name</label>
              <input type="text" className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" value={newPlacement.company_name} onChange={e => setNewPlacement({...newPlacement, company_name: e.target.value})} required />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Job Role</label>
              <input type="text" className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" value={newPlacement.job_role} onChange={e => setNewPlacement({...newPlacement, job_role: e.target.value})} required />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Package (CTC)</label>
              <input type="text" className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" value={newPlacement.package} onChange={e => setNewPlacement({...newPlacement, package: e.target.value})} required />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Deadline</label>
              <input type="date" className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" value={newPlacement.deadline} onChange={e => setNewPlacement({...newPlacement, deadline: e.target.value})} required />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Interview Date</label>
              <input type="date" className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" value={newPlacement.interview_date} onChange={e => setNewPlacement({...newPlacement, interview_date: e.target.value})} required />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Eligibility</label>
              <input type="text" placeholder="e.g. 70% in all semesters" className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" value={newPlacement.eligibility_criteria} onChange={e => setNewPlacement({...newPlacement, eligibility_criteria: e.target.value})} required />
            </div>
            <div className="md:col-span-2 lg:col-span-3 flex justify-end">
              <button type="submit" className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-indigo-700 transition">Post Drive</button>
            </div>
          </form>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {(placements || []).map((p: any) => (
            <div key={p.id} className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm p-6 relative group">
              <button onClick={() => deletePlacement(p.id)} className="absolute top-4 right-4 text-red-400 opacity-0 group-hover:opacity-100 transition-opacity hover:text-red-600">
                <Trash2 size={20} />
              </button>
              <h4 className="text-2xl font-bold mb-1">{p.company_name}</h4>
              <p className="text-emerald-600 font-medium mb-4">{p.job_role} • {p.package}</p>
              <div className="text-sm text-gray-500 dark:text-gray-400 space-y-1 mb-4 flex-1">
                <p><strong>Criteria:</strong> {p.eligibility_criteria}</p>
                <p><strong>Deadline:</strong> {p.deadline}</p>
                <p><strong>Interview:</strong> {p.interview_date}</p>
              </div>
              <button 
                onClick={() => viewApplicants(p)}
                className="w-full py-2 bg-indigo-50 text-indigo-600 rounded-xl font-bold hover:bg-indigo-100 transition-colors"
              >
                View Applications
              </button>
            </div>
          ))}
          {(!placements || placements.length === 0) && (
            <p className="col-span-full text-center text-gray-400 italic py-8">No active placement drives.</p>
          )}
        </div>
      </div>
    );
  }

  if (tab === 'mentorship') {
    return (
      <div className="space-y-8">
        {/* Add Mentor Form */}
        <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none">
          <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
            <Users className="text-amber-600" /> Add New Mentor
          </h3>
          <form onSubmit={handleAddMentor} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Full Name</label>
              <input type="text" placeholder="Dr. Sarah Smith" className="w-full p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" value={newMentor.name} onChange={e => setNewMentor({...newMentor, name: e.target.value})} required />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Department</label>
              <input type="text" placeholder="e.g. Science" className="w-full p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" value={newMentor.department} onChange={e => setNewMentor({...newMentor, department: e.target.value})} required />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase mb-1 block">Email (for login)</label>
              <input type="email" placeholder="mentor@gmail.com" className="w-full p-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" value={newMentor.email} onChange={e => setNewMentor({...newMentor, email: e.target.value})} required />
            </div>
            <div className="md:col-span-3 flex justify-end">
              <button type="submit" className="bg-amber-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-amber-700 transition-all">Register Mentor</button>
            </div>
          </form>
        </div>

        <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none overflow-hidden flex flex-col">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <h3 className="text-xl font-bold">Mentor Assignments</h3>
            <div className="relative w-full sm:w-auto">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input 
                type="text" 
                placeholder="Search students..." 
                className="w-full sm:w-64 pl-10 pr-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 text-sm transition-all"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700">
                <tr>
                  <th className="p-4 font-bold text-gray-700 dark:text-gray-200">Student</th>
                  <th className="p-4 font-bold text-gray-700 dark:text-gray-200">Dept</th>
                  <th className="p-4 font-bold text-gray-700 dark:text-gray-200">Mentor</th>
                  <th className="p-4 font-bold text-gray-700 dark:text-gray-200">Change</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredStudents.map((student: any) => (
                  <tr key={student.id}>
                    <td className="p-4 font-semibold text-gray-900 dark:text-gray-50 text-sm">{student.name}</td>
                    <td className="p-4 text-gray-500 dark:text-gray-400 text-sm">{student.department}</td>
                    <td className="p-4">
                      <span className="bg-indigo-50 text-indigo-700 px-2 py-1 rounded-full text-[10px] font-bold">
                        {student.mentor_name || 'Unassigned'}
                      </span>
                    </td>
                    <td className="p-4">
                      <select className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded p-1 text-[11px] font-bold" value={student.mentor_id || ''} onChange={(e) => assignMentor(student.id, e.target.value)}>
                        <option value="">Assign</option>
                        {mentors.map((m: any) => <option key={m.id} value={m.id}>{m.name}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {mentors.map((mentor: any) => (
            <div key={mentor.id} className="bg-white dark:bg-gray-900 p-6 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center text-amber-600">
                  <User size={24} />
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-gray-900 dark:text-gray-50">{mentor.name}</h4>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{mentor.department}</p>
                </div>
                <button 
                  onClick={() => deleteMentor(mentor.id)}
                  className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all"
                  title="Delete Mentor"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (tab === 'marks') {
    const marksData = Array.isArray(marks) ? marks : [];

    const exportMarksToExcel = () => {
      const ws = XLSX.utils.json_to_sheet(marksData.map((m: any) => ({
        'Student Name': m.student_name,
        'Roll No': m.roll_no,
        'Subject': m.subject,
        'Semester': m.semester,
        'Exam Type': m.exam_type,
        'Marks Obtained': m.marks_obtained,
        'Total Marks': m.total_marks,
        'Feedback': m.mentor_feedback || '-'
      })));
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Marks");
      XLSX.writeFile(wb, "Student_Marks.xlsx");
    };

    const exportMarksToPDF = () => {
      const doc = new jsPDF();
      doc.text("Student Marks Sheet", 14, 15);
      
      const tableBody = marksData.map((m: any) => [
        m.student_name,
        m.roll_no,
        m.subject,
        m.semester,
        `${m.marks_obtained}/${m.total_marks}`,
        m.exam_type
      ]);

      autoTable(doc, {
        startY: 20,
        head: [['Student Name', 'Roll No', 'Subject', 'Semester', 'Score', 'Exam']],
        body: tableBody,
      });
      
      doc.save("Student_Marks.pdf");
    };

    const handleAddMark = async (e: React.FormEvent) => {
      e.preventDefault();
      const res = await fetch('/api/marks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(markingForm)
      });
      if (res.ok) {
        showToast('Marks recorded successfully!');
        setMarkingForm({ ...markingForm, marks_obtained: '' });
        fetchMarks();
      } else {
        showToast('Failed to record marks', 'error');
      }
    };

    const deleteMark = async (id: number) => {
      if (!window.confirm('Delete this record?')) return;
      const res = await fetch(`/api/marks?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast('Record deleted');
        fetchMarks();
      }
    };

    const updateMarkFeedback = async (id: number, feedback: string) => {
      try {
        const res = await fetch('/api/marks', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, mentor_feedback: feedback })
        });
        if (res.ok) {
          showToast('Feedback updated');
          fetchMarks();
        }
      } catch (err) {
        showToast('Error updating feedback', 'error');
      }
    };

    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {user?.role === 'college' && (
        <div className="lg:col-span-1">
          <div className="bg-white dark:bg-gray-900 p-8 rounded-[2.5rem] border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none sticky top-8">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-50 mb-6 flex items-center gap-3">
              <Award className="text-indigo-600" /> Record Marks
            </h3>
            <form onSubmit={handleAddMark} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-gray-400 dark:text-gray-400 mb-1.5">Select Student</label>
                <select className="w-full p-3.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none" value={markingForm.student_id} onChange={e => setMarkingForm({...markingForm, student_id: e.target.value})} required>
                  <option value="">Choose a student</option>
                  {students.map((s: any) => (
                    <option key={s.id} value={s.id}>{s.name} ({s.roll_no})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-400 dark:text-gray-400 mb-1.5">Subject</label>
                <input type="text" placeholder="e.g. Data Structures" className="w-full p-3.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none" value={markingForm.subject} onChange={e => setMarkingForm({...markingForm, subject: e.target.value})} required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-400 dark:text-gray-400 mb-1.5">Obtained</label>
                  <input type="number" className="w-full p-3.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none" value={markingForm.marks_obtained} onChange={e => setMarkingForm({...markingForm, marks_obtained: e.target.value})} required />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-400 dark:text-gray-400 mb-1.5">Total</label>
                  <input type="number" className="w-full p-3.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none" value={markingForm.total_marks} onChange={e => setMarkingForm({...markingForm, total_marks: e.target.value})} required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-400 dark:text-gray-400 mb-1.5">Exam Type</label>
                  <select className="w-full p-3.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none" value={markingForm.exam_type} onChange={e => setMarkingForm({...markingForm, exam_type: e.target.value})}>
                    <option value="Mid-Term">Mid-Term</option>
                    <option value="Final">Final</option>
                    <option value="Internal">Internal</option>
                    <option value="Assignment">Assignment</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-400 dark:text-gray-400 mb-1.5">Semester</label>
                  <input type="number" min="1" max="8" className="w-full p-3.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none" value={markingForm.semester} onChange={e => setMarkingForm({...markingForm, semester: e.target.value})} required />
                </div>
              </div>
              <button type="submit" className="w-full py-4 bg-indigo-600 text-white font-bold rounded-2xl hover:bg-indigo-700 transition-all shadow-lg mt-4">
                Add Record
              </button>
            </form>
          </div>
        </div>
        )}

        <div className={user?.role === 'college' ? "lg:col-span-2" : "lg:col-span-3"}>
          <div className="bg-white dark:bg-gray-900 rounded-[2.5rem] border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none overflow-hidden">
            <div className="p-8 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center flex-wrap gap-4">
              <div>
                <h3 className="text-xl font-bold flex items-center gap-3">
                  <TrendingUp className="text-emerald-600" /> Recent Entries
                </h3>
              </div>
              <div className="flex bg-gray-100 dark:bg-gray-800 rounded-xl overflow-hidden text-sm font-bold">
                <button onClick={exportMarksToExcel} className="flex items-center gap-2 px-4 py-2 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 transition-all border-r border-gray-200 dark:border-gray-700">
                  <Download size={16} /> Excel
                </button>
                <button onClick={exportMarksToPDF} className="flex items-center gap-2 px-4 py-2 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 transition-all">
                  <FileText size={16} /> PDF
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700">
                  <tr>
                    <th className="p-6 font-bold text-gray-700 dark:text-gray-200">Student</th>
                    <th className="p-6 font-bold text-gray-700 dark:text-gray-200">Subject</th>
                    <th className="p-6 font-bold text-gray-700 dark:text-gray-200 text-center">Score</th>
                    <th className="p-6 font-bold text-gray-700 dark:text-gray-200">Mentor Feedback</th>
                    {user?.role === 'college' && <th className="p-6 font-bold text-gray-700 dark:text-gray-200 text-center">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {marksData.length > 0 ? marksData.map((m: any) => (
                    <tr key={m.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                      <td className="p-6">
                        <div className="font-bold text-gray-900 dark:text-gray-50">{m.student_name}</div>
                        <div className="text-xs text-gray-400">Roll: {m.roll_no}</div>
                      </td>
                      <td className="p-6">
                        <div className="font-bold text-gray-900 dark:text-gray-50">{m.subject}</div>
                        <div className="text-xs text-indigo-600 font-bold">Sem {m.semester} • {m.exam_type}</div>
                      </td>
                      <td className="p-6 text-center font-extrabold text-gray-900 dark:text-gray-50">
                        {m.marks_obtained} / {m.total_marks}
                      </td>
                      <td className="p-6">
                        {user.role === 'mentor' ? (
                          <div className="flex gap-2">
                             <input 
                               type="text" 
                               placeholder="e.g. Good work!" 
                               className="text-xs p-2 bg-gray-50 dark:bg-gray-800 border border-gray-100 rounded-lg flex-1"
                               defaultValue={m.mentor_feedback}
                               onBlur={(e) => updateMarkFeedback(m.id, e.target.value)}
                             />
                          </div>
                        ) : (
                          <span className="text-sm italic text-gray-500">{m.mentor_feedback || 'No feedback'}</span>
                        )}
                      </td>
                      {user?.role === 'college' && (
                      <td className="p-6 text-center">
                        <button onClick={() => deleteMark(m.id)} className="text-red-500 hover:text-red-700 transition-colors p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/30">
                          <XCircle size={18} />
                        </button>
                      </td>
                      )}
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={user?.role === 'college' ? 5 : 4} className="p-12 text-center text-gray-400 font-medium italic">No marks entries found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (tab === 'leaves') {
    return <LeaveManagement user={user} leaves={leaves} fetchLeaves={fetchLeaves} profile={profile} showToast={showToast} />;
  }

  if (tab === 'messages') {
    return <ChatSystem user={user} profile={profile} mentors={mentors} allStudents={students} showToast={showToast} />;
  }

  if (tab === 'certificates') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {students.map((s: any) => (
          <div key={s.id} className="bg-white dark:bg-gray-900 p-6 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col items-center">
             <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mb-4"><FileBadge size={32} /></div>
             <h4 className="font-bold text-gray-900 dark:text-gray-50">{s.name}</h4>
             <p className="text-xs text-gray-400 mb-4">{s.roll_no} • {s.department}</p>
             <button 
                onClick={async () => {
                   const res = await fetch(`/api/student/${s.user_id}/attendance`);
                   if(res.ok) {
                      const att = await res.json();
                      const doc = new jsPDF('l', 'mm', 'a4');
                      // Re-use logic or just link to a common function. 
                      // For now, I'll allow them to see it. 
                   }
                }}
                className="w-full py-2 bg-indigo-600 text-white rounded-xl font-bold text-sm"
             >
                Generate Official Document
             </button>
          </div>
        ))}
      </div>
    );
  }

  return null;
}

function LeaveManagement({ user, leaves, fetchLeaves, profile, showToast }: any) {
  const [showAdd, setShowAdd] = useState(false);
  const [newLeave, setNewLeave] = useState({ start_date: '', end_date: '', reason: '', attachment: '' });

  const handleAdd = async (e: any) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/leaves', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newLeave, student_id: profile.id })
      });
      const data = await res.json();
      if (res.ok) {
          showToast('Leave request submitted!');
          setShowAdd(false);
          setNewLeave({ start_date: '', end_date: '', reason: '', attachment: '' });
          fetchLeaves(profile.id);
      } else {
          showToast(data.error || 'Failed to submit leave', 'error');
      }
    } catch (e: any) {
      showToast('Connection error: ' + e.message, 'error');
    }
  };

  const updateStatus = async (id: number, status: string) => {
    const res = await fetch('/api/leaves', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status })
    });
    if (res.ok) {
        showToast(`Leave ${status}`);
        fetchLeaves();
    }
  };

  return (
    <div className="space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-gray-900 p-8 rounded-[2rem] border border-gray-200 dark:border-gray-700 shadow-sm">
            <div>
                <h3 className="text-2xl font-bold flex items-center gap-3 text-gray-900 dark:text-gray-50">
                    <CalendarRange className="text-indigo-600" /> Leave Management
                </h3>
                <p className="text-gray-500 dark:text-gray-400 mt-1">Submit leave requests or manage approvals.</p>
            </div>
            {user.role === 'student' && (
                <button 
                  onClick={() => setShowAdd(!showAdd)} 
                  className="bg-indigo-600 text-white px-8 py-3 rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
                >
                  {showAdd ? 'Close Request' : '+ New Request'}
                </button>
            )}
        </div>

        <AnimatePresence>
          {showAdd && (
              <motion.form 
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                onSubmit={handleAdd} 
                className="bg-white dark:bg-gray-900 p-8 rounded-[2rem] border border-indigo-100 dark:border-gray-700 shadow-xl space-y-6"
              >
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Start Date</label>
                      <input type="date" required value={newLeave.start_date} onChange={e => setNewLeave({...newLeave, start_date: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-400 uppercase mb-2">End Date</label>
                      <input type="date" required value={newLeave.end_date} onChange={e => setNewLeave({...newLeave, end_date: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500" />
                    </div>
                 </div>
                 <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Reason</label>
                    <textarea placeholder="Please describe the reason for your leave..." required value={newLeave.reason} onChange={e => setNewLeave({...newLeave, reason: e.target.value})} className="w-full p-4 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 h-32" />
                 </div>
                 <div className="flex justify-end gap-4">
                    <button type="button" onClick={() => setShowAdd(false)} className="px-8 py-3 rounded-2xl font-bold text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all">Cancel</button>
                    <button type="submit" className="px-8 py-3 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 shadow-lg transition-all">Submit Request</button>
                 </div>
              </motion.form>
          )}
        </AnimatePresence>

        <div className="bg-white dark:bg-gray-900 rounded-[2rem] border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                  <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700">
                      <tr>
                          <th className="p-6 font-bold text-gray-700 dark:text-gray-200">Date Range</th>
                          {(user.role === 'college' || user.role === 'mentor') && <th className="p-6 font-bold text-gray-700 dark:text-gray-200">Student</th>}
                          <th className="p-6 font-bold text-gray-700 dark:text-gray-200">Reason</th>
                          <th className="p-6 font-bold text-gray-700 dark:text-gray-200">Status</th>
                          {(user.role === 'college' || user.role === 'mentor') && <th className="p-6 font-bold text-gray-700 dark:text-gray-200 text-center">Actions</th>}
                      </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {leaves.length > 0 ? leaves.map((l: any) => (
                          <tr key={l.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                              <td className="p-6 font-medium text-gray-900 dark:text-gray-50 whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                  <Clock size={14} className="text-gray-400" />
                                  {new Date(l.start_date).toLocaleDateString()} - {new Date(l.end_date).toLocaleDateString()}
                                </div>
                              </td>
                              {(user.role === 'college' || user.role === 'mentor') && (
                                <td className="p-6">
                                  <div className="font-bold text-gray-900 dark:text-gray-50">{l.student_name}</div>
                                  <div className="text-xs text-gray-400 font-bold">{l.roll_no}</div>
                                </td>
                              )}
                              <td className="p-6 text-gray-600 dark:text-gray-400 max-w-xs truncate">{l.reason}</td>
                              <td className="p-6">
                                  <span className={`px-4 py-1 rounded-full text-[10px] font-extrabold uppercase ${
                                    l.status === 'approved' ? 'bg-emerald-100 text-emerald-700' : 
                                    l.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                                  }`}>
                                      {l.status}
                                  </span>
                              </td>
                              {(user.role === 'college' || user.role === 'mentor') && (
                                <td className="p-6 text-center">
                                  {l.status === 'pending' ? (
                                    <div className="flex justify-center gap-2">
                                      <button onClick={() => updateStatus(l.id, 'approved')} className="p-2 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-600 hover:text-white transition-all"><CheckCircle2 size={18} /></button>
                                      <button onClick={() => updateStatus(l.id, 'rejected')} className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-600 hover:text-white transition-all"><XCircle size={18} /></button>
                                    </div>
                                  ) : (
                                    <span className="text-xs text-gray-400 italic">Actioned</span>
                                  )}
                                </td>
                              )}
                          </tr>
                      )) : (
                        <tr>
                          <td colSpan={5} className="p-12 text-center text-gray-400 italic">No leave records found.</td>
                        </tr>
                      )}
                  </tbody>
              </table>
            </div>
        </div>
    </div>
  );
}

function ChatSystem({ user, profile, mentors, allStudents, showToast }: any) {
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [msgContent, setMsgContent] = useState('');
  const [chatHistory, setChatHistory] = useState<any[]>([]);

  useEffect(() => {
    if (selectedUser) {
      const fetchHistory = async () => {
        const res = await fetch(`/api/messages?user1=${user.id}&user2=${selectedUser.user_id || selectedUser.id}`);
        if (res.ok) setChatHistory(await res.json());
      };
      fetchHistory();
      const interval = setInterval(fetchHistory, 3000);
      return () => clearInterval(interval);
    }
  }, [selectedUser, user.id]);

  const sendMessage = async (e: any) => {
    e.preventDefault();
    if (!msgContent.trim()) return;
    const res = await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sender_id: user.id, receiver_id: selectedUser.user_id || selectedUser.id, content: msgContent })
    });
    if (res.ok) {
      setMsgContent('');
      setChatHistory([...chatHistory, { sender_id: user.id, content: msgContent, timestamp: new Date().toISOString() }]);
    }
  };

  let contacts: any[] = [];
  if (user.role === 'student' || user.role === 'parent') {
    // Student can only message their assigned mentor
    if (profile?.mentor_name) {
        contacts = [{
            id: profile.mentor_id || 999, // Fallback ID if missing
            user_id: (profile as any).mentor_user_id || null,
            name: profile.mentor_name,
            department: (profile as any).department || 'Faculty'
        }];
    }
  } else if (user.role === 'mentor') {
    // Mentor can message their assigned students
    contacts = allStudents.map(s => ({
        ...s,
        user_id: s.user_id
    }));
  } else {
    // College admin can message everyone? Or keep as is.
    contacts = allStudents;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[calc(100vh-200px)]">
      <div className="lg:col-span-1 bg-white dark:bg-gray-900 rounded-[2rem] border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col overflow-hidden">
        <div className="p-6 border-b border-gray-100 dark:border-gray-700">
          <h3 className="font-bold text-gray-900 dark:text-gray-50 flex items-center gap-2">
            <MessageSquare className="text-indigo-600" /> Contacts
          </h3>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {contacts.length > 0 ? contacts.map((c: any) => (
            <button 
              key={c.id} 
              onClick={() => setSelectedUser(c)}
              className={`w-full p-4 rounded-2xl flex items-center gap-3 transition-all ${selectedUser?.id === c.id ? 'bg-indigo-600 text-white' : 'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300'}`}
            >
              <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center shrink-0">
                <User size={20} />
              </div>
              <div className="text-left">
                <div className="font-bold text-sm truncate w-32">{c.name}</div>
                <div className={`text-[10px] uppercase font-bold ${selectedUser?.id === c.id ? 'text-indigo-200' : 'text-gray-400'}`}>
                  {user.role === 'student' ? (c.user_id ? c.department : 'Account Not Linked') : c.roll_no}
                </div>
              </div>
            </button>
          )) : (
            <div className="text-center py-8 px-4 text-gray-400">
               <Users size={32} className="mx-auto mb-2 opacity-50" />
               <p className="text-sm font-bold uppercase tracking-widest">{user.role === 'student' ? 'No Assigned Mentor' : 'No Students Found'}</p>
               {user.role === 'student' && <p className="text-[10px] mt-1">Please contact administration to assign a mentor.</p>}
            </div>
          )}
        </div>
      </div>

      <div className="lg:col-span-3 bg-white dark:bg-gray-900 rounded-[2rem] border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden flex flex-col">
        {selectedUser ? (
          <>
            {selectedUser.user_id ? (
              <>
                <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex items-center gap-4 bg-gray-50/50 dark:bg-gray-800/20">
                  <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600">
                    <User size={20} />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 dark:text-gray-50">{selectedUser.name}</h4>
                    <p className="text-xs text-emerald-500 font-bold uppercase tracking-wider">Online</p>
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  {chatHistory.map((m: any) => (
                    <div key={m.id || m.timestamp} className={`flex ${m.sender_id === user.id ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[70%] p-4 rounded-2xl text-sm font-medium shadow-sm ${m.sender_id === user.id ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 rounded-tl-none'}`}>
                        {m.content}
                        <div className={`text-[9px] mt-1 font-bold ${m.sender_id === user.id ? 'text-indigo-200' : 'text-gray-400'}`}>
                          {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <form onSubmit={sendMessage} className="p-6 border-t border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/20 flex gap-4">
                  <input 
                    type="text" 
                    placeholder="Type your message..." 
                    className="flex-1 p-4 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 shadow-inner"
                    value={msgContent}
                    onChange={e => setMsgContent(e.target.value)}
                  />
                  <button type="submit" className="p-4 bg-indigo-600 text-white rounded-2xl hover:bg-indigo-700 shadow-lg transition-all">
                    <MessageSquare size={20} />
                  </button>
                </form>
              </>
            ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-gray-400 space-y-6 p-12">
                   <div className="p-8 bg-amber-50 dark:bg-amber-900/10 rounded-full">
                     <ShieldAlert size={64} className="text-amber-500" />
                   </div>
                   <div className="text-center max-w-sm">
                     <h4 className="text-lg font-bold text-gray-900 dark:text-gray-50 mb-2">Mentor Account Incomplete</h4>
                     <p className="text-sm">Your mentor, <b>{selectedUser.name}</b>, does not have a linked chat account yet.</p>
                     <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl text-[11px] text-left border border-gray-100 dark:border-gray-700">
                        <p className="font-bold text-gray-600 dark:text-gray-400 uppercase mb-2">How to fix:</p>
                        <ol className="list-decimal pl-4 space-y-1">
                          <li>Log in as <b>College Admin</b>.</li>
                          <li>Delete this mentor and add them again with an <b>Email</b>.</li>
                          <li>Ensure the student is re-assigned to the new mentor entry.</li>
                        </ol>
                     </div>
                   </div>
                </div>
            )}
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400 space-y-4">
            <div className="p-8 bg-gray-50 dark:bg-gray-800 rounded-full">
              <MessageSquare size={48} className="opacity-20" />
            </div>
            <p className="font-bold uppercase tracking-widest text-xs opacity-50">Select a contact to start chatting</p>
          </div>
        )}
      </div>
    </div>
  );
}

function CertificateGenerator({ profile, attendance }: any) {
  const presentCount = attendance.filter((a: any) => a.status === 1).length;
  const totalCount = attendance.length;
  const percentage = totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0;

  const generatePDF = () => {
    const doc = new jsPDF('l', 'mm', 'a4');
    
    // Aesthetic Border
    doc.setDrawColor(79, 70, 229); // indigo-600
    doc.setLineWidth(2);
    doc.rect(10, 10, 277, 190);
    doc.setLineWidth(0.5);
    doc.rect(12, 12, 273, 186);

    // Decorative Corners
    doc.setFillColor(79, 70, 229);
    doc.circle(10, 10, 5, 'F');
    doc.circle(287, 10, 5, 'F');
    doc.circle(10, 200, 5, 'F');
    doc.circle(287, 200, 5, 'F');

    // Title
    doc.setFontSize(40);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(31, 41, 55);
    doc.text("EduTrack Pro", 148, 45, { align: 'center' });
    
    doc.setFontSize(24);
    doc.setTextColor(79, 70, 229);
    doc.text("Certificate of Attendance", 148, 65, { align: 'center' });

    // Body
    doc.setFontSize(16);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(75, 85, 99);
    doc.text("This is to certify that", 148, 90, { align: 'center' });

    doc.setFontSize(28);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(17, 24, 39);
    doc.text(profile?.name || "Student Name", 148, 105, { align: 'center' });

    doc.setFontSize(14);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(75, 85, 99);
    doc.text(`Roll Number: ${profile?.roll_no} | Department: ${profile?.department}`, 148, 115, { align: 'center' });

    doc.setFontSize(16);
    doc.text(`has maintained an overall attendance rate of`, 148, 135, { align: 'center' });
    
    doc.setFontSize(32);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(16, 185, 129); // emerald-500
    doc.text(`${percentage}%`, 148, 150, { align: 'center' });

    doc.setFontSize(12);
    doc.setFont("helvetica", "italic");
    doc.setTextColor(156, 163, 175);
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 148, 175, { align: 'center' });

    // Signatures
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(31, 41, 55);
    doc.line(40, 170, 100, 170);
    doc.text("Head of Department", 70, 175, { align: 'center' });
    
    doc.line(197, 170, 257, 170);
    doc.text("College Principal", 227, 175, { align: 'center' });

    doc.save(`Attendance_Certificate_${profile?.roll_no}.pdf`);
  };

  return (
    <div className="max-w-4xl mx-auto py-12">
      <div className="bg-white dark:bg-gray-900 rounded-[3rem] border border-gray-200 dark:border-gray-700 shadow-2xl p-12 text-center relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50/50 dark:bg-indigo-900/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-50/50 dark:bg-emerald-900/10 rounded-full translate-y-1/2 -translate-x-1/2 blur-3xl"></div>

        <div className="relative z-10 space-y-8">
          <div className="w-24 h-24 bg-indigo-600 rounded-full flex items-center justify-center mx-auto shadow-xl">
            <FileBadge className="text-white w-12 h-12" />
          </div>
          
          <div className="space-y-2">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-50">Generate Official Certificate</h2>
            <p className="text-gray-500 dark:text-gray-400 max-w-lg mx-auto leading-relaxed">
              Based on your current attendance rate of <span className="text-indigo-600 font-bold">{percentage}%</span>, 
              you can generate a digital attendance certificate for training or placement purposes.
            </p>
          </div>

          <div className="p-8 bg-gray-50 dark:bg-gray-800/50 rounded-3xl border border-dashed border-gray-200 dark:border-gray-700 inline-block w-full max-w-md">
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs font-bold text-gray-400 uppercase">Current Progress</span>
              <span className="text-xs font-bold text-indigo-600">{percentage}%</span>
            </div>
            <div className="w-full h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${percentage}%` }}
                className={`h-full ${percentage >= 75 ? 'bg-indigo-600' : 'bg-amber-500'}`}
              />
            </div>
          </div>

          <div>
            <button 
              onClick={generatePDF}
              className="bg-indigo-600 text-white px-12 py-4 rounded-2xl font-bold text-lg hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 flex items-center gap-3 mx-auto"
            >
              <Download size={24} /> Download Certificate (PDF)
            </button>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-4">Verified digital document • Generated via EduTrack Pro</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, subtitle, color, icon }: any) {
  const colors: any = {
    indigo: 'bg-indigo-50 text-indigo-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
  };

  return (
    <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none flex items-start justify-between">
      <div>
        <p className="text-gray-500 dark:text-gray-400 font-medium mb-1">{title}</p>
        <h4 className="text-3xl font-bold text-gray-900 dark:text-gray-50 mb-1">{value}</h4>
        <p className="text-xs text-gray-400 font-medium uppercase tracking-wider">{subtitle}</p>
      </div>
      <div className={`p-3 rounded-2xl ${colors[color]}`}>
        {React.cloneElement(icon, { size: 24 })}
      </div>
    </div>
  );
}

function ProfileInfo({ label, value }: { label: string, value: string }) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">{label}</p>
      <p className="font-bold text-gray-900 dark:text-gray-50">{value || 'Not provided'}</p>
    </div>
  );
}

function EditableField({ editMode, label, value, onChange, type = 'text', isTextArea = false }: any) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">{label}</p>
      {editMode ? (
        isTextArea ? (
          <textarea 
            value={value || ''} 
            onChange={e => onChange(e.target.value)}
            className="w-full p-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 font-medium h-20"
          />
        ) : (
          <input 
            type={type}
            value={value || ''} 
            onChange={e => onChange(e.target.value)}
            className="w-full p-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
          />
        )
      ) : (
        <p className="font-bold text-gray-900 dark:text-gray-50">{value || 'Not provided'}</p>
      )}
    </div>
  );
}
