import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signOut,
} from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  collection,
  doc,
  setDoc,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import {
  Users,
  CalendarCheck,
  FileSpreadsheet,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Download,
  CheckCircle2,
  Shield,
  Menu,
  X,
  GraduationCap,
  RefreshCw,
  IdCard,
  FileUp,
  Calendar,
  Bell,
  Megaphone,
  Image as ImageIcon,
  BookOpen,
  Lock,
  Globe,
  FileText,
  ArrowUpCircle,
  Smartphone,
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  Award,
  Sparkles,
  Clock,
  FileDown,
  Trophy,
  Settings,
  Utensils,
} from 'lucide-react';
import MidDayMealModule from './MidDayMealModule';

import {
  DEFAULT_FEE_HEADS,
  DEFAULT_BANNER_SLIDES,
  CLASSES,
  DEFAULT_SUBJECTS,
  formatSessionForClass,
  PublicPortalManagerModule,
  NoticeBoardModule,
  StudentsModule,
  StudentPromotionModule,
  IDCardModule,
  CharacterCertificateModule,
  UploadMarksheetModule,
  PublicMarksheetDownload,
  AttendanceModule,
  TeacherAttendanceModule,
  TeacherCornerModule,
  FeesModule,
  ExportHubModule,
  StaffSettingsModule,
  SmartRoutineModule,
  PublicRoutineViewer,
} from './AdminModules';
import SportsSection from './SportsSection.jsx';
import SportsFieldEntry from './SportsFieldEntry.jsx';
import SportsAdminSettings from './SportsAdminSettings';
import SportsRegistration from './SportsRegistration.jsx';
import SportsHub from './SportsHub.jsx';
import AccountsHub from './AccountsHub';
import SchoolFormsHub from './SchoolFormsHub';
import LibraryHub from './LibraryHub';

// ============================================================================
// 1. LIVE FIREBASE CONFIGURATION (SENPARA RADHARANI HIGH SCHOOL CLOUD)
// ============================================================================
const firebaseConfig = {
  apiKey: 'AIzaSyDNNffnanoVUARsn9zp-_9saWf_IlCTQfA',
  authDomain: 'senpara-school-erp.firebaseapp.com',
  projectId: 'senpara-school-erp',
  storageBucket: 'senpara-school-erp.firebasestorage.app',
  messagingSenderId: '383782105737',
  appId: '1:383782105737:web:a0db7ca9b4e355da220c58',
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager(),
  }),
   experimentalForceLongPolling: true,
});

const appId = 'senpara-school-erp';

const DEFAULT_SCHOOL_INFO = {
  name: 'SENPARA RADHARANI HIGH SCHOOL (H.S.)',
  udise: '19101000605',
  indexNo: 'D1189',
  address: 'P.O.: Senpara, P.S.: Karimpur, Dist.: Nadia, Pin - 741152 W.B.',
  phone: '9609844233',
  email: 'office@senpararadharanihighschool.edu.in',
  session: '2026',
  principalName: 'TUYA MANDAL',
  principalTitle: 'Headmistress',
  logoUrl: '',
  signatureUrl: '',
  heroBanners: [],
  heroBannerUrl: '',
  established: '1970',
  feeHeads: DEFAULT_FEE_HEADS,
};

// ============================================================================
// 2. MAIN APPLICATION COMPONENT
// ============================================================================
export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [profileLoaded, setProfileLoaded] = useState(false);

  // Staff Session & Admin Login Modal State
  const [staffSession, setStaffSession] = useState(null);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [loginMode, setLoginMode] = useState('otp');
  const [mobileInput, setMobileInput] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [otpConfirmation, setOtpConfirmation] = useState(null);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRoleInput, setSelectedRoleInput] =
    useState('Principal / Admin');
  const [authError, setAuthError] = useState('');
  const [authSuccessMsg, setAuthSuccessMsg] = useState('');

  // Navigation, Public Dashboard Tab, Slideshow & UI Feedback
  const [activeTab, setActiveTab] = useState('dashboard');
  const [publicHubTab, setPublicHubTab] = useState('marksheet');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [toast, setToast] = useState(null);
  const [confirmModal, setConfirmModal] = useState(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const handleShareApp = async () => {
    const shareData = {
      title: 'Senpara Radharani High School Portal',
      text: 'সেনপাড়া রাধারানী হাই স্কুলের অফিশিয়াল পোর্টাল ও অ্যাপ লিংক:',
      url: window.location.origin,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        console.log('Share cancelled', err);
      }
    } else {
      navigator.clipboard.writeText(window.location.origin);
      alert('পোর্টালের লিংক কপি হয়েছে! এখন হোয়াটসঅ্যাপে পেস্ট করে শেয়ার করুন।');
    }
  };

  // School Collections
  const [students, setStudents] = useState([]);
  const [uploadedMarksheets, setUploadedMarksheets] = useState([]);
  const [feeRecords, setFeeRecords] = useState([]);
  const [notices, setNotices] = useState([]);
  const [galleryItems, setGalleryItems] = useState([]);
  const [teachersList, setTeachersList] = useState([]);
  const [subjectsList, setSubjectsList] = useState([]);
  const [formsList, setFormsList] = useState([]);
  const [holidaysList, setHolidaysList] = useState([]);
  const [routineData, setRoutineData] = useState(null);
  const [certLogs, setCertLogs] = useState([]);
  const [schoolInfo, setSchoolInfo] = useState(DEFAULT_SCHOOL_INFO);
  const [activeSession, setActiveSession] = useState('2026');
  const [customSessionInput, setCustomSessionInput] = useState('');
  const [isPublicFieldEntry, setIsPublicFieldEntry] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('field-entry') === '1';
  });
  const [isPublicLibraryScan] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.has('sid') || params.has('book');
  });

  const [urlBib] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('bib') || '';
  });
  const [urlYear] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('year') || '';
  });

  
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (!auth.currentUser) await signInAnonymously(auth);
      } catch (err) {
        console.info('Using direct Firestore connection:', err.message);
      } finally {
        setAuthReady(true);
      }
    };
    initAuth();
    const unsub = onAuthStateChanged(auth, () => setAuthReady(true));
    return () => unsub();
  }, []);

  // Real-time Cloud Sync Listeners
  useEffect(() => {
    if (!authReady) return;
    const baseCol = (colName) =>
      collection(db, 'artifacts', appId, 'public', 'data', colName);

    const unsubSchool = onSnapshot(
      doc(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        'settings',
        'schoolProfile'
      ),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setSchoolInfo((prev) => ({
            ...prev,
            ...data,
            name: data.name || DEFAULT_SCHOOL_INFO.name,
            udise: data.udise || DEFAULT_SCHOOL_INFO.udise,
            indexNo: data.indexNo || DEFAULT_SCHOOL_INFO.indexNo,
            established: data.established || DEFAULT_SCHOOL_INFO.established,
            principalName:
              data.principalName || DEFAULT_SCHOOL_INFO.principalName,
            principalTitle:
              data.principalTitle || DEFAULT_SCHOOL_INFO.principalTitle,
            feeHeads:
              Array.isArray(data.feeHeads) && data.feeHeads.length > 0
                ? data.feeHeads
                : DEFAULT_FEE_HEADS,
          }));
          if (data.session) setActiveSession(String(data.session));
        }
        setProfileLoaded(true);
      },
      () => setProfileLoaded(true)
    );

    const unsubStudents = onSnapshot(baseCol('students'), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort(
        (a, b) =>
          CLASSES.indexOf(a.studentClass) - CLASSES.indexOf(b.studentClass) ||
          (a.section || 'A').localeCompare(b.section || 'A') ||
          (a.rollNo || 0) - (b.rollNo || 0)
      );
      setStudents(list);
    });

    const unsubMarksheets = onSnapshot(
      baseCol('uploadedMarksheets'),
      (snap) => {
        setUploadedMarksheets(
          snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        );
      }
    );

    const unsubNotices = onSnapshot(baseCol('notices'), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort(
        (a, b) =>
          (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) ||
          (b.date || '').localeCompare(a.date || '') ||
          (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)
      );
      setNotices(list);
    });

    const unsubGallery = onSnapshot(baseCol('gallery'), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort(
        (a, b) =>
          (b.eventDate || '').localeCompare(a.eventDate || '') ||
          (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)
      );
      setGalleryItems(list);
    });

    const unsubTeachers = onSnapshot(baseCol('teachers'), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort(
        (a, b) =>
          (a.order || 99) - (b.order || 99) ||
          (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0)
      );
      setTeachersList(list);
    });

    const unsubSubjects = onSnapshot(baseCol('schoolSubjects'), (snap) => {
      setSubjectsList(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    const unsubForms = onSnapshot(baseCol('downloadForms'), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      setFormsList(list);
    });

    const unsubHolidays = onSnapshot(baseCol('holidays'), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
      setHolidaysList(list);
    });

    const unsubRoutine = onSnapshot(
      doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'classRoutine'),
      (snap) => {
        if (snap.exists()) setRoutineData(snap.data());
      }
    );

    return () => {
      unsubSchool();
      unsubStudents();
      unsubMarksheets();

      unsubNotices();
      unsubGallery();
      unsubTeachers();
      unsubSubjects();
      unsubForms();
      unsubHolidays();
      unsubRoutine();
    };
  }, [authReady]);
  // এই ডেটাগুলো শুধু অ্যাডমিন লগইন করলেই (staffSession থাকলে) লোড হবে
  useEffect(() => {
    if (!authReady || !staffSession) return;

    const baseCol = (colName) =>
      collection(db, 'artifacts', appId, 'public', 'data', colName);

    const unsubFees = onSnapshot(baseCol('fees'), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.receiptNo || 0) - (a.receiptNo || 0));
      setFeeRecords(list);
    });

    const unsubCertLogs = onSnapshot(baseCol('certificateLogs'), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort(
        (a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)
      );
      setCertLogs(list);
    });

    return () => {
      unsubFees();
      unsubCertLogs();
    };
  }, [authReady, staffSession]);

  // Dynamic Session Options (Unlimited Years)
  const sessionOptions = useMemo(() => {
    const currentYr = new Date().getFullYear();
    const set = new Set(['All Sessions']);
    for (let y = 2024; y <= currentYr + 25; y++) {
      set.add(String(y));
    }
    students.forEach((s) => {
      if (s.session) set.add(String(s.session).trim());
    });
    if (activeSession && activeSession !== 'All Sessions') {
      set.add(activeSession);
    }
    return Array.from(set);
  }, [students, activeSession]);

  // Active Slides for Front Banner Slideshow (Zero Flash Before Profile Loads)
  const activeSlides = useMemo(() => {
    if (!profileLoaded) return [];
    const valid = (schoolInfo.heroBanners || []).filter(
      (u) => typeof u === 'string' && u.trim().length > 0
    );
    if (valid.length > 0) return valid;
    if (schoolInfo.heroBannerUrl && schoolInfo.heroBannerUrl.trim().length > 0)
      return [schoolInfo.heroBannerUrl];
    return DEFAULT_BANNER_SLIDES;
  }, [profileLoaded, schoolInfo.heroBanners, schoolInfo.heroBannerUrl]);

  useEffect(() => {
    if (activeSlides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % activeSlides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [activeSlides.length]);

  const sessionFilteredStudents = useMemo(() => {
    if (activeSession === 'All Sessions') return students;
    return students.filter((s) => {
      const stSess = s.session ? String(s.session).trim() : '2026';
      return (
        stSess === activeSession ||
        stSess === formatSessionForClass(s.studentClass, activeSession) ||
        stSess.includes(String(activeSession))
      );
    });
  }, [students, activeSession]);

  // Mobile OTP Handlers
  const handleSendMobileOTP = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccessMsg('');
    const digits = mobileInput.replace(/\D/g, '');
    if (digits.length !== 10) {
      setAuthError('অনুগ্রহ করে ১০ সংখ্যার সঠিক মোবাইল নম্বর লিখুন।');
      return;
    }
    setOtpSending(true);
    try {
      if (window.recaptchaVerifier) {
        try {
          window.recaptchaVerifier.clear();
        } catch (err) {}
        window.recaptchaVerifier = null;
      }
      window.recaptchaVerifier = new RecaptchaVerifier(
        auth,
        'recaptcha-container',
        { size: 'invisible' }
      );
      const confirmation = await signInWithPhoneNumber(
        auth,
        `+91${digits}`,
        window.recaptchaVerifier
      );
      setOtpConfirmation(confirmation);
      setAuthSuccessMsg(`+91 ${digits} নম্বরে ৬ সংখ্যার OTP পাঠানো হয়েছে।`);
    } catch (err) {
      setAuthError(
        err.message ||
          'OTP পাঠানো যায়নি। Firebase Console > Authentication > Authorized domains-এ আপনার ওয়েবসাইটের ডোমেইন যুক্ত আছে কি না দেখুন।'
      );
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyMobileOTP = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (!otpConfirmation || otpInput.trim().length < 6) {
      setAuthError('অনুগ্রহ করে ৬ সংখ্যার OTP কোডটি লিখুন।');
      return;
    }
    setOtpVerifying(true);
    try {
      const res = await otpConfirmation.confirm(otpInput.trim());
      setStaffSession({
        name: res.user.phoneNumber || `+91${mobileInput}`,
        role: selectedRoleInput,
        phone: res.user.phoneNumber,
      });
      setShowAdminLogin(false);
      setOtpConfirmation(null);
      setOtpInput('');
      showToast('Mobile OTP যাচাই সফল হয়েছে!');
    } catch (err) {
      setAuthError('ভুল OTP কোড। অনুগ্রহ করে সঠিক কোড দিন।');
    } finally {
      setOtpVerifying(false);
    }
  };

  // Email & Password Handlers
  const handleEmailAuth = async (e, isRegister = false) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccessMsg('');
    if (!emailInput || !passwordInput) {
      setAuthError('Please enter both Email and Password.');
      return;
    }
    try {
      let cred;
      if (isRegister) {
        cred = await createUserWithEmailAndPassword(
          auth,
          emailInput,
          passwordInput
        );
        await setDoc(
          doc(db, 'artifacts', appId, 'public', 'data', 'staff', cred.user.uid),
          {
            name: emailInput.split('@')[0],
            email: emailInput,
            role: selectedRoleInput,
            createdAt: serverTimestamp(),
          }
        );
      } else {
        cred = await signInWithEmailAndPassword(
          auth,
          emailInput,
          passwordInput
        );
      }
      setStaffSession({
        name: cred.user.email.split('@')[0],
        role: selectedRoleInput,
        email: cred.user.email,
      });
      setShowAdminLogin(false);
      showToast('Signed in successfully');
    } catch (err) {
      setAuthError(err.message || 'Authentication failed.');
    }
  };

  const handleForgotPassword = async () => {
    setAuthError('');
    setAuthSuccessMsg('');
    if (!emailInput.trim()) {
      setAuthError('আগে Official Email বক্সে আপনার ইমেইল আইডিটি লিখুন।');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, emailInput.trim());
      setAuthSuccessMsg(
        `${emailInput.trim()} ঠিকানায় পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে।`
      );
    } catch (err) {
      setAuthError(err.message || 'পাসওয়ার্ড রিসেট ইমেইল পাঠানো যায়নি।');
    }
  };

  const handleLogout = async () => {
    setStaffSession(null);
    try {
      await signOut(auth);
      await signInAnonymously(auth);
    } catch (e) {}
  };

  const handleSessionChange = async (newSession) => {
    const clean = newSession.trim();
    if (!clean) return;
    setActiveSession(clean);
    if (clean !== 'All Sessions') {
      setSchoolInfo((prev) => ({ ...prev, session: clean }));
      try {
        await setDoc(
          doc(
            db,
            'artifacts',
            appId,
            'public',
            'data',
            'settings',
            'schoolProfile'
          ),
          { session: clean },
          { merge: true }
        );
      } catch (e) {}
      showToast(`Switched Academic Session to ${clean}`);
    }
  };
  // Remove Netlify injected floating badge (including Shadow DOM)
  useEffect(() => {
    const removeNetlifyBadge = () => {
      document.querySelectorAll('div, iframe, a').forEach((el) => {
        if (
          el.shadowRoot?.innerHTML?.includes('Powered by Netlify') ||
          el.innerText?.trim() === 'Powered by Netlify' ||
          el.id?.toLowerCase().includes('netlify')
        ) {
          el.remove();
        }
      });
    };
    removeNetlifyBadge();
    const timer = setInterval(removeNetlifyBadge, 800);
    return () => clearInterval(timer);
  }, []);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-8 h-8 animate-spin text-indigo-400" />
          <p className="text-sm font-medium text-slate-300">
            Connecting to School Cloud Portal...
          </p>
        </div>
      </div>
    );
  }
  if (isPublicFieldEntry) {
    return (
      <div className="min-h-screen bg-slate-100 p-2 sm:p-4">
        <SportsFieldEntry
          db={db}
          appId={appId}
          students={students}
          exStudents={[]}
          onBack={() => {
            window.history.replaceState({}, '', window.location.pathname);
            setIsPublicFieldEntry(false);
          }}
          isTeacherMode={true}
           urlYear={session}
        />
      </div>
    );
  }

  if (isPublicLibraryScan) {
    return (
      <LibraryHub
        db={db}
        students={students}
        activeSession={activeSession}
        schoolInfo={schoolInfo}
      />
    );
  }

    if (urlBib) {
    return (
      <SportsFieldEntry
        db={db}
        appId={appId}
        students={students}
        
        urlBib={urlBib}
          urlYear={urlYear}

        isTeacherMode={true}
      />
    );
  }

  // ==========================================================================
  // 3. PUBLIC STUDENT & GUARDIAN WEBSITE (SMART INTEGRATED DASHBOARD)
  // ==========================================================================
  if (!staffSession) {
    const safeSlideIdx =
      activeSlides.length > 0 ? currentSlide % activeSlides.length : 0;

    const isRecentNotice = (dateStr) => {
      if (!dateStr) return true;
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return false;
      const diffDays = (Date.now() - d.getTime()) / (1000 * 3600 * 24);
      return diffDays <= 15;
    };

    const publicDashboardTabs = [
      { id: 'marksheet', label: '1. Online Marksheet', icon: Award },
      { id: 'gallery', label: '2. School Campus & Events', icon: ImageIcon },
      { id: 'notices', label: '3. Notice Board', icon: Megaphone },
      { id: 'teachers', label: '4. Teachers', icon: Users },
      { id: 'subjects', label: '5. Subject & Curriculum', icon: BookOpen },
      { id: 'forms', label: '6. Form Download', icon: FileDown },
      { id: 'holidays', label: '7. Holiday List', icon: Calendar },
      { id: 'routine', label: '8. Class Routine', icon: Clock },
      { id: 'teacher_corner', label: '9. Teacher Corner (PIN)', icon: Users },
    ];
    const isTeacherSportsFieldLink =
      new URLSearchParams(window.location.search).get('mode') ===
      'sports_field';

    if (isTeacherSportsFieldLink) {
      return (
        <SportsFieldEntry
          db={db}
          appId={appId}
          students={sessionFilteredStudents}
          exStudents={[]}
          selectedSession={
            activeSession === 'All Sessions'
              ? schoolInfo.session
              : activeSession
          }
          isTeacherMode={true}
          urlYear={
  activeSession === 'All Sessions'
    ? schoolInfo.session
    : activeSession
}

          onBack={() => {
            window.location.href = window.location.origin;
          }}
        />
      );
    }

    const isTeacherSportsRegLink =
      new URLSearchParams(window.location.search).get('mode') === 'sports_reg';

    if (isTeacherSportsRegLink) {
      return (
        <SportsRegistration
          db={db}
          appId={appId}
          students={sessionFilteredStudents}
          exStudents={[]}
          selectedSession={
            activeSession === 'All Sessions'
              ? schoolInfo.session
              : activeSession
          }
          isTeacherMode={true}
        />
      );
    }

    return (
      <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col">
        <style>{`
          @keyframes noticeMarquee {
            0% { transform: translateX(0%); }
            100% { transform: translateX(-50%); }
          }
          .animate-marquee {
            display: inline-flex;
            white-space: nowrap;
            animation: noticeMarquee 26s linear infinite;
          }
          .animate-marquee:hover {
            animation-play-state: paused;
          }
          @media print {
            .no-print { display: none !important; }
          }
          /* Force full edge-to-edge width across entire desktop screen */
html, body, #root {
  width: 100% !important;
  max-width: 100% !important;
  margin: 0 !important;
  padding: 0 !important;
}

header > div,
main,
main > div,
section {
  max-width: 100% !important;
  width: 100% !important;
}

main {
  padding-left: 8px !important;
  padding-right: 8px !important;
}
/* Hide Powered by Netlify floating badge */
#netlify-identity-widget,
iframe[src*="netlify"],
a[href*="netlify.com"][style*="fixed"],
div[style*="z-index: 2147483647"],
[class*="netlify-badge"],
[id*="netlify"] {
  display: none !important;
  visibilty: hidden !important;
  opacity: 0 !important;
  width: 0 !important;
  height: 0 !important;
  pointer-events: none !important;
}
        `}</style>

        {/* Top Public Header (Clean with School Logo, Name & Staff/Admin Login Button) */}
        <header className="no-print bg-indigo-950 text-white sticky top-0 z-40 shadow-md">
          <div className="max-w-full mx-auto px-4 py-1.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {schoolInfo.logoUrl ? (
                <img
                  src={schoolInfo.logoUrl}
                  alt="School Logo"
                  className="w-10 h-10 rounded-xl bg-white p-1 object-contain shadow"
                />
              ) : (
                <div className="p-2.5 bg-amber-400 text-indigo-950 rounded-xl shadow">
                  <GraduationCap className="w-6 h-6" />
                </div>
              )}
              <div>
                <h1 className="font-extrabold text-sm sm:text-xl tracking-tight leading-tight text-amber-300 drop-shadow-xs">
                  {schoolInfo.name}
                </h1>
                <p className="text-[11px] sm:text-xs text-slate-200">
                  {schoolInfo.address} • UDISE: {schoolInfo.udise}
                </p>
              </div>
            </div>

            <div className="flex items-center">
              <button
                onClick={() => setShowAdminLogin(true)}
                className="px-4 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-indigo-950 text-xs sm:text-sm font-extrabold shadow flex items-center gap-2 transition"
              >
                <Lock className="w-4 h-4" />
                <span>Staff / Admin Login</span>
              </button>
              <button
                onClick={handleShareApp}
                className="bg-[#f97316] hover:bg-orange-600 text-white text-xs font-bold px-3 py-1.5 rounded-md shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <span>🔗</span> Share App
              </button>
            </div>
          </div>

          {/* Enlarged & Clear Scrolling Marquee Ticker */}
          <div className="bg-amber-400 text-indigo-950 py-2.5 px-3 overflow-hidden border-t border-amber-300 flex items-center gap-3 shadow-inner">
            <span className="bg-indigo-950 text-amber-300 text-xs font-extrabold uppercase px-3 py-1 rounded-lg shrink-0 flex items-center gap-1.5 shadow">
              <Bell className="w-3.5 h-3.5 animate-bounce" /> Latest Updates
            </span>
            <div className="overflow-hidden flex-1">
              <div className="animate-marquee text-sm sm:text-base font-extrabold gap-12 tracking-wide">
                {notices.length > 0 ? (
                  [...notices, ...notices].map((n, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-2.5 mx-8"
                    >
                      <span className="px-2 py-0.5 bg-indigo-950 text-white rounded text-xs font-bold">
                        {n.date || 'NEW'}
                      </span>
                      <span>{n.title}</span>
                    </span>
                  ))
                ) : (
                  <span>
                    Welcome to {schoolInfo.name} Official Portal (Est.{' '}
                    {schoolInfo.established || '1970'}) • Academic Session{' '}
                    {schoolInfo.session} Notices, Class Routine & Online
                    Marksheet Download Open.
                  </span>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Front Cover Photo Auto-Slideshow (Zero Flash Before Profile Loads) */}
        <section className="no-print relative w-full h-64 sm:h-80 md:h-[420px] lg:h-[500px] overflow-hidden">
          {!profileLoaded ? (
            <div className="w-full h-full bg-gradient-to-r from-indigo-950 via-slate-900 to-indigo-900 flex items-center justify-center">
              <RefreshCw className="w-7 h-7 animate-spin text-amber-400/70" />
            </div>
          ) : (
            activeSlides.map((slideUrl, idx) => (
              <img
                key={idx}
                src={slideUrl}
                alt={`${schoolInfo.name} Slide ${idx + 1}`}
                className={`absolute inset-0 w-full h-full object-cover object-[center_70%] contrast-[1.08] brightness-[1.05] saturate-[1.15] transition-opacity duration-700 ${
                  idx === safeSlideIdx ? 'opacity-100' : 'opacity-0'
                }`}
                style={{ imageRendering: '-webkit-optimize-contrast' }}
              />
            ))
          )}

          {profileLoaded && activeSlides.length > 1 && (
            <>
              <button
                onClick={() =>
                  setCurrentSlide(
                    (prev) =>
                      (prev - 1 + activeSlides.length) % activeSlides.length
                  )
                }
                className="absolute left-3 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-slate-950/50 hover:bg-slate-950/80 text-white transition"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={() =>
                  setCurrentSlide((prev) => (prev + 1) % activeSlides.length)
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-slate-950/50 hover:bg-slate-950/80 text-white transition"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <div className="absolute bottom-3 right-5 z-20 flex gap-1.5">
                {activeSlides.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentSlide(idx)}
                    className={`h-2.5 rounded-full transition-all ${
                      idx === safeSlideIdx
                        ? 'w-6 bg-amber-400'
                        : 'w-2.5 bg-white/80'
                    }`}
                  />
                ))}
              </div>
            </>
          )}

          <div className="absolute bottom-3 left-4 z-10 pointer-events-none flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-amber-400 text-indigo-950 text-xs font-extrabold shadow">
              Est. {schoolInfo.established || '1970'} • Govt. Sponsored High
              School
            </span>
            <span className="px-3 py-1 rounded-full bg-slate-950/80 text-white text-xs font-semibold backdrop-blur-xs">
              {schoolInfo.principalTitle}:{' '}
              <strong className="text-amber-300">
                {schoolInfo.principalName}
              </strong>
            </span>
          </div>
        </section>

        {/* Main Content: Large Daily Notice Board + Unified Public Dashboard */}
        <main className="max-w-full mx-auto w-full px-4 py-6 space-y-8 flex-1">
          {/* LARGE DAILY NOTICE DISPLAY BOARD */}
          <section className="no-print bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl border-2 border-amber-400/50">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4 mb-5">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-amber-400 text-indigo-950 shadow">
                  <Megaphone className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-lg sm:text-2xl font-black text-amber-300 tracking-tight">
                    Daily School Notice & Announcement Board
                  </h2>
                  <p className="text-xs text-slate-300">
                    দৈনন্দিন জরুরি ঘোষণা ও বিদ্যালয়ের গুরুত্বপূর্ণ তথ্যসমূহ
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setPublicHubTab('notices');
                  document
                    .getElementById('public-dashboard-hub')
                    ?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-amber-300 text-xs font-bold border border-white/20 transition"
              >
                View All Notices ({notices.length}) →
              </button>
            </div>

            {notices.length === 0 ? (
              <p className="text-sm sm:text-base text-slate-300 text-center py-4">
                বর্তমানে কোনো নতুন দৈনন্দিন নোটিশ প্রকাশিত হয়নি।
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {notices.slice(0, 4).map((notice, idx) => (
                  <div
                    key={notice.id}
                    className="p-4 sm:p-5 rounded-2xl bg-white/10 border border-white/15 hover:border-amber-400/60 transition flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-indigo-950 text-[11px] font-black">
                            #{idx + 1} • {notice.category || 'Notice'}
                          </span>
                          {isRecentNotice(notice.date) && (
                            <span className="px-2 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-black animate-pulse">
                              NEW
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-bold text-amber-200">
                          {notice.date}
                        </span>
                      </div>
                      <h3 className="text-base sm:text-lg font-extrabold text-white leading-snug">
                        {notice.title}
                      </h3>
                      {notice.description && (
                        <p className="text-xs sm:text-sm text-slate-200 mt-1.5 line-clamp-2">
                          {notice.description}
                        </p>
                      )}
                    </div>
                    {notice.fileUrl && (
                      <div>
                        <a
                          href={notice.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          download={notice.fileName || 'School_Notice'}
                          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold transition"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>{notice.fileName || 'Download File'}</span>
                        </a>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* UNIFIED PUBLIC PORTAL DASHBOARD (7 TABS + CLASS ROUTINE) */}
          <section
            id="public-dashboard-hub"
            className="bg-white rounded-3xl shadow-md border border-slate-200 overflow-hidden scroll-mt-24"
          >
            <div className="no-print bg-slate-900 p-3 sm:p-4 border-b border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3 px-1">
                <span className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                  Public Information Dashboard — Select a Section Below
                </span>
                <span className="text-[11px] text-slate-300">
                  Academic Session:{' '}
                  <strong className="text-white">
                    {activeSession === 'All Sessions'
                      ? schoolInfo.session
                      : activeSession}
                  </strong>
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
                {publicDashboardTabs.map((tab) => {
                  const Icon = tab.icon;
                  const active = publicHubTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setPublicHubTab(tab.id)}
                      className={`p-2.5 rounded-xl text-left transition flex flex-col justify-between gap-1.5 border ${
                        active
                          ? 'bg-amber-400 text-indigo-950 border-amber-300 font-black shadow-md'
                          : 'bg-slate-800/90 text-slate-200 border-slate-700 hover:bg-slate-800 font-semibold'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 ${
                          active ? 'text-indigo-950' : 'text-amber-400'
                        }`}
                      />
                      <span className="text-[11px] leading-tight">
                        {tab.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-4 sm:p-6">
              {publicHubTab === 'marksheet' && (
                <PublicMarksheetDownload
                  uploadedMarksheets={uploadedMarksheets}
                  activeSession={
                    activeSession === 'All Sessions'
                      ? schoolInfo.session
                      : activeSession
                  }
                />
              )}
              {publicHubTab === 'teacher_corner' && (
                <TeacherCornerModule
                  db={db}
                  appId={appId}
                  teachersList={teachersList}
                />
              )}

              {publicHubTab === 'gallery' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b pb-3">
                    <h3 className="font-extrabold text-lg text-slate-900 flex items-center gap-2">
                      <ImageIcon className="w-5 h-5 text-amber-600" /> School
                      Campus & Events Gallery
                    </h3>
                    <span className="text-xs font-bold bg-amber-100 text-amber-900 px-3 py-1 rounded-full">
                      Total {galleryItems.length} Events
                    </span>
                  </div>
                  {galleryItems.length === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-8">
                      No campus or event photos uploaded yet.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                      {galleryItems.map((item, idx) => (
                        <div
                          key={item.id}
                          className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 shadow-xs"
                        >
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            className="h-48 w-full object-cover"
                          />
                          <div className="p-3.5 space-y-1">
                            <div className="flex items-center justify-between text-[11px] font-bold text-indigo-700">
                              <span>Sl No: {idx + 1}</span>
                              <span>{item.eventDate || 'Event'}</span>
                            </div>
                            <h4 className="font-extrabold text-sm text-slate-900">
                              {item.title}
                            </h4>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {publicHubTab === 'notices' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b pb-3">
                    <h3 className="font-extrabold text-lg text-slate-900 flex items-center gap-2">
                      <Megaphone className="w-5 h-5 text-indigo-600" /> Official
                      Notice Board
                    </h3>
                    <span className="text-xs font-bold bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full">
                      {notices.length} Notices
                    </span>
                  </div>
                  {notices.length === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-8">
                      No notices available.
                    </p>
                  ) : (
                    <div className="overflow-x-auto border rounded-2xl">
                      <table className="w-full text-xs sm:text-sm text-left">
                        <thead className="bg-indigo-950 text-white font-bold">
                          <tr>
                            <th className="p-3 w-16">Sl No</th>
                            <th className="p-3 w-32">Date</th>
                            <th className="p-3">Notice Title & Details</th>
                            <th className="p-3 w-40 text-center">Download</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {notices.map((n, idx) => (
                            <tr
                              key={n.id}
                              className={
                                isRecentNotice(n.date)
                                  ? 'bg-amber-50/60'
                                  : 'bg-white'
                              }
                            >
                              <td className="p-3 font-bold">{idx + 1}</td>
                              <td className="p-3 font-semibold text-slate-600">
                                {n.date || '-'}
                              </td>
                              <td className="p-3">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-extrabold text-slate-900">
                                    {n.title}
                                  </span>
                                  {isRecentNotice(n.date) && (
                                    <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-black">
                                      NEW
                                    </span>
                                  )}
                                </div>
                                {n.description && (
                                  <p className="text-xs text-slate-600 mt-1">
                                    {n.description}
                                  </p>
                                )}
                              </td>
                              <td className="p-3 text-center">
                                {n.fileUrl ? (
                                  <a
                                    href={n.fileUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    download={n.fileName || 'Notice'}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                                  >
                                    <Download className="w-3.5 h-3.5" />{' '}
                                    Download
                                  </a>
                                ) : (
                                  <span className="text-xs text-slate-400">
                                    Text Only
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {publicHubTab === 'teachers' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b pb-3">
                    <h3 className="font-extrabold text-lg text-slate-900 flex items-center gap-2">
                      <Users className="w-5 h-5 text-emerald-600" /> Teachers &
                      Staff Directory
                    </h3>
                    <span className="text-xs font-bold bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full">
                      {teachersList.length} Teachers
                    </span>
                  </div>
                  {teachersList.length === 0 ? (
                    <div className="p-4 rounded-xl bg-slate-50 border">
                      <div className="font-bold text-slate-900">
                        {schoolInfo.principalName}
                      </div>
                      <div className="text-xs text-indigo-700 font-semibold">
                        {schoolInfo.principalTitle}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {teachersList.map((t, idx) => (
                        <div
                          key={t.id}
                          className="p-4 rounded-2xl border border-slate-200 flex items-center gap-3.5 bg-slate-50/70"
                        >
                          <div className="w-14 h-14 rounded-full bg-indigo-100 text-indigo-800 font-black flex items-center justify-center shrink-0 overflow-hidden border-2 border-indigo-200">
                            {t.photoUrl ? (
                              <img
                                src={t.photoUrl}
                                alt={t.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              t.name?.charAt(0) || 'T'
                            )}
                          </div>
                          <div className="min-w-0">
                            <span className="inline-block px-2 py-0.5 rounded bg-indigo-950 text-amber-300 text-[10px] font-bold mb-1">
                              Sl No: {idx + 1}
                            </span>
                            <div className="font-extrabold text-sm text-slate-900 truncate">
                              {t.name}
                            </div>
                            <div className="text-xs font-bold text-indigo-700 truncate">
                              {t.designation}
                            </div>
                            {t.subject && (
                              <div className="text-xs text-slate-600 truncate">
                                Subject: {t.subject}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {publicHubTab === 'subjects' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b pb-3">
                    <h3 className="font-extrabold text-lg text-slate-900 flex items-center gap-2">
                      <BookOpen className="w-5 h-5 text-purple-600" />{' '}
                      Class-wise Subjects & Curriculum (Class V – XII)
                    </h3>
                  </div>
                  {subjectsList.length === 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {DEFAULT_SUBJECTS.map((s, idx) => (
                        <div
                          key={s.key}
                          className="p-3.5 rounded-xl bg-slate-50 border font-bold flex justify-between items-center text-sm"
                        >
                          <span>
                            {idx + 1}. {s.label}
                          </span>
                          <span className="text-xs text-purple-700 bg-purple-100 px-2.5 py-1 rounded-lg">
                            Classes V–X
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {CLASSES.map((cls) => {
                        const clsSubs = subjectsList.filter(
                          (sub) =>
                            sub.targetClass === cls ||
                            (sub.classes && sub.classes.includes(cls))
                        );
                        if (clsSubs.length === 0) return null;
                        return (
                          <div
                            key={cls}
                            className="p-4 rounded-2xl border bg-slate-50/70 space-y-2"
                          >
                            <div className="font-black text-indigo-950 text-base border-b pb-1.5 flex justify-between">
                              <span>Class {cls}</span>
                              <span className="text-xs text-purple-700 font-bold">
                                {clsSubs.length} Subjects
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-2 pt-1">
                              {clsSubs.map((sub) => (
                                <span
                                  key={sub.id}
                                  className="px-3 py-1 rounded-lg bg-white border border-purple-200 text-xs font-bold text-slate-800"
                                >
                                  {sub.name}{' '}
                                  {sub.stream && sub.stream !== 'Core'
                                    ? `(${sub.stream})`
                                    : ''}
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {publicHubTab === 'forms' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b pb-3">
                    <h3 className="font-extrabold text-lg text-slate-900 flex items-center gap-2">
                      <FileDown className="w-5 h-5 text-emerald-600" />{' '}
                      Important School Forms Download
                    </h3>
                    <span className="text-xs font-bold bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full">
                      {formsList.length} Forms
                    </span>
                  </div>
                  {formsList.length === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-8">
                      No downloadable forms uploaded yet.
                    </p>
                  ) : (
                    <div className="overflow-x-auto border rounded-2xl">
                      <table className="w-full text-xs sm:text-sm text-left">
                        <thead className="bg-emerald-900 text-white font-bold">
                          <tr>
                            <th className="p-3 w-16">Sl No</th>
                            <th className="p-3 w-32">Date</th>
                            <th className="p-3">Form Content / Title</th>
                            <th className="p-3 w-40 text-center">File</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {formsList.map((f, idx) => (
                            <tr key={f.id}>
                              <td className="p-3 font-bold">{idx + 1}</td>
                              <td className="p-3 text-slate-600 font-semibold">
                                {f.date || '-'}
                              </td>
                              <td className="p-3 font-bold text-slate-900">
                                {f.content}
                              </td>
                              <td className="p-3 text-center">
                                {f.fileUrl ? (
                                  <a
                                    href={f.fileUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    download={f.fileName || 'School_Form'}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                                  >
                                    <Download className="w-3.5 h-3.5" />{' '}
                                    Download
                                  </a>
                                ) : (
                                  '-'
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {publicHubTab === 'holidays' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b pb-3">
                    <h3 className="font-extrabold text-lg text-slate-900 flex items-center gap-2">
                      <Calendar className="w-5 h-5 text-rose-600" /> Academic
                      Holiday List ({schoolInfo.session})
                    </h3>
                    <span className="text-xs font-bold bg-rose-100 text-rose-800 px-3 py-1 rounded-full">
                      {holidaysList.length} Holidays
                    </span>
                  </div>
                  {holidaysList.length === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-8">
                      Holiday list will be updated soon.
                    </p>
                  ) : (
                    <div className="overflow-x-auto border rounded-2xl">
                      <table className="w-full text-xs sm:text-sm text-left">
                        <thead className="bg-rose-900 text-white font-bold">
                          <tr>
                            <th className="p-3 w-16">Sl No</th>
                            <th className="p-3 w-36">Date</th>
                            <th className="p-3 w-32">Day</th>
                            <th className="p-3">Occasion / Holiday Name</th>
                            <th className="p-3 w-28 text-center">Days</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {holidaysList.map((h, idx) => (
                            <tr key={h.id} className="hover:bg-rose-50/40">
                              <td className="p-3 font-bold">{idx + 1}</td>
                              <td className="p-3 font-bold text-rose-800">
                                {h.date}
                              </td>
                              <td className="p-3 font-semibold text-slate-600">
                                {h.day || '-'}
                              </td>
                              <td className="p-3 font-extrabold text-slate-900">
                                {h.occasion}
                              </td>
                              <td className="p-3 text-center font-bold">
                                {h.daysCount || '1'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {publicHubTab === 'routine' && (
                <PublicRoutineViewer
                  routineData={routineData}
                  teachersList={teachersList}
                  schoolInfo={schoolInfo}
                />
              )}
            </div>
          </section>
        </main>

        {/* Footer */}
        <footer className="no-print bg-slate-900 text-slate-400 text-xs py-6 px-4 text-center">
          <p className="font-semibold text-white">
            {schoolInfo.name} (Est. {schoolInfo.established || '1970'}) •{' '}
            {schoolInfo.address}
          </p>
          <p className="mt-1">
            UDISE Code: {schoolInfo.udise} • Index No: {schoolInfo.indexNo} •
            Phone: {schoolInfo.phone}
          </p>
        </footer>

        {/* Admin Login Modal */}
        {showAdminLogin && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
              <button
                onClick={() => {
                  setShowAdminLogin(false);
                  setAuthError('');
                  setAuthSuccessMsg('');
                }}
                className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2.5 mb-4">
                <div className="p-2 bg-indigo-600 text-white rounded-xl">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">
                    Staff & Admin Portal Login
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Mobile OTP অথবা Email & Password দিয়ে লগইন করুন
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl mb-4">
                <button
                  type="button"
                  onClick={() => {
                    setLoginMode('otp');
                    setAuthError('');
                    setAuthSuccessMsg('');
                  }}
                  className={`py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition ${
                    loginMode === 'otp'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  <Smartphone className="w-4 h-4" />
                  <span>Mobile OTP</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoginMode('email');
                    setAuthError('');
                    setAuthSuccessMsg('');
                  }}
                  className={`py-2 text-xs font-bold rounded-lg transition ${
                    loginMode === 'email'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Email & Password
                </button>
              </div>

              {authError && (
                <div className="mb-3 p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
                  {authError}
                </div>
              )}

              {authSuccessMsg && (
                <div className="mb-3 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
                  {authSuccessMsg}
                </div>
              )}

              <div className="mb-3">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Role
                </label>
                <select
                  value={selectedRoleInput}
                  onChange={(e) => setSelectedRoleInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                >
                  <option value="Principal / Admin">Principal / Admin</option>
                  <option value="Teacher">Teacher</option>
                  <option value="Office Clerk">Office Clerk</option>
                </select>
              </div>

              {loginMode === 'otp' ? (
                <div className="space-y-3.5">
                  <form onSubmit={handleSendMobileOTP} className="space-y-2">
                    <label className="block text-xs font-semibold text-slate-700">
                      Mobile Number (10 Digits)
                    </label>
                    <div className="flex gap-2">
                      <span className="px-3 py-2 bg-slate-100 border rounded-lg text-sm font-bold">
                        +91
                      </span>
                      <input
                        type="tel"
                        maxLength={10}
                        required
                        value={mobileInput}
                        onChange={(e) =>
                          setMobileInput(e.target.value.replace(/\D/g, ''))
                        }
                        placeholder="80013XXXXX"
                        className="flex-1 px-3 py-2 rounded-lg border text-sm font-semibold"
                      />
                      <button
                        type="submit"
                        disabled={otpSending}
                        className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-indigo-950 font-bold rounded-lg text-xs shrink-0"
                      >
                        {otpSending ? 'Sending...' : 'Send OTP'}
                      </button>
                    </div>
                  </form>
                  <div id="recaptcha-container"></div>
                  {otpConfirmation && (
                    <form
                      onSubmit={handleVerifyMobileOTP}
                      className="space-y-3 pt-2 border-t"
                    >
                      <input
                        type="text"
                        maxLength={6}
                        required
                        value={otpInput}
                        onChange={(e) =>
                          setOtpInput(e.target.value.replace(/\D/g, ''))
                        }
                        placeholder="6-Digit OTP"
                        className="w-full px-3 py-2 rounded-lg border border-indigo-400 text-center text-base font-extrabold tracking-[0.4em]"
                      />
                      <button
                        type="submit"
                        disabled={otpVerifying}
                        className="w-full py-2.5 bg-indigo-600 text-white font-bold rounded-xl text-sm"
                      >
                        {otpVerifying ? 'Verifying...' : 'Verify OTP & Sign In'}
                      </button>
                    </form>
                  )}
                </div>
              ) : (
                <form
                  onSubmit={(e) => handleEmailAuth(e, false)}
                  className="space-y-3.5"
                >
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Official Email
                    </label>
                    <input
                      type="email"
                      required
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="admin@school.edu.in"
                      className="w-full px-3 py-2 rounded-lg border text-sm"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-slate-700">
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={handleForgotPassword}
                        className="text-[11px] font-bold text-indigo-600 hover:underline"
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={passwordInput}
                        onChange={(e) => setPasswordInput(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-3 pr-10 py-2 rounded-lg border text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-2.5 flex items-center text-slate-500"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="submit"
                      className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm"
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleEmailAuth(e, true)}
                      className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-sm"
                    >
                      Register
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==========================================================================
  // 4. ADMIN / STAFF DASHBOARD (PROTECTED WORKSPACE)
  // ==========================================================================
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'routine', label: 'Smart Class Routine (V-XII)', icon: Sparkles },
    { id: 'portal', label: 'Public Dashboard & Gallery', icon: Globe },
    { id: 'notices', label: 'Notice Board & Forms', icon: Megaphone },
    { id: 'schoolForms', label: 'School Forms & Certs', icon: FileText },

    { id: 'students', label: 'Students & Excel Import', icon: Users },
    { id: 'promotion', label: 'Student Promotion', icon: ArrowUpCircle },
    { id: 'idcards', label: 'Auto ID Cards (9/Page)', icon: IdCard },
    { id: 'library', label: 'Library Management', icon: BookOpen },

    { id: 'upload_marksheet', label: 'Upload Marksheet PDF', icon: FileUp },
    { id: 'certificate', label: 'Admission Register & Cert', icon: FileText },
    { id: 'mdm', label: 'Mid-Day Meal', icon: Utensils },

    { id: 'attendance', label: 'Daily Attendance', icon: CalendarCheck },
    {
      id: 'teacher_attendance',
      label: 'Teacher Attendance & Leave',
      icon: CalendarCheck,
    },

    { id: 'fees', label: 'Fee & Receipts (Editable)', icon: IndianRupee },
    { id: 'export', label: 'UDISE+ & Backup Hub', icon: FileSpreadsheet },
    { id: 'sports', label: 'Sports', icon: Trophy },
    { id: 'vouchers', label: 'Vouchers', icon: FileText },

    { id: 'staff', label: 'School & Staff Settings', icon: Shield },
  ];

  const totalFees = feeRecords.reduce(
    (sum, f) => sum + (Number(f.totalAmount) || 0),
    0
  );
  const penCount = sessionFilteredStudents.filter(
    (s) => s.penNumber && String(s.penNumber).trim().length > 0
  ).length;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row text-slate-800">
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 4mm; }
          body { background: #ffffff !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          .no-print { display: none !important; }
          .id-card-sheet { page-break-after: always; break-after: page; margin: 0 auto !important; padding: 0 !important; width: 202mm !important; }
          .cert-print-box { border: none !important; box-shadow: none !important; width: 100% !important; max-width: 100% !important; padding: 6mm !important; }
        }
      `}</style>

      {toast && (
        <div
          className={`no-print fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-medium flex items-center gap-2.5 text-white ${
            toast.type === 'error' ? 'bg-red-600' : 'bg-slate-900'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast.message}</span>
        </div>
      )}

      {confirmModal && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="font-bold text-lg text-slate-900">
              {confirmModal.title}
            </h3>
            <p className="text-sm text-slate-600 mt-2">
              {confirmModal.message}
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 rounded-lg border text-sm font-medium"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  confirmModal.onConfirm();
                  setConfirmModal(null);
                }}
                className="px-4 py-2 rounded-lg bg-red-600 text-sm font-medium text-white"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sidebar */}
      <aside
        className={`no-print print:hidden bg-slate-900 text-slate-200 flex flex-col justify-between shrink-0 ${
          sidebarOpen ? 'w-full md:w-64' : 'w-full md:w-20'
        }`}
      >
        <div>
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3 overflow-hidden">
              {schoolInfo.logoUrl ? (
                <img
                  src={schoolInfo.logoUrl}
                  alt="Logo"
                  className="w-9 h-9 rounded-xl object-contain bg-white p-0.5 shrink-0"
                />
              ) : (
                <div className="p-2 bg-indigo-600 rounded-xl shrink-0">
                  <GraduationCap className="w-5 h-5 text-white" />
                </div>
              )}
              {sidebarOpen && (
                <div className="truncate">
                  <div className="font-bold text-white text-xs truncate">
                    {schoolInfo.name}
                  </div>
                  <div className="text-[11px] text-indigo-300 truncate">
                    Admin Control Panel
                  </div>
                </div>
              )}
            </div>
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hidden md:block"
            >
              {sidebarOpen ? (
                <X className="w-4 h-4" />
              ) : (
                <Menu className="w-4 h-4" />
              )}
            </button>
          </div>

          <nav className="p-3 flex md:flex-col gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition whitespace-nowrap ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {sidebarOpen && <span>{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800 hidden md:block">
          {sidebarOpen && (
            <div className="mb-3 px-2">
              <div className="text-xs font-semibold text-white truncate">
                {staffSession.name}
              </div>
              <div className="text-[11px] text-indigo-300">
                {staffSession.role}
              </div>
            </div>
          )}
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-800 hover:bg-red-600 text-slate-200 hover:text-white text-xs font-semibold transition"
          >
            <LogOut className="w-4 h-4" />
            {sidebarOpen && <span>Exit to Public Website</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print bg-white border-b border-slate-200 px-6 py-1.5 flex flex-wrap items-center justify-between gap-1 shadow-sm">
          <div className="flex flex-col gap-1 w-full items-center text-center min-w-0 px-2">
            {/* ওপরে: DASHBOARD বা SPORTS */}
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-800 leading-tight tracking-widest uppercase">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h1>

            {/* নিচে: স্কুলের নাম (মোবাইলে ছোট ও দুই লাইনে ভাঙতে পারবে, কম্পিউটারে বড় থাকবে) */}
            <p className="text-xs sm:text-lg leading-snug text-center">
              <span className="font-bold text-indigo-700">
                {schoolInfo.name}
              </span>
              <span className="font-semibold text-orange-600">
                {' '}
                • {schoolInfo.principalTitle}:{' '}
              </span>
              <span className="font-bold text-emerald-700">
                {schoolInfo.principalName}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full justify-between px-8">
            <div className="flex items-center gap-2 bg-indigo-50/80 border border-indigo-200 px-3 py-1.5 rounded-lg">
              <Calendar className="w-4 h-4 text-indigo-600" />
              <span className="text-xl font-bold text-indigo-900">
                Session:
              </span>
              <select
                value={activeSession}
                onChange={(e) => handleSessionChange(e.target.value)}
                className="bg-transparent text-xs font-extrabold text-indigo-700 focus:outline-none"
              >
                {sessionOptions.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={customSessionInput}
                onChange={(e) => setCustomSessionInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && customSessionInput.trim()) {
                    handleSessionChange(customSessionInput.trim());
                    setCustomSessionInput('');
                  }
                }}
                placeholder="Any Year"
                title="Type any year (e.g. 2035) & press Enter"
                className="w-16 px-1.5 py-0.5 text-[11px] bg-white border border-indigo-200 rounded-md font-bold"
              />
            </div>
            <button
              onClick={handleLogout}
              className="px-3.5 py-1.5 rounded-lg bg-amber-100 text-amber-900 text-xs sm:text-sm font-bold hover:bg-amber-200 transition"
            >
              View Public Site
            </button>
          </div>
        </header>

        <main className="flex-1 p-2 md:p-3 max-w-full w-full mx-auto">
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border">
                  <div className="text-xs font-bold text-slate-500 uppercase">
                    Students ({activeSession})
                  </div>
                  <div className="text-2xl font-black mt-1">
                    {sessionFilteredStudents.length}
                  </div>
                </div>
                <div className="bg-white p-5 rounded-2xl border">
                  <div className="text-xs font-bold text-slate-500 uppercase">
                    PEN Verified
                  </div>
                  <div className="text-2xl font-black text-indigo-700 mt-1">
                    {penCount}
                  </div>
                </div>
                <div className="bg-white p-5 rounded-2xl border">
                  <div className="text-xs font-bold text-slate-500 uppercase">
                    Active Notices
                  </div>
                  <div className="text-2xl font-black text-amber-600 mt-1">
                    {notices.length}
                  </div>
                </div>
                <div className="bg-white p-5 rounded-2xl border">
                  <div className="text-xs font-bold text-slate-500 uppercase">
                    Total Fees
                  </div>
                  <div className="text-2xl font-black text-emerald-700 mt-1">
                    ₹{totalFees}
                  </div>
                </div>
              </div>
              <div className="bg-white p-6 rounded-2xl border">
                <h3 className="font-bold text-base mb-4">Quick Actions</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <button
                    onClick={() => setActiveTab('routine')}
                    className="p-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs text-left shadow-xs"
                  >
                    Smart Class Routine (V–XII) →
                  </button>
                  <button
                    onClick={() => setActiveTab('students')}
                    className="p-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-bold text-xs text-left"
                  >
                    Add Student / CSV Import →
                  </button>
                  <button
                    onClick={() => setActiveTab('library')}
                    className="p-4 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-900 font-bold text-xs text-left"
                  >
                    📚 Library Management →
                  </button>

                  <button
                    onClick={() => setActiveTab('staff')}
                    className="p-4 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-900 font-bold text-xs text-left"
                  >
                    Edit School Name & UDISE →
                  </button>

                  <button
                    onClick={() => setActiveTab('certificate')}
                    className="p-4 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold text-xs text-left"
                  >
                    Character Certificate →
                  </button>
                </div>
              </div>
            </div>
          )}
          {activeTab === 'routine' && (
            <SmartRoutineModule
              db={db}
              appId={appId}
              teachersList={teachersList}
              subjectsList={subjectsList}
              routineData={routineData}
              schoolInfo={schoolInfo}
              showToast={showToast}
            />
          )}
          {activeTab === 'portal' && (
            <PublicPortalManagerModule
              db={db}
              appId={appId}
              schoolInfo={schoolInfo}
              galleryItems={galleryItems}
              teachersList={teachersList}
              subjectsList={subjectsList}
              formsList={formsList}
              holidaysList={holidaysList}
              showToast={showToast}
              setConfirmModal={setConfirmModal}
            />
          )}
          {activeTab === 'notices' && (
            <NoticeBoardModule
              db={db}
              appId={appId}
              notices={notices}
              staffSession={staffSession}
              showToast={showToast}
              setConfirmModal={setConfirmModal}
            />
          )}
          {activeTab === 'schoolForms' && <SchoolFormsHub />}
          {activeTab === 'library' && (
            <LibraryHub
              db={db}
              students={students}
              schoolName="SENPARA RADHARANI HIGH SCHOOL (H.S.)"
              schoolLogo=""
              session={activeSession}
            />
          )}

          {activeTab === 'students' && (
            <StudentsModule
              db={db}
              appId={appId}
              students={sessionFilteredStudents}
              showToast={showToast}
              setConfirmModal={setConfirmModal}
              activeSession={
                activeSession === 'All Sessions'
                  ? schoolInfo.session
                  : activeSession
              }
            />
          )}
          {activeTab === 'promotion' && (
            <StudentPromotionModule
              db={db}
              appId={appId}
              students={sessionFilteredStudents}
              showToast={showToast}
              currentSession={
                activeSession === 'All Sessions'
                  ? schoolInfo.session
                  : activeSession
              }
            />
          )}
          {activeTab === 'idcards' && (
            <IDCardModule
              students={sessionFilteredStudents}
              schoolInfo={schoolInfo}
              activeSession={
                activeSession === 'All Sessions'
                  ? schoolInfo.session
                  : activeSession
              }
            />
          )}
          {activeTab === 'upload_marksheet' && (
            <UploadMarksheetModule
              db={db}
              appId={appId}
              uploadedMarksheets={uploadedMarksheets}
              students={sessionFilteredStudents}
              showToast={showToast}
              setConfirmModal={setConfirmModal}
              activeSession={
                activeSession === 'All Sessions'
                  ? schoolInfo.session
                  : activeSession
              }
            />
          )}
          {activeTab === 'certificate' && (
            <CharacterCertificateModule
              db={db}
              appId={appId}
              students={sessionFilteredStudents}
              schoolInfo={schoolInfo}
              activeSession={
                activeSession === 'All Sessions'
                  ? schoolInfo.session
                  : activeSession
              }
              certLogs={certLogs}
              showToast={showToast}
            />
          )}

          {activeTab === 'mdm' && <MidDayMealModule db={db} appId={appId} />}

          {activeTab === 'attendance' && (
            <AttendanceModule
              db={db}
              appId={appId}
              students={sessionFilteredStudents}
              staffSession={staffSession}
              showToast={showToast}
            />
          )}
          {activeTab === 'teacher_attendance' && (
            <TeacherAttendanceModule
              db={db}
              appId={appId}
              teachersList={teachersList}
              showToast={showToast}
            />
          )}

          {activeTab === 'fees' && (
            <FeesModule
              db={db}
              appId={appId}
              students={sessionFilteredStudents}
              feeRecords={feeRecords}
              feeHeads={schoolInfo.feeHeads || DEFAULT_FEE_HEADS}
              schoolInfo={schoolInfo}
              showToast={showToast}
              setConfirmModal={setConfirmModal}
            />
          )}
          {activeTab === 'export' && (
            <ExportHubModule
              db={db}
              appId={appId}
              studentsList={sessionFilteredStudents}
              teachersList={teachersList}
              allData={{
                students,
                uploadedMarksheets,
                feeRecords,
                notices,
                teachersList,
                subjectsList,
                formsList,
                holidaysList,
                routineData,
                schoolInfo,
              }}
              showToast={showToast}
            />
          )}
          {activeTab === 'staff' && (
            <StaffSettingsModule
              db={db}
              appId={appId}
              schoolInfo={schoolInfo}
              showToast={showToast}
            />
          )}
          {activeTab === 'sports' && (
            <SportsHub
              db={db}
              appId={appId}
              students={sessionFilteredStudents}
              exStudents={[]}
              selectedSession={
                activeSession === 'All Sessions'
                  ? schoolInfo.session
                  : activeSession
              }
              schoolLogo={schoolInfo?.logo || '/logo.png'}
              onOpenFieldEntry={() => setActiveTab('sports-field-entry')}
            />
          )}

          {activeTab === 'sports-field-entry' && (
            <SportsFieldEntry
              db={db}
              appId={appId}
              students={students}
              exStudents={[]}
              onBack={() => setActiveTab('sports')}
              urlYear={
      activeSession === 'All Sessions'
        ? schoolInfo.session
        : activeSession
    }
            />
          )}
          {activeTab === 'vouchers' && <AccountsHub db={db} appId={appId} />}
        </main>
      </div>
    </div>
  );
}
