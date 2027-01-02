import React, { useState, useEffect, useMemo } from 'react';
import {
  collection,
  doc,
  setDoc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  deleteDoc,
} from 'firebase/firestore';
import {
  Lock,
  Unlock,
  CheckCircle2,
  AlertCircle,
  Trophy,
  Save,
  UserSearch,
  RefreshCw,
  Users,
  Search,
  Edit3,
  X,
  Plus,
  Hash,
  Trash2,
} from 'lucide-react';

// নিরাপদ Firestore Document ID তৈরির ফাংশন
const sanitizeId = (str) =>
  String(str || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

const DEFAULT_GROUPS = [
  'Under-12 Boys (V)',
  'Under-12 Girls (V)',
  'Under-14 Boys (VI-VII)',
  'Under-14 Girls (VI-VII)',
  'Under-17 Boys (VIII-X(NEW))',
  'Under-17 Girls (VIII-X(NEW))',
  'Under-19 Boys (X(OLD)-XII)',
  'Under-19 Girls (X(OLD)-XII)',
  'Ex-Students (Boys)',
  'Ex-Students (Girls)',
];

const DEFAULT_EVENTS = [
  '100m Race',
  '200m Race',
  '400m Race',
  '800m Race',
  'Long Jump',
  'High Jump',
  'Shot Put',
  'Musical Chair',
];

export default function SportsFieldEntry({
  db,
  appId,
  students = [],
  exStudents = [],
  onBack,
  isTeacherMode = false,
  urlBib = '',
  urlYear = '',
}) {
  const baseCol = (colName) =>
    collection(db, 'artifacts', appId, 'public', 'data', colName);

  const [settings, setSettings] = useState({
    fieldEntryEnabled: true,
    fieldPin: '2026',
    autoApprove: true,
    groups: DEFAULT_GROUPS,
    events: DEFAULT_EVENTS,
  });
  const [groupEventsMap, setGroupEventsMap] = useState({});

  const [pinInput, setPinInput] = useState('');
  const [isUnlocked, setIsUnlocked] = useState(!isTeacherMode);
  const [pinError, setPinError] = useState('');

  const [year, setYear] = useState(() => {
    const p = new URLSearchParams(window.location.search).get('year');
    return p || urlYear || String(new Date().getFullYear());
  });
  // ওপরের Session (urlYear) বদলালে নিচের সাল (Year) অটো-সিঙ্ক করা
  useEffect(() => {
    if (urlYear && urlYear !== 'Any Year') {
      setYear(String(urlYear));
    }
  }, [urlYear]);

  const [submittedEvents, setSubmittedEvents] = useState([]);

  const [eventName, setEventName] = useState('');
  const [group, setGroup] = useState('');
  const [eventDate, setEventDate] = useState(
    new Date().toISOString().split('T')[0]
  );

  // Firebase লাইভ ডেটা
  const [registrations, setRegistrations] = useState([]);
  const [liveExStudents, setLiveExStudents] = useState([]);
  const [resultsList, setResultsList] = useState([]);

  // সার্চ, Quick Bib ও মডাল স্টেট
  const [participantSearch, setParticipantSearch] = useState('');
  const [quickBibInput, setQuickBibInput] = useState('');
  const [editingDocId, setEditingDocId] = useState(null);
  const [showEditSearchModal, setShowEditSearchModal] = useState(false);
  const [editSearchQuery, setEditSearchQuery] = useState('');
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Spot Entry / ম্যানুয়াল মডাল
  const [showSpotModal, setShowSpotModal] = useState(false);
  const [spotPos, setSpotPos] = useState('1st');
  const [spotData, setSpotData] = useState({
    isExStudent: false,
    studentClass: 'V',
    section: 'A',
    rollNo: '',
    bibNo: '',
    admissionYear: '',
    name: '',
    found: false,
  });
  const [showSpotExSuggest, setShowSpotExSuggest] = useState(false);

  const [winners, setWinners] = useState({
    '1st': null,
    '2nd': null,
    '3rd': null,
  });

  const [saving, setSaving] = useState(false);
  // QR স্ক্যান মোডের জন্য স্টেট
  const [scanSelectedEvent, setScanSelectedEvent] = useState('');
  const [scanPosition, setScanPosition] = useState('1st');

  // URL বা স্ক্যান থেকে শুধু বিব নম্বরটি আলাদা করা
  const cleanScannedBib = useMemo(() => {
    if (!urlBib) return '';
    const raw = String(urlBib).trim();
    if (raw.includes('bib=')) {
      return (
        new URLSearchParams(raw.split('?')[1] || '').get('bib') || ''
      ).trim();
    }
    return raw;
  }, [urlBib]);

  // ওই বিব নম্বরের ছাত্রকে বর্তমান বছরের registrations থেকে খুঁজে বের করা
  const scannedParticipant = useMemo(() => {
    if (!cleanScannedBib || registrations.length === 0) return null;
    const targetYr = String(year || '').trim();
    const targetBib = cleanScannedBib.toLowerCase();

    return (
      registrations.find((r) => {
        const yearMatch = !r.year || String(r.year).trim() === targetYr;
        const bibMatch =
          String(r.bibNo || r.chestNo || '')
            .trim()
            .toLowerCase() === targetBib;
        return yearMatch && bibMatch;
      }) || null
    );
  }, [cleanScannedBib, registrations, year]);

  // ওই ছাত্রটি যে কয়টি ইভেন্টে নাম দিয়েছে তার তালিকা
  const scannedEvents = useMemo(() => {
    if (!scannedParticipant) return [];
    return Array.isArray(scannedParticipant.events)
      ? scannedParticipant.events
      : [];
  }, [scannedParticipant]);

  // QR স্ক্যান থেকে সরাসরি Position সেভ করার ফাংশন (আগের winners ঠিক রেখে)
  const handleQuickScanSubmit = async () => {
    if (!scannedParticipant || !scanSelectedEvent || !scanPosition) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      const grp = scannedParticipant.group || '';
      const docId = `${sanitizeId(year)}_${sanitizeId(
        scanSelectedEvent
      )}_${sanitizeId(grp)}`;
      const existingResult = resultsList.find((r) => r.id === docId);

      const posLabel =
        scanPosition === '1st'
          ? '1st Place'
          : scanPosition === '2nd'
          ? '2nd Place'
          : '3rd Place';

      const newWinner = {
        position: posLabel,
        name: (
          scannedParticipant.studentName ||
          scannedParticipant.name ||
          ''
        ).trim(),
        bibNo: String(
          scannedParticipant.bibNo || scannedParticipant.chestNo || ''
        ).trim(),
        isExStudent: Boolean(
          scannedParticipant.isExStudent ||
            scannedParticipant.studentType === 'ex'
        ),
        studentClass: scannedParticipant.studentClass || '',
        section: scannedParticipant.section || 'A',
        rollNo: String(
          scannedParticipant.rollNo || scannedParticipant.roll || ''
        ),
        admissionYear: String(scannedParticipant.admissionYear || ''),
        isSpotEntry: false,
      };
      // সরাসরি লাইভ resultsList থেকে year, eventName ও group মিলিয়ে আগের রেজাল্ট খোঁজা
      const matchedResult = resultsList.find(
        (r) =>
          String(r.year) === String(year) &&
          String(r.eventName || '')
            .trim()
            .toLowerCase() ===
            String(scanSelectedEvent || '')
              .trim()
              .toLowerCase() &&
          String(r.group || '')
            .trim()
            .toLowerCase() ===
            String(grp || '')
              .trim()
              .toLowerCase()
      );

      const existingPosWinner = Array.isArray(matchedResult?.winners)
        ? matchedResult.winners.find((w) =>
            String(w.position || '').startsWith(scanPosition.charAt(0))
          )
        : null;

      if (existingPosWinner) {
        const isSameStudent =
          String(existingPosWinner.bibNo || '').trim() === newWinner.bibNo;
        setStatusMsg({
          type: 'error',
          text: isSameStudent
            ? `এই ছাত্রকে (Bib #${newWinner.bibNo}) আগেই ${scanPosition} পজিশনে সেভ করা হয়েছে!`
            : `এই পজিশন (${scanPosition}) আগেই ${
                existingPosWinner.studentName || existingPosWinner.name || ''
              } (Bib #${existingPosWinner.bibNo})-কে দেওয়া হয়েছে!`,
        });
        setSaving(false);
        return;
      }

      // আগের রেজাল্টে অন্য কেউ অন্য পজিশনে থাকলে সেগুলো অক্ষত রেখে শুধু এই পজিশনটি আপডেট করা
      const prevWinners = Array.isArray(existingResult?.winners)
        ? existingResult.winners.filter(
            (w) =>
              !String(w.position || '').startsWith(scanPosition.charAt(0)) &&
              String(w.bibNo || '').trim() !== newWinner.bibNo
          )
        : [];

      const updatedWinners = [...prevWinners, newWinner].sort((a, b) =>
        String(a.position || '').localeCompare(String(b.position || ''))
      );

      const resultRef = doc(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        'sports_results',
        docId
      );
      // সরাসরি Firebase থেকে বর্তমান রেজাল্টটি পড়ে চেক করা (আগের কোড না সরিয়ে)
      const snap = await getDoc(resultRef);
      const currentWinners =
        snap.exists() && Array.isArray(snap.data().winners)
          ? snap.data().winners
          : [];

      const livePosWinner = currentWinners.find(
        (w) =>
          String(w.position || '').startsWith(scanPosition.charAt(0)) &&
          String(w.bibNo || '').trim() !== newWinner.bibNo
      );

      if (livePosWinner) {
        setStatusMsg({
          type: 'error',
          text: `এই পজিশন (${scanPosition}) আগেই ${
            livePosWinner.studentName || livePosWinner.name || ''
          } (Bib #${livePosWinner.bibNo})-কে দেওয়া হয়েছে!`,
        });
        setSaving(false);
        return;
      }

      await setDoc(
        resultRef,
        {
          year: String(year),
          eventName: scanSelectedEvent,
          group: grp,
          date: eventDate,
          winners: updatedWinners,
          approved: Boolean(settings.autoApprove),
          source: 'field_entry_qr',
          updatedAtMs: Date.now(),
          updatedAt: serverTimestamp(),
          createdAt: serverTimestamp(),
        },
        { merge: true }
      );

      setStatusMsg({
        type: 'success',
        text: `সেভ হয়েছে: ${scanSelectedEvent} (${grp}) — ${posLabel}`,
      });
      setSubmittedEvents((prev) =>
        prev.includes(scanSelectedEvent) ? prev : [...prev, scanSelectedEvent]
      );
    } catch (err) {
      console.error(err);
      setStatusMsg({
        type: 'error',
        text: 'সেভ করতে সমস্যা হয়েছে! ইন্টারনেট কানেকশন চেক করুন।',
      });
    } finally {
      setSaving(false);
    }
  };

  const [statusMsg, setStatusMsg] = useState(null);

  const isExGroupSelected = String(group || '')
    .toLowerCase()
    .includes('ex-student');
  // গ্রুপ অনুযায়ী ছাত্রের ক্লাস ঠিক আছে কি না তা যাচাই করা
  const isClassAllowedInGroup = (studentClass, targetGroup) => {
    const grp = String(targetGroup || '').toLowerCase();
    const cls = String(studentClass || '')
      .toUpperCase()
      .trim();

    if (!grp) return true;
    if (grp.includes('ex-student')) {
      return cls === 'EX-STUDENT' || cls.includes('EX');
    }

    // ক্লাস ৫ (Under-12 Boys/Girls (V))
    if (grp.includes('(v)') || grp.includes('under-12')) {
      return cls === 'V' || cls.startsWith('V-') || cls === '5';
    }
    // ক্লাস ৬-৭ (Under-14 (VI-VII))
    if (grp.includes('vi-vii') || grp.includes('under-14')) {
      return ['VI', 'VII', '6', '7'].some(
        (c) => cls === c || cls.startsWith(c + '-')
      );
    }
    // ক্লাস ৮-৯ (Under-17 (VIII-IX))
    if (grp.includes('viii-ix') || grp.includes('under-17')) {
      return ['VIII', 'IX', '8', '9'].some(
        (c) => cls === c || cls.startsWith(c + '-')
      );
    }
    // ক্লাস ১০-১২ (Under-19 (X(OLD)-XII))
    if (
      grp.includes('x(old)-xii') ||
      grp.includes('x-xii') ||
      grp.includes('under-19')
    ) {
      return ['X', 'XI', 'XII', '10', '11', '12'].some(
        (c) => cls === c || cls.startsWith(c + '-')
      );
    }

    return true;
  };
  // ক্লাস অনুযায়ী সঠিক সেকশন লিস্ট দেওয়া
  const getSectionsForClass = (cls) => {
    const c = String(cls || '')
      .toUpperCase()
      .trim();
    if (['V', 'VI', 'VII', 'VIII', 'IX'].includes(c)) {
      return ['A', 'B'];
    }
    if (c === 'X') {
      return ['A', 'OLD A']; // ২০২৭-এর পুরোনো X-এর জন্য OLD A
    }
    if (['XI', 'XII'].includes(c)) {
      return ['A'];
    }
    return ['A', 'B'];
  };
  // গ্রুপ অনুযায়ী Spot Entry-র ডিফল্ট ক্লাস ঠিক করা
  const getDefaultClassForGroup = (grp) => {
    const g = String(grp || '').toLowerCase();
    if (g.includes('under-12') || g.includes('(v)')) return 'V';
    if (g.includes('under-14') || g.includes('vi-vii')) return 'VI';
    if (g.includes('under-17') || g.includes('viii-x(new)')) return 'VIII';
    if (
      g.includes('under-19') ||
      g.includes('x(old)-xii') ||
      g.includes('x-xii')
    )
      return 'X';
    return 'V';
  };

  // ১. সেটিংস লাইভ লোড (sports_settings/config)
  useEffect(() => {
    if (!db || !appId) return;
    const unsub = onSnapshot(
      doc(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        'sports_settings',
        'config'
      ),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setSettings((prev) => ({ ...prev, ...data }));
          if (data.eventDate) {
            setEventDate(data.eventDate);
          }
        }
      },
      () => {}
    );
    return () => unsub();
  }, [db, appId]);

  // গ্রুপ অনুযায়ী নির্দিষ্ট খেলাগুলো লাইভ লোড (sports_settings/groupEvents)
  useEffect(() => {
    if (!db || !appId) return;
    const unsubGroupEvents = onSnapshot(
      doc(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        'sports_settings',
        'groupEvents'
      ),
      (snap) => {
        if (snap.exists()) {
          setGroupEventsMap(snap.data() || {});
        }
      },
      () => {}
    );
    return () => unsubGroupEvents();
  }, [db, appId]);

  // ২. SportsRegistration-এর গ্রুপ ও ইভেন্ট লিস্ট লাইভ সিঙ্ক (sports_config/lists)
  useEffect(() => {
    if (!db || !appId) return;
    const unsub = onSnapshot(
      doc(db, 'artifacts', appId, 'public', 'data', 'sports_config', 'lists'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setSettings((prev) => ({
            ...prev,
            groups:
              Array.isArray(data.groups) && data.groups.length > 0
                ? data.groups
                : prev.groups,
            events:
              Array.isArray(data.events) && data.events.length > 0
                ? data.events
                : prev.events,
          }));
        }
      },
      () => {}
    );
    return () => unsub();
  }, [db, appId]);

  // ৩. রেজিস্ট্রেশন লাইভ লোড
  useEffect(() => {
    if (!db || !appId) return;
    const unsub = onSnapshot(
      baseCol('sports_participants'),
      (snap) => {
        setRegistrations(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      () => {}
    );
    return () => unsub();
  }, [db, appId]);

  // ৪. Ex-Students লাইভ লোড
  useEffect(() => {
    if (!db || !appId) return;
    const unsub = onSnapshot(
      baseCol('exStudents'),
      (snap) => {
        setLiveExStudents(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      () => {}
    );
    return () => unsub();
  }, [db, appId]);

  // ৫. রেজাল্ট লাইভ লোড
  useEffect(() => {
    if (!db || !appId) return;
    const unsub = onSnapshot(
      baseCol('sports_results'),
      (snap) => {
        setResultsList(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      () => {}
    );
    return () => unsub();
  }, [db, appId]);

  const activeExStudents =
    Array.isArray(exStudents) && exStudents.length > 0
      ? exStudents
      : liveExStudents;

  const groups =
    Array.isArray(settings.groups) && settings.groups.length > 0
      ? settings.groups
      : DEFAULT_GROUPS;
  const EVENT_OPTIONS =
    Array.isArray(settings.events) && settings.events.length > 0
      ? settings.events
      : DEFAULT_EVENTS;
  // নির্বাচিত গ্রুপ অনুযায়ী প্রথমে Settings (groupEvents), না থাকলে Registration বা সব ইভেন্ট দেখানো
  const filteredEventsByGroup = useMemo(() => {
    if (!group) return EVENT_OPTIONS;

    // ১. প্রথমেই SportsSettings-এর নির্দিষ্ট groupEvents থেকে খেলা নেওয়া
    const mappedEvents = groupEventsMap[group];
    if (Array.isArray(mappedEvents) && mappedEvents.length > 0) {
      return mappedEvents;
    }

    // ২. যদি settings-এ ওই গ্রুপের খেলা সেট করা না থাকে, তবে registrations থেকে খোঁজা
    const targetYr = String(year || '').trim();
    const targetGrp = String(group || '')
      .trim()
      .toLowerCase();
    const evSet = new Set();

    registrations.forEach((r) => {
      const sameYr = !r.year || String(r.year).trim() === targetYr;
      const sameGrp =
        String(r.group || '')
          .trim()
          .toLowerCase() === targetGrp;
      if (sameYr && sameGrp && Array.isArray(r.events)) {
        r.events.forEach((ev) => {
          if (ev) evSet.add(ev.trim());
        });
      }
    });

    // ৩. কোথাও না পাওয়া গেলে সব ইভেন্ট (EVENT_OPTIONS) দেখাবে
    return evSet.size > 0 ? Array.from(evSet).sort() : EVENT_OPTIONS;
  }, [group, year, registrations, groupEventsMap, EVENT_OPTIONS]);

  // নির্বাচিত ইভেন্ট ও গ্রুপের সব রেজিস্টার্ড তালিকা (Quick Bib-এর জন্য)
  const eventParticipants = useMemo(() => {
    if (!eventName) return [];
    const targetEv = String(eventName).trim().toLowerCase();
    const targetGrp = String(group || '')
      .trim()
      .toLowerCase();
    const targetYr = String(year || '').trim();

    return registrations
      .filter((r) => {
        const yearMatch = !r.year || String(r.year).trim() === targetYr;
        const groupMatch =
          !targetGrp ||
          String(r.group || '')
            .trim()
            .toLowerCase() === targetGrp;
        const eventsList = Array.isArray(r.events) ? r.events : [];
        const eventMatch = eventsList.some(
          (ev) => String(ev).trim().toLowerCase() === targetEv
        );
        return yearMatch && groupMatch && eventMatch;
      })
      .sort((a, b) =>
        String(a.bibNo || a.chestNo || a.studentName || '').localeCompare(
          String(b.bibNo || b.chestNo || b.studentName || ''),
          undefined,
          { numeric: true }
        )
      );
  }, [registrations, year, group, eventName]);

  // সার্চ ফিল্টার করা তালিকা (নিচের লম্বা তালিকার জন্য)
  const matchedParticipants = useMemo(() => {
    const q = participantSearch.trim().toLowerCase();
    if (!q) return eventParticipants;
    return eventParticipants.filter((r) => {
      const nm = String(r.studentName || r.name || '').toLowerCase();
      const bib = String(r.bibNo || r.chestNo || '').toLowerCase();
      const roll = String(r.rollNo || r.roll || '').toLowerCase();
      return nm.includes(q) || bib.includes(q) || roll === q;
    });
  }, [eventParticipants, participantSearch]);

  // Strict Bib Match: শুধু bibNo/chestNo দিয়েই মিল খুঁজবে, রোল নম্বর দিয়ে নয়
  const quickBibMatch = useMemo(() => {
    const targetBib = String(quickBibInput || '')
      .trim()
      .toLowerCase();
    if (!targetBib || !eventName) return null;
    return (
      eventParticipants.find(
        (r) =>
          String(r.bibNo || r.chestNo || '')
            .trim()
            .toLowerCase() === targetBib
      ) || null
    );
  }, [quickBibInput, eventName, eventParticipants]);

  // রিসেন্ট রেজাল্ট তালিকা (নতুনগুলো ওপরে)
  const sortedResults = useMemo(() => {
    const targetYr = String(year || '').trim();
    return resultsList
      .filter((r) => {
        const yearMatch = !r.year || String(r.year).trim() === targetYr;
        const dateMatch = !eventDate || r.date === eventDate;
        return yearMatch && dateMatch;
      })
      .sort((a, b) => {
        const timeA =
          a.updatedAtMs ||
          a.updatedAt?.toMillis?.() ||
          a.createdAt?.toMillis?.() ||
          0;
        const timeB =
          b.updatedAtMs ||
          b.updatedAt?.toMillis?.() ||
          b.createdAt?.toMillis?.() ||
          0;
        return timeB - timeA;
      });
  }, [resultsList, year, eventDate]);

  const filteredEditResults = useMemo(() => {
    const q = editSearchQuery.trim().toLowerCase();
    if (!q) return sortedResults.slice(0, 15);
    return sortedResults.filter((r) => {
      const evMatch = String(r.eventName || '')
        .toLowerCase()
        .includes(q);
      const grpMatch = String(r.group || '')
        .toLowerCase()
        .includes(q);
      const winnerMatch =
        Array.isArray(r.winners) &&
        r.winners.some((w) =>
          String(w.name || '')
            .toLowerCase()
            .includes(q)
        );
      return evMatch || grpMatch || winnerMatch;
    });
  }, [sortedResults, editSearchQuery]);

  // Ex-Student সাজেশন ফিল্টার (Spot Entry-র জন্য)
  const spotExSuggestions = useMemo(() => {
    if (!spotData.isExStudent) return [];
    const q = String(spotData.name || '')
      .trim()
      .toLowerCase();
    if (q.length < 2) return [];
    return activeExStudents
      .filter((ex) =>
        String(ex.exName || ex.name || ex.studentName || '')
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 6);
  }, [activeExStudents, spotData.isExStudent, spotData.name]);

  const hasAnyWinner = Boolean(
    winners['1st'] || winners['2nd'] || winners['3rd']
  );
  // চেক করা: এই বছর + ইভেন্ট + গ্রুপের রেজাল্ট আগে থেকেই সেভ করা আছে কি না
  const existingResultForSelection = useMemo(() => {
    if (!eventName || !group) return null;
    const targetYr = String(year || '').trim();
    const targetEv = String(eventName).trim().toLowerCase();
    const targetGrp = String(group).trim().toLowerCase();

    return (
      resultsList.find(
        (r) =>
          (!r.year || String(r.year).trim() === targetYr) &&
          String(r.eventName || '')
            .trim()
            .toLowerCase() === targetEv &&
          String(r.group || '')
            .trim()
            .toLowerCase() === targetGrp &&
          Array.isArray(r.winners) &&
          r.winners.length > 0
      ) || null
    );
  }, [resultsList, year, eventName, group]);

  // যদি আগে থেকেই রেজাল্ট থাকে এবং Edit Mode না হয়, তবে নতুন এন্ট্রি LOCK থাকবে
  const isEventAlreadyLocked = Boolean(
    existingResultForSelection && !editingDocId
  );

  // রেজাল্ট ডিলিট করার ফাংশন
  const handleDeleteResult = async (res) => {
    if (
      !window.confirm(
        `"${res.eventName} (${res.group})"-এর রেজাল্টটি মুছে ফেলতে চান?`
      )
    ) {
      return;
    }
    try {
      await deleteDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'sports_results', res.id)
      );
      if (editingDocId === res.id) {
        setEditingDocId(null);
        setWinners({ '1st': null, '2nd': null, '3rd': null });
      }
      setStatusMsg({
        type: 'success',
        text: `ডিলিট হয়েছে: ${res.eventName} (${res.group})`,
      });
    } catch (err) {
      console.error(err);
      setStatusMsg({
        type: 'error',
        text: 'ডিলিট করতে সমস্যা হয়েছে!',
      });
    }
  };

  // ভুল করে ইভেন্ট/গ্রুপ বদলালে সতর্কবার্তা
  const handleEventChange = (nextEvent) => {
    if (
      hasAnyWinner &&
      !editingDocId &&
      !window.confirm(
        'আপনি ইতিমধ্যেই বিজয়ী নির্বাচন করেছেন। ইভেন্ট বদলালে বর্তমান সিলেকশন মুছে যাবে—চালিয়ে যেতে চান?'
      )
    ) {
      return;
    }
    setEventName(nextEvent);
    setWinners({ '1st': null, '2nd': null, '3rd': null });
    setEditingDocId(null);
    setParticipantSearch('');
    setQuickBibInput('');
  };

  const handleGroupChange = (nextGroup) => {
    if (
      hasAnyWinner &&
      !editingDocId &&
      !window.confirm(
        'আপনি ইতিমধ্যেই বিজয়ী নির্বাচন করেছেন। গ্রুপ বদলালে বর্তমান সিলেকশন মুছে যাবে—চালিয়ে যেতে চান?'
      )
    ) {
      return;
    }
    setGroup(nextGroup);
    setWinners({ '1st': null, '2nd': null, '3rd': null });
    setEditingDocId(null);
    setParticipantSearch('');
    setQuickBibInput('');
  };

  const handleUnlock = (e) => {
    e.preventDefault();
    if (!settings.fieldEntryEnabled) {
      setPinError('মাঠ থেকে ফলাফল এন্ট্রি এখন বন্ধ (OFF) আছে।');
      return;
    }
    if (pinInput.trim() === String(settings.fieldPin || '2026')) {
      setIsUnlocked(true);
      setPinError('');
    } else {
      setPinError('ভুল PIN! সঠিক ৪ সংখ্যার PIN দিন।');
    }
  };

  const openSpotModal = () => {
    setSpotPos(!winners['1st'] ? '1st' : !winners['2nd'] ? '2nd' : '3rd');
    const defaultCls = getDefaultClassForGroup(group);
    const defaultSec =
      defaultCls === 'X' &&
      String(group || '')
        .toLowerCase()
        .includes('old')
        ? 'OLD A'
        : getSectionsForClass(defaultCls)[0] || 'A';

    setSpotData({
      isExStudent: isExGroupSelected,
      studentClass: defaultCls,
      section: defaultSec,
      rollNo: '',
      bibNo: '',
      admissionYear: '',
      name: '',
      found: false,
    });
    setShowSpotExSuggest(false);
    setShowSpotModal(true);
  };

  // একই ব্যক্তি কি না তা regId অথবা (bibNo / নাম) দিয়ে চেক করা
  const isSameParticipant = (winnerObj, reg) => {
    if (!winnerObj || !reg) return false;
    if (winnerObj.regId && winnerObj.regId === reg.id) return true;

    const wBib = String(winnerObj.bibNo || '')
      .trim()
      .toLowerCase();
    const rBib = String(reg.bibNo || reg.chestNo || '')
      .trim()
      .toLowerCase();
    if (wBib && rBib && wBib === rBib) return true;

    const wName = String(winnerObj.name || '')
      .trim()
      .toLowerCase();
    const rName = String(reg.studentName || reg.name || '')
      .trim()
      .toLowerCase();
    return Boolean(wName && rName && wName === rName);
  };

  const getAssignedPos = (regId) => {
    const reg = eventParticipants.find((r) => r.id === regId);
    for (const pos of ['1st', '2nd', '3rd']) {
      if (winners[pos]?.regId === regId) return pos;
      if (reg && isSameParticipant(winners[pos], reg)) return pos;
    }
    return null;
  };

  // ক্লিক করে পজিশন বসানো বা Toggle (বাতিল/বদল) করা
  const toggleWinnerFromReg = (pos, reg) => {
    const currentPos = getAssignedPos(reg.id);
    const isEx =
      Boolean(reg.isExStudent) ||
      reg.studentType === 'ex' ||
      String(reg.studentClass || '').toLowerCase() === 'ex-student';

    const winnerObj = {
      regId: reg.id,
      name: reg.studentName || reg.name || '',
      bibNo: String(reg.bibNo || reg.chestNo || ''),
      isExStudent: isEx,
      studentClass: isEx ? 'Ex-Student' : reg.studentClass || '',
      section: isEx ? '' : reg.section || 'A',
      rollNo: isEx ? '' : String(reg.rollNo || reg.roll || ''),
      admissionYear: isEx
        ? String(reg.admissionYear || reg.passingYear || reg.batch || '')
        : '',
      isSpotEntry: false,
    };

    setWinners((prev) => {
      const next = { ...prev };
      const existingPos = ['1st', '2nd', '3rd'].find((p) =>
        isSameParticipant(prev[p], reg)
      );

      // একই পজিশনে আবার ক্লিক করলে বাতিল হবে
      if (existingPos === pos) {
        next[pos] = null;
        return next;
      }

      // অন্য পজিশনে আগে থেকে থাকলে সেটা মুছে নতুন পজিশনে বসবে
      ['1st', '2nd', '3rd'].forEach((p) => {
        if (isSameParticipant(next[p], reg)) {
          next[p] = null;
        }
      });

      next[pos] = winnerObj;
      return next;
    });
  };

  // Spot Entry ইনপুট আপডেট ও ছাত্র অটো-ফেচ
  const updateSpotField = (field, value) => {
    setSpotData((prev) => {
      const updated = { ...prev, [field]: value };

      // ক্লাস বদলালে সেকশনটি ওই ক্লাসের প্রথম বৈধ সেকশনে রিসেট করা
      if (field === 'studentClass') {
        const validSecs = getSectionsForClass(value);
        if (!validSecs.includes(updated.section)) {
          updated.section = validSecs[0] || 'A';
        }
      }

      if (!updated.isExStudent) {
        const cls = String(updated.studentClass || '')
          .trim()
          .toLowerCase();
        const sec = String(updated.section || 'A')
          .trim()
          .toLowerCase();
        const roll = String(updated.rollNo || '').trim();
        const targetYr = String(year || '').trim();

        if (cls && roll) {
          const match = students.find((s) => {
            const sCls = String(s.studentClass || s.class || '')
              .trim()
              .toLowerCase();
            const sSec = String(s.section || s.sec || 'A')
              .trim()
              .toLowerCase();
            const sRoll = String(s.rollNo || s.roll || '').trim();
            const sSess = String(s.session || s.year || '').trim();

            // সেশন ম্যাচিং: 2027-এ খুঁজলে 2026 ও 2026-2027-কেও গ্রহণ করবে
            const isSessionMatch =
              !sSess ||
              sSess.includes(targetYr) ||
              (targetYr === '2027' && sSess === '2026');

            // পুরোনো X-এর ক্ষেত্রে 'old a' / 'a' ম্যাচিং
            const isSecMatch =
              sSec === sec ||
              (cls === 'x' && sec === 'old a' && sSec.includes('old'));

            return (
              sCls === cls && isSecMatch && sRoll === roll && isSessionMatch
            );
          });

          if (match) {
            updated.name =
              match.name || match.studentName || match.fullName || '';
            updated.found = true;
          } else {
            updated.found = false;
          }
        }
      }
      return updated;
    });
  };

  const applySpotEntry = (e) => {
    e.preventDefault();
    if (!spotData.name.trim()) {
      alert('ছাত্র/ছাত্রীর নাম লিখুন বা রোল দিয়ে অটো-ফেচ করুন।');
      return;
    }

    const spotObj = {
      regId: `spot_${sanitizeId(spotData.name)}_${sanitizeId(spotData.rollNo)}`,
      name: spotData.name.trim(),
      bibNo: spotData.bibNo.trim(),
      isExStudent: Boolean(spotData.isExStudent),
      studentClass: spotData.isExStudent ? 'Ex-Student' : spotData.studentClass,
      section: spotData.isExStudent ? '' : spotData.section || 'A',
      rollNo: spotData.isExStudent ? '' : String(spotData.rollNo || ''),
      admissionYear: spotData.isExStudent
        ? String(spotData.admissionYear || '')
        : '',
      isSpotEntry: true,
    };
    if (
      !spotData.isExStudent &&
      !isClassAllowedInGroup(spotData.studentClass, group)
    ) {
      setStatusMsg({
        type: 'error',
        text: `ভুল গ্রুপ! ক্লাস ${spotData.studentClass}-এর ছাত্রকে "${group}" গ্রুপে এন্ট্রি করা যাবে না!`,
      });
      return;
    }
    // Sports Registration অনুযায়ী Boys / Girls গ্রুপ ক্রস-চেক (শুধু Spot Entry-র জন্য)
    if (!spotData.isExStudent && spotData.name.trim()) {
      const targetName = spotData.name.trim().toLowerCase();
      const targetCls = String(spotData.studentClass || '')
        .trim()
        .toLowerCase();
      const targetRoll = String(spotData.rollNo || '').trim();
      const grpLower = String(group || '').toLowerCase();
      const isBoysGrp = grpLower.includes('boys');
      const isGirlsGrp = grpLower.includes('girls');

      const regMatch = registrations.find((r) => {
        const rName = String(r.name || r.studentName || '')
          .trim()
          .toLowerCase();
        const rCls = String(r.studentClass || r.class || '')
          .trim()
          .toLowerCase();
        const rRoll = String(r.rollNo || r.roll || '').trim();
        return (
          (targetRoll && rCls === targetCls && rRoll === targetRoll) ||
          (rName && rName === targetName)
        );
      });

      if (regMatch) {
        const rGen = String(
          regMatch.gender || regMatch.sex || ''
        ).toLowerCase();
        const rGrp = String(regMatch.group || '').toLowerCase();
        const regIsBoy =
          rGen.startsWith('m') || rGen.includes('boy') || rGrp.includes('boys');
        const regIsGirl =
          rGen.startsWith('f') ||
          rGen.includes('girl') ||
          rGrp.includes('girls');

        if ((isBoysGrp && regIsGirl) || (isGirlsGrp && regIsBoy)) {
          setStatusMsg({
            type: 'error',
            text: `ভুল গ্রুপ! "${spotData.name}" আগেই ${
              regIsBoy ? 'Boys' : 'Girls'
            } হিসেবে রেজিস্টার্ড আছে।`,
          });
          return;
        }
      }
    }

    setWinners((prev) => ({ ...prev, [spotPos]: spotObj }));
    setShowSpotModal(false);
  };

  // পুরনো রেজাল্ট Edit করার জন্য লোড করা
  const loadResultForEdit = (res) => {
    setEditingDocId(res.id);
    if (res.year) setYear(String(res.year));
    if (res.eventName) setEventName(res.eventName);
    if (res.group) setGroup(res.group);
    if (res.date) setEventDate(res.date);

    const nextWinners = { '1st': null, '2nd': null, '3rd': null };
    if (Array.isArray(res.winners)) {
      res.winners.forEach((w) => {
        const key = String(w.position || '').startsWith('1')
          ? '1st'
          : String(w.position || '').startsWith('2')
          ? '2nd'
          : String(w.position || '').startsWith('3')
          ? '3rd'
          : null;
        if (key) {
          nextWinners[key] = {
            regId: w.regId || `edit_${key}_${sanitizeId(w.name)}`,
            name: w.name || '',
            bibNo: w.bibNo || '',
            isExStudent: Boolean(w.isExStudent),
            studentClass: w.isExStudent ? 'Ex-Student' : w.studentClass || '',
            section: w.isExStudent ? '' : w.section || 'A',
            rollNo: w.isExStudent ? '' : String(w.rollNo || ''),
            admissionYear: w.isExStudent ? String(w.admissionYear || '') : '',
            isSpotEntry: Boolean(w.isSpotEntry),
          };
        }
      });
    }
    setWinners(nextWinners);
    setShowEditSearchModal(false);
    setEditSearchQuery('');
    setStatusMsg({
      type: 'success',
      text: `Edit Mode: ${res.eventName} (${res.group})`,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Save কনফার্মেশন ও ডেটাবেস সেভ (Spot Entry অটো-সিঙ্কসহ)
  const confirmAndSave = async () => {
    setShowConfirmModal(false);
    if (!eventName || !group) {
      setStatusMsg({
        type: 'error',
        text: 'অনুগ্রহ করে ইভেন্ট এবং গ্রুপ—দুটোই নির্বাচন করুন!',
      });
      return;
    }
    setSaving(true);
    setStatusMsg(null);

    const entries = ['1st', '2nd', '3rd']
      .filter((pos) => winners[pos])
      .map((pos) => {
        const w = winners[pos];
        return {
          position:
            pos === '1st'
              ? '1st Place'
              : pos === '2nd'
              ? '2nd Place'
              : '3rd Place',
          name: w.name.trim(),
          bibNo: w.bibNo || '',
          isExStudent: Boolean(w.isExStudent),
          studentClass: w.isExStudent ? 'Ex-Student' : w.studentClass,
          section: w.isExStudent ? '' : w.section || 'A',
          rollNo: w.isExStudent ? '' : String(w.rollNo || ''),
          admissionYear: w.isExStudent ? String(w.admissionYear || '') : '',
          isSpotEntry: Boolean(w.isSpotEntry),
        };
      });

    try {
      const docId =
        editingDocId ||
        `${sanitizeId(year)}_${sanitizeId(eventName)}_${sanitizeId(group)}`;
      const resultRef = doc(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        'sports_results',
        docId
      );

      await setDoc(
        resultRef,
        {
          year: String(year),
          eventName: eventName.trim(),
          group,
          date: eventDate,
          winners: entries,
          approved: Boolean(settings.autoApprove),
          source: 'field_entry',
          updatedAtMs: Date.now(),
          updatedAt: serverTimestamp(),
          createdAt: serverTimestamp(),
        },
        { merge: true }
      );

      // যদি কোনো বিজয়ী Spot Entry হয়, তাকে অটোমেটিক sports_participants-এও যুক্ত করে দেওয়া
      for (const entry of entries) {
        if (entry.isSpotEntry) {
          const sId = `${sanitizeId(entry.studentClass)}_${sanitizeId(
            entry.section
          )}_${sanitizeId(entry.rollNo || entry.name)}`;
          const regDocId = `${sanitizeId(year)}_${sId}`;
          const regRef = doc(
            db,
            'artifacts',
            appId,
            'public',
            'data',
            'sports_participants',
            regDocId
          );
          const existing = registrations.find((r) => r.id === regDocId);
          const prevEvents = Array.isArray(existing?.events)
            ? existing.events
            : [];
          const mergedEvents = prevEvents.includes(eventName)
            ? prevEvents
            : [...prevEvents, eventName];

          await setDoc(
            regRef,
            {
              year: String(year),
              studentRefId: sId,
              studentType: entry.isExStudent ? 'ex' : 'current',
              studentName: entry.name,
              studentClass: entry.studentClass,
              section: entry.section,
              roll: entry.rollNo,
              rollNo: entry.rollNo,
              group,
              events: mergedEvents,
              bibNo: entry.bibNo || existing?.bibNo || '',
              spotEntry: true,
              updatedAt: new Date().toISOString(),
            },
            { merge: true }
          );
        }
      }

      setStatusMsg({
        type: 'success',
        text: editingDocId
          ? `আপডেট হয়েছে: ${eventName} (${group})`
          : `সফলভাবে সেভ হয়েছে: ${eventName} (${group})`,
      });
      setEditingDocId(null);
      setWinners({ '1st': null, '2nd': null, '3rd': null });
      setParticipantSearch('');
      setQuickBibInput('');
      setEventName(''); // <-- এই লাইনটি ইভেন্ট ফাঁকা করে অংশগ্রহণকারীদের তালিকা সরিয়ে দেবে
      setGroup('');
    } catch (err) {
      console.error(err);
      setStatusMsg({
        type: 'error',
        text: 'সেভ করতে সমস্যা হয়েছে! ইন্টারনেট কানেকশন চেক করুন।',
      });
    } finally {
      setSaving(false);
    }
  };

  if (!isUnlocked) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4 bg-slate-50">
        <div className="w-full max-w-sm bg-white rounded-2xl shadow-lg border border-slate-200 p-6 text-center">
          <div className="w-14 h-14 mx-auto rounded-full bg-[#0F294A] text-[#C9A24B] flex items-center justify-center mb-4">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-[#0F294A]">
            Sports Field Entry
          </h2>
          <p className="text-xs text-slate-500 mt-1 mb-5">
            মাঠ থেকে সরাসরি ফলাফল এন্ট্রির জন্য ৪ সংখ্যার PIN দিন
          </p>

          <form onSubmit={handleUnlock} className="space-y-3">
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="4 সংখ্যার PIN লিখুন"
              className="w-full text-center text-2xl tracking-[0.4em] font-bold border-2 border-slate-300 focus:border-[#0F294A] rounded-xl py-3 outline-none placeholder:text-base placeholder:tracking-normal placeholder:font-medium"
            />
            {pinError && (
              <p className="text-xs text-red-600 font-medium">{pinError}</p>
            )}
            <button
              type="submit"
              className="w-full bg-[#0F294A] hover:bg-[#1a3e6e] text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Unlock className="w-4 h-4" />
              Unlock Form
            </button>
            {/* {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="w-full text-xs text-slate-500 hover:text-slate-800 py-2 cursor-pointer"
              >
                ← মূল পোর্টালে ফিরে যান
              </button>
            )} */}
          </form>
        </div>
      </div>
    );
  }

  // QR বিব স্ক্যান করলে শুধুমাত্র এই সহজ ফরমটিই দেখাবে
  if (cleanScannedBib) {
    return (
      <div className="max-w-md mx-auto p-4 bg-slate-50 min-h-screen space-y-4">
        <div className="bg-[#0F294A] text-white rounded-2xl p-4 text-center shadow">
          <h2 className="font-bold text-lg">Sports Field Entry (QR)</h2>
          <p className="text-xs text-slate-200">
            Senpara Radharani High School (H.S.)
          </p>
        </div>

        {statusMsg && (
          <div
            className={`p-3 rounded-xl text-sm font-medium border ${
              statusMsg.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-red-50 text-red-700 border-red-200'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        {!scannedParticipant ? (
          <div className="bg-white rounded-2xl p-6 text-center shadow border text-sm text-slate-600">
            Bib নং <strong>#{cleanScannedBib}</strong> ({year})-এর কোনো
            রেজিস্ট্রেশন পাওয়া যায়নি।
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-4 shadow border space-y-4">
            {/* ছাত্রের ডিটেইলস */}
            <div className="bg-slate-50 rounded-xl p-3 border text-sm space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-base text-[#0F294A]">
                  {scannedParticipant.studentName || scannedParticipant.name}
                </span>
                <span className="px-2.5 py-0.5 rounded-lg bg-[#0F294A] text-white text-xs font-bold">
                  Bib #{scannedParticipant.bibNo || scannedParticipant.chestNo}
                </span>
              </div>
              <p className="text-slate-600 text-xs">
                ক্লাস: <strong>{scannedParticipant.studentClass || '-'}</strong>{' '}
                | সেকশন: <strong>{scannedParticipant.section || 'A'}</strong> |
                রোল:{' '}
                <strong>
                  {scannedParticipant.rollNo || scannedParticipant.roll || '-'}
                </strong>
              </p>
              <p className="text-slate-600 text-xs">
                গ্রুপ: <strong>{scannedParticipant.group || '-'}</strong>
              </p>
            </div>

            {/* ইভেন্ট সিলেক্ট (৩টি খেলা থাকলেও সবকটি আলাদা বাটনে দেখাবে) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                ১. ইভেন্ট / খেলা সিলেক্ট করুন ({scannedEvents.length}টি):
              </label>
              <div className="flex flex-col gap-2">
                {scannedEvents.map((ev) => (
                  <button
                    key={ev}
                    type="button"
                    onClick={() => setScanSelectedEvent(ev)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl border text-sm font-semibold transition ${
                      scanSelectedEvent === ev
                        ? 'bg-orange-500 text-white border-orange-600 shadow'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {ev}
                  </button>
                ))}
              </div>
            </div>

            {/* Position সিলেক্ট */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                ২. Position দিন:
              </label>
              <div className="grid grid-cols-3 gap-2">
                {['1st', '2nd', '3rd'].map((pos) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => setScanPosition(pos)}
                    className={`py-2.5 rounded-xl text-sm font-bold border transition ${
                      scanPosition === pos
                        ? 'bg-emerald-600 text-white border-emerald-700 shadow'
                        : 'bg-slate-100 text-slate-700 border-slate-300'
                    }`}
                  >
                    {pos}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={
                !scanSelectedEvent ||
                saving ||
                submittedEvents.includes(scanSelectedEvent)
              }
              onClick={handleQuickScanSubmit}
              className={`w-full py-3 text-white font-bold rounded-xl disabled:opacity-50 ${
                submittedEvents.includes(scanSelectedEvent)
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-[#0F294A]'
              }`}
            >
              {submittedEvents.includes(scanSelectedEvent)
                ? 'সাবমিট করা হয়েছে (Locked)'
                : saving
                ? 'সেভ হচ্ছে...'
                : 'সাবমিট করুন'}
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 bg-slate-50 min-h-screen pb-16">
      {/* হেডার */}
      <div className="bg-orange-500 text-white rounded-2xl p-3.5 sm:p-4 mb-4 flex flex-wrap items-center justify-between gap-2 shadow-md border border-[#C9A24B]/40">
        <div className="flex items-center gap-2.5 min-w-0">
          {!isTeacherMode && onBack && (
            <button
              type="button"
              onClick={onBack}
              className="px-2.5 py-1.5 bg-white/15 hover:bg-white/25 text-white border border-white/25 rounded-lg text-xl font-semibold cursor-pointer shrink-0"
            >
              ← Back
            </button>
          )}
          <div className="w-9 h-9 rounded-xl bg-white/20 border border-white/40 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-xl sm:text-2xl tracking-wide leading-tight text-white truncate">
              Field Result Entry
            </h1>
            <p className="text-bold text-orange-50 truncate">
              Senpara Radharani High School (H.S.)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowEditSearchModal(true)}
            className="flex items-center gap-1 px-2.5 py-1.5 bg-white text-orange-700 hover:bg-orange-50 rounded-xl text-xs font-bold shadow-sm cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            খুঁজুন / Edit
          </button>
          <button
            type="button"
            onClick={() => setIsUnlocked(false)}
            className="flex items-center gap-1 px-2.5 py-1.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl text-xs font-semibold cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5 text-[#C9A24B]" />
            Lock
          </button>
          {!isTeacherMode && (
            <button
              type="button"
              onClick={() => {
                const shareUrl = `${window.location.origin}/?mode=sports_field`;
                const msg = `সেনপাড়া রাধারানী হাই স্কুল - Sports Field Entry Link:\n${shareUrl}`;
                window.open(
                  `https://wa.me/?text=${encodeURIComponent(msg)}`,
                  '_blank'
                );
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white border border-white/25 rounded-xl text-xs font-semibold transition cursor-pointer shrink-0"
            >
              Share on WhatsApp
            </button>
          )}
        </div>
      </div>

      {statusMsg && (
        <div
          className={`mb-3 p-3 rounded-xl flex items-center gap-2 text-xs sm:text-sm font-medium ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* ১. ইভেন্ট ও গ্রুপ নির্বাচন */}
      <div className="bg-white rounded-2xl p-3.5 shadow-sm border border-slate-200 mb-3 space-y-2.5">
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              সাল (Year)
            </label>
            <input
              type="number"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm outline-none focus:border-[#0F294A]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              তারিখ (Date)
            </label>
            <input
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm outline-none focus:border-[#0F294A]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {/* ১. গ্রুপ / বিভাগ (এটি এখন ওপরে) */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              গ্রুপ / বিভাগ
            </label>
            <select
              value={group}
              onChange={(e) => {
                handleGroupChange(e.target.value);
                setEventName(''); // গ্রুপ বদলালে আগের খেলাটি ফাঁকা হয়ে যাবে
              }}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-sm bg-white"
            >
              <option value="">-- প্রথমে গ্রুপ নির্বাচন করুন --</option>
              {groups.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          {/* ২. ইভেন্ট / খেলার নাম (গ্রুপ না দিলে disabled থাকবে) */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              ইভেন্ট / খেলার নাম
            </label>
            <select
              value={eventName}
              disabled={!group}
              onChange={(e) => handleEventChange(e.target.value)}
              className={`w-full border rounded-lg px-2.5 py-2 text-sm ${
                !group
                  ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-white border-slate-300 text-slate-800'
              }`}
            >
              <option value="">
                {!group
                  ? '-- আগে গ্রুপ নির্বাচন করুন --'
                  : '-- ইভেন্ট নির্বাচন করুন --'}
              </option>
              {filteredEventsByGroup.map((ev) => (
                <option key={ev} value={ev}>
                  {ev}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* ২. Sticky Selected Winners Bar */}
      {eventName && (
        <div className="z-30 bg-blue-50 text-slate-800 rounded-2xl p-3.5 sm:p-4 shadow-md mb-3 space-y-2.5 border-2 border-blue-400">
          {isEventAlreadyLocked && (
            <div className="bg-red-50 border border-red-300 text-red-700 rounded-xl px-3 py-2 text-xs font-bold flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              এই খেলার রেজাল্ট ইতিমধ্যেই সেভ করা হয়ে গেছে (Locked)!
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <span className="text-sm sm:text-base font-bold text-[#0F294A] truncate">
              {eventName} • {group}
            </span>
            {editingDocId && (
              <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500 text-black font-bold">
                Edit Mode
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3 text-xs sm:text-sm">
            {[
              { key: '1st', label: '🥇 1st' },
              { key: '2nd', label: '🥈 2nd' },
              { key: '3rd', label: '🥉 3rd' },
            ].map(({ key, label }) => {
              const w = winners[key];
              return (
                <div
                  key={key}
                  className={`rounded-xl px-3 border border-pink-600 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-1.5 ${
                    w
                      ? 'bg-emerald-50 border-2 border-emerald-400 text-slate-900'
                      : 'bg-slate-50 border border-slate-200 text-slate-500'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-bold text-xs sm:text-sm text-[#0F294A]">
                      {label}
                    </div>
                    <div className="truncate font-medium">
                      {w ? `${w.bibNo ? `#${w.bibNo} ` : ''}${w.name}` : 'খালি'}
                    </div>
                  </div>
                  {w && (
                    <button
                      type="button"
                      onClick={() =>
                        setWinners((prev) => ({ ...prev, [key]: null }))
                      }
                      className="text-red-300 hover:text-red-100 p-0.5 cursor-pointer shrink-0"
                      title="মুছে ফেলুন"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={openSpotModal}
              className="px-3 py-2 bg-white/15 hover:bg-white/25 text-white rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" /> Spot Entry
            </button>
            <button
              type="button"
              disabled={!hasAnyWinner || saving || isEventAlreadyLocked}
              onClick={() => setShowConfirmModal(true)}
              className="w-full sm:w-auto sm:min-w-[260px] mx-auto px-8 py-2.5 bg-green-700 hover:bg-green-800 disabled:opacity-50 text-white font-bold rounded-xl text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {saving ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {editingDocId ? 'Update Result' : 'Save Result'}
            </button>
          </div>
        </div>
      )}

      {/* ৩. Quick Bib Entry (Strict Bib Match — রোল নম্বরের সাথে কখনো গুলোবে না) */}
      {eventName && (
        <div className="bg-amber-50 rounded-2xl p-3.5 shadow-sm border border-amber-200 mb-3 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
              <Hash className="w-4 h-4 text-amber-600" />
              Quick Bib Entry (শুধু Bib No দিয়ে)
            </label>
            <span className="text-[10px] text-amber-700 font-medium">
              Roll No এখানে কাজ করবে না
            </span>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              inputMode="numeric"
              placeholder="Bib নম্বর লিখুন (যেমন: 110)"
              value={quickBibInput}
              onChange={(e) => setQuickBibInput(e.target.value)}
              className="flex-1 px-3 py-2 bg-white border border-amber-300 rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-amber-500"
            />
            {quickBibInput && (
              <button
                type="button"
                onClick={() => setQuickBibInput('')}
                className="px-2.5 bg-white border border-amber-200 rounded-xl text-xs text-amber-800 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          {quickBibInput.trim() !== '' &&
            (quickBibMatch ? (
              <div className="bg-white rounded-xl p-2.5 border border-emerald-300 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-slate-800 truncate">
                    <span className="text-emerald-700">
                      [#{quickBibMatch.bibNo || quickBibMatch.chestNo}]
                    </span>{' '}
                    {quickBibMatch.studentName || quickBibMatch.name}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {quickBibMatch.isExStudent ||
                    quickBibMatch.studentType === 'ex'
                      ? 'Ex-Student'
                      : `Class ${quickBibMatch.studentClass || '-'} | Sec ${
                          quickBibMatch.section || 'A'
                        } | Roll ${
                          quickBibMatch.rollNo || quickBibMatch.roll || '-'
                        }`}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {['1st', '2nd', '3rd'].map((pos) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => {
                        toggleWinnerFromReg(pos, quickBibMatch);
                        setQuickBibInput('');
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        pos === '1st'
                          ? 'bg-amber-500 text-white'
                          : pos === '2nd'
                          ? 'bg-slate-600 text-white'
                          : 'bg-orange-600 text-white'
                      }`}
                    >
                      {pos}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-red-600 font-medium">
                এই ইভেন্ট ও গ্রুপে #{quickBibInput} বিব নম্বরটি পাওয়া যায়নি।
              </p>
            ))}
        </div>
      )}

      {/* ৪. Full-View অংশগ্রহণকারীদের তালিকা */}
      {eventName && (
        <div className="bg-white rounded-2xl p-3.5 shadow-sm border border-slate-200 mb-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
            <h3 className="font-bold text-sm text-[#0F294A] flex items-center gap-1.5">
              <Users className="w-4 h-4 text-blue-600" />
              অংশগ্রহণকারীদের তালিকা ({matchedParticipants.length} জন)
            </h3>
            <span className="text-[11px] text-slate-500">
              পজিশন বাটনে ক্লিক করে বসান / বাতিল করুন
            </span>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="বিব নম্বর, নাম বা রোল দিয়ে খুঁজুন..."
              value={participantSearch}
              onChange={(e) => setParticipantSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-sm outline-none focus:border-[#0F294A]"
            />
          </div>

          {matchedParticipants.length === 0 ? (
            <div className="text-center py-6 space-y-2">
              <p className="text-xs text-slate-500">
                এই ইভেন্ট ও গ্রুপে কোনো রেজিস্টার্ড নাম পাওয়া যায়নি।
              </p>
              <button
                type="button"
                onClick={openSpotModal}
                className="px-4 py-2 bg-orange-600 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> নতুন / Spot Entry যোগ করুন
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {matchedParticipants.map((reg) => {
                const assignedPos = getAssignedPos(reg.id);
                return (
                  <div
                    key={reg.id}
                    className={`rounded-xl p-2.5 border flex flex-wrap items-center justify-between gap-2 transition ${
                      assignedPos
                        ? 'bg-emerald-50 border-emerald-300'
                        : 'bg-slate-50/70 border-slate-200'
                    }`}
                  >
                    <div className="min-w-0 flex items-center gap-2.5">
                      {(reg.bibNo || reg.chestNo) && (
                        <span className="px-2 py-1 rounded-lg bg-[#0F294A] text-white text-xs font-bold shrink-0">
                          #{reg.bibNo || reg.chestNo}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-slate-800 truncate">
                          {reg.studentName || reg.name}
                          {assignedPos && (
                            <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-emerald-600 text-white font-bold">
                              ✓ {assignedPos}
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {reg.isExStudent || reg.studentType === 'ex'
                            ? 'Ex-Student'
                            : `Class ${reg.studentClass || '-'} | Sec ${
                                reg.section || 'A'
                              } | Roll ${reg.rollNo || reg.roll || '-'}`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {['1st', '2nd', '3rd'].map((pos) => {
                        const isSelected = assignedPos === pos;
                        return (
                          <button
                            key={pos}
                            type="button"
                            onClick={() => toggleWinnerFromReg(pos, reg)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
                              isSelected
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : pos === '1st'
                                ? 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                                : pos === '2nd'
                                ? 'bg-slate-200 text-slate-900 hover:bg-slate-300'
                                : 'bg-orange-100 text-orange-900 hover:bg-orange-200'
                            }`}
                          >
                            {pos}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ৫. নিচে সাম্প্রতিক ফলাফল তালিকা (নতুনগুলো ওপরে) */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
        <div className="flex flex-col items-center justify-center bg-pink-100 border border-red-400 pb-2 gap-0.5">
          <h3 className="font-bold text-xl text-center text-[#0F294A] mt-3">
            সাম্প্রতিক ফলাফল তালিকা ({sortedResults.length}টি)
          </h3>
          <span className="text-[18px] font-bold  text-slate-900">
            নতুন এন্ট্রিগুলো সবার ওপরে
          </span>
        </div>

        {sortedResults.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-4">
            এখনো কোনো ফলাফল এন্ট্রি হয়নি।
          </p>
        ) : (
          <div className="space-y-2.5">
            {sortedResults.map((res) => (
              <div
                key={res.id}
                className="p-3.5 sm:p-4 rounded-xl border border-slate-200 bg-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  {/* ইভেন্ট নাম (Bold নেভি ব্লু) ও গ্রুপ নাম (হালকা নীল ব্যাজ) */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm sm:text-base font-bold text-[#0F294A]">
                      {res.eventName}
                    </span>
                    <span className="text-[11px] sm:text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                      {res.group}
                    </span>
                  </div>

                  {/* পজিশন ও নাম (আলাদা ব্যাজ ও মোবাইলে স্পষ্ট সাইজ) */}
                  <div className="space-y-1.5">
                    {Array.isArray(res.winners) &&
                      res.winners.map((w, i) => (
                        <div
                          key={i}
                          className="flex items-start sm:items-center gap-2"
                        >
                          <span
                            className={`shrink-0 text-[11px] sm:text-xs font-bold px-2 py-0.5 rounded ${
                              w.position?.includes('1st')
                                ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                : w.position?.includes('2nd')
                                ? 'bg-slate-200 text-slate-800 border border-slate-300'
                                : 'bg-orange-100 text-orange-900 border border-orange-300'
                            }`}
                          >
                            {w.position?.replace(' Place', '')}
                          </span>

                          <div className="min-w-0 text-[13px] sm:text-sm leading-snug">
                            <span className="font-bold text-slate-900">
                              {w.bibNo ? `[#${w.bibNo}] ` : ''}
                              {w.name}
                            </span>{' '}
                            <span className="text-[11px] sm:text-xs text-slate-500">
                              {w.isExStudent
                                ? ` (Ex-Student${
                                    w.admissionYear
                                      ? ` • ${w.admissionYear}`
                                      : ''
                                  })`
                                : w.studentClass
                                ? ` (${w.studentClass}${
                                    w.section ? `-${w.section}` : ''
                                  }${w.rollNo ? `, Roll: ${w.rollNo}` : ''})`
                                : ''}
                            </span>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>

                {!isTeacherMode && (
                  <div className="self-end sm:self-center flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => loadResultForEdit(res)}
                      className="px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteResult(res)}
                      className="px-3 py-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg text-xs sm:text-sm font-bold flex items-center gap-1 cursor-pointer"
                      title="Delete Result"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Spot Entry / ম্যানুয়াল বিজয়ী যোগ করার Modal */}
      {showSpotModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={applySpotEntry}
            className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl space-y-3"
          >
            <div className="flex items-center justify-between border-b pb-2.5">
              <h3 className="font-bold text-slate-800 text-sm">
                Spot Entry / লিস্টে নেই এমন নাম যোগ করুন
              </h3>
              <button
                type="button"
                onClick={() => setShowSpotModal(false)}
                className="p-1 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex gap-1.5">
                {['1st', '2nd', '3rd'].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setSpotPos(p)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      spotPos === p
                        ? 'bg-[#0F294A] text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={spotData.isExStudent}
                  onChange={(e) => {
                    updateSpotField('isExStudent', e.target.checked);
                    setShowSpotExSuggest(false);
                  }}
                  className="accent-[#0F294A]"
                />
                Ex-Student
              </label>
            </div>

            {!spotData.isExStudent ? (
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Class
                  </label>
                  <select
                    value={spotData.studentClass}
                    onChange={(e) =>
                      updateSpotField('studentClass', e.target.value)
                    }
                    className="w-full border border-slate-300 rounded-lg px-2 py-2 text-sm bg-white"
                  >
                    {['V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']
                      .filter((c) => isClassAllowedInGroup(c, group))
                      .map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Sec
                  </label>
                  <select
                    value={spotData.section}
                    onChange={(e) => updateSpotField('section', e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-2 py-2 text-sm bg-white"
                  >
                    {getSectionsForClass(spotData.studentClass).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Roll No
                  </label>
                  <input
                    type="number"
                    value={spotData.rollNo}
                    onChange={(e) => updateSpotField('rollNo', e.target.value)}
                    placeholder="Roll"
                    className="w-full border border-slate-300 rounded-lg px-2 py-2 text-sm"
                  />
                </div>
              </div>
            ) : (
              <div className="relative">
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Ex-Student নাম লিখুন
                </label>
                <input
                  type="text"
                  value={spotData.name}
                  onFocus={() => setShowSpotExSuggest(true)}
                  onChange={(e) => {
                    updateSpotField('name', e.target.value);
                    updateSpotField('found', false);
                    setShowSpotExSuggest(true);
                  }}
                  placeholder="নামের ২টি অক্ষর লিখুন..."
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#0F294A]"
                />
                {showSpotExSuggest && spotExSuggestions.length > 0 && (
                  <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-40 overflow-y-auto">
                    {spotExSuggestions.map((ex) => {
                      const exNm = ex.exName || ex.name || ex.studentName || '';
                      const exYr =
                        ex.exAdmYear ||
                        ex.admissionYear ||
                        ex.passingYear ||
                        ex.batch ||
                        '';
                      const exFather =
                        ex.exFatherName ||
                        ex.fatherName ||
                        ex.fathersName ||
                        ex.guardianName ||
                        '';

                      return (
                        <button
                          key={ex.id}
                          type="button"
                          onClick={() => {
                            setSpotData((prev) => ({
                              ...prev,
                              name: exNm,
                              admissionYear: String(exYr),
                              found: true,
                            }));
                            setShowSpotExSuggest(false);
                          }}
                          className="w-full text-left px-3 py-2 hover:bg-orange-50 border-b last:border-b-0 border-slate-100 text-xs cursor-pointer"
                        >
                          <div className="flex flex-col text-left">
                            <div>
                              <span className="font-bold text-slate-800">
                                {exNm}
                              </span>
                              {exYr && (
                                <span className="ml-2 text-slate-500 text-[11px]">
                                  ({exYr})
                                </span>
                              )}
                            </div>
                            {exFather && (
                              <span className="text-[11px] text-slate-500">
                                পিতা: {exFather}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="flex items-center justify-between text-[11px] font-semibold text-slate-500 mb-1">
                  <span>নাম</span>
                  {spotData.found && (
                    <span className="text-emerald-600 flex items-center gap-0.5">
                      <UserSearch className="w-3 h-3" /> অটো-ফেচ
                    </span>
                  )}
                </label>
                <input
                  type="text"
                  value={spotData.name}
                  onChange={(e) => updateSpotField('name', e.target.value)}
                  placeholder="ছাত্র/ছাত্রীর নাম"
                  className={`w-full border rounded-lg px-3 py-2 text-sm outline-none ${
                    spotData.found
                      ? 'border-emerald-400 bg-emerald-50/40'
                      : 'border-slate-300'
                  }`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Bib No (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={spotData.bibNo}
                  onChange={(e) => updateSpotField('bibNo', e.target.value)}
                  placeholder="250"
                  className="w-full border border-slate-300 rounded-lg px-2 py-2 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl text-sm cursor-pointer"
            >
              {spotPos} হিসেবে বসান
            </button>
          </form>
        </div>
      )}

      {/* Save করার আগে Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-xl space-y-4">
            <div className="border-b pb-2.5">
              <h3 className="font-bold text-[#0F294A] text-base">
                ফলাফল নিশ্চিত করুন
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {eventName} • {group}
              </p>
            </div>

            <div className="space-y-2 text-sm">
              {['1st', '2nd', '3rd'].map((pos) => {
                const w = winners[pos];
                return (
                  <div
                    key={pos}
                    className="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-xl border border-slate-200"
                  >
                    <span className="font-bold text-slate-700">
                      {pos === '1st'
                        ? '🥇 1st'
                        : pos === '2nd'
                        ? '🥈 2nd'
                        : '🥉 3rd'}
                    </span>
                    <span className="font-medium text-slate-900 truncate max-w-[180px]">
                      {w ? `${w.bibNo ? `#${w.bibNo} ` : ''}${w.name}` : '—'}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl text-xs cursor-pointer"
              >
                ফিরে যান
              </button>
              <button
                type="button"
                onClick={confirmAndSave}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                ✓ নিশ্চিত করে Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* সার্চ করে পুরনো রেজাল্ট Edit করার Modal */}
      {showEditSearchModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b pb-3 mb-3">
              <h3 className="font-bold text-slate-800 flex items-center gap-2 text-sm">
                <Search className="w-4 h-4 text-orange-600" />
                রেজাল্ট খুঁজুন ও Edit করুন
              </h3>
              <button
                type="button"
                onClick={() => setShowEditSearchModal(false)}
                className="p-1 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <input
              type="text"
              autoFocus
              placeholder="ইভেন্ট, গ্রুপ বা বিজয়ীর নাম লিখুন..."
              value={editSearchQuery}
              onChange={(e) => setEditSearchQuery(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-orange-500 mb-3"
            />
            <div className="overflow-y-auto space-y-2 flex-1">
              {filteredEditResults.length === 0 ? (
                <p className="text-center text-xs text-slate-400 py-6">
                  কোনো রেজাল্ট পাওয়া যায়নি।
                </p>
              ) : (
                filteredEditResults.map((res) => (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() => loadResultForEdit(res)}
                    className="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-orange-500 hover:bg-orange-50 transition cursor-pointer"
                  >
                    <p className="font-bold text-slate-800 text-sm">
                      {res.eventName}
                    </p>
                    <p className="text-xs text-slate-500">{res.group}</p>
                    <p className="text-xs text-orange-700 mt-1">
                      {Array.isArray(res.winners)
                        ? res.winners
                            .map((w) => `${w.position}: ${w.name}`)
                            .join(' | ')
                        : ''}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
