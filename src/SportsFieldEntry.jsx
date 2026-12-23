import React, { useState, useEffect, useMemo } from 'react';
import {
  collection,
  doc,
  setDoc,
  onSnapshot,
  serverTimestamp,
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
} from 'lucide-react';

// নিরাপদ Firestore Document ID তৈরির ফাংশন
const sanitizeId = (str) =>
  String(str || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

export default function SportsFieldEntry({
  db,
  appId,
  students = [],
  exStudents = [],
  onBack,
}) {
  const baseCol = (colName) =>
    collection(db, 'artifacts', appId, 'public', 'data', colName);

  const [settings, setSettings] = useState({
    fieldEntryEnabled: true,
    fieldPin: '2026',
    autoApprove: true,
  });
  const [pinInput, setPinInput] = useState('');
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [pinError, setPinError] = useState('');

  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [eventName, setEventName] = useState('');
  const [group, setGroup] = useState('Under-12 Boys (V-VI)');
  const [eventDate, setEventDate] = useState(
    new Date().toISOString().split('T')[0]
  );

  // Firebase থেকে লাইভ ডেটা
  const [registrations, setRegistrations] = useState([]);
  const [liveExStudents, setLiveExStudents] = useState([]);
  const [resultsList, setResultsList] = useState([]);

  // Edit মোড ও সার্চ মডাল
  const [editingDocId, setEditingDocId] = useState(null);
  const [showEditSearchModal, setShowEditSearchModal] = useState(false);
  const [editSearchQuery, setEditSearchQuery] = useState('');
  const [activeExSuggestPos, setActiveExSuggestPos] = useState(null);

  const emptyWinner = {
    isExStudent: false,
    studentClass: 'V',
    section: 'A',
    rollNo: '',
    admissionYear: '',
    name: '',
    found: false,
  };

  const [winners, setWinners] = useState({
    '1st': { ...emptyWinner },
    '2nd': { ...emptyWinner },
    '3rd': { ...emptyWinner },
  });

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);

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
          setSettings((prev) => ({ ...prev, ...snap.data() }));
        }
      },
      () => {}
    );
    return () => unsub();
  }, [db, appId]);

  // sports_participants লাইভ লোড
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

  // exStudents লাইভ লোড (অটো-ফেচের জন্য)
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

  // sports_results লাইভ লোড (নিচের রিসেন্ট লিস্ট ও Edit-এর জন্য)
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

  // Ex-Student সাজেশন ফিল্টার
  const getExSuggestions = (query) => {
    const q = String(query || '').trim().toLowerCase();
    if (q.length < 2) return [];
    return activeExStudents
      .filter((ex) => {
        const nm = String(ex.exName || ex.name || ex.studentName || '').toLowerCase();
        return nm.includes(q);
      })
      .slice(0, 6);
  };

  // নির্বাচিত সাল, গ্রুপ ও ইভেন্ট অনুযায়ী রেজিস্টার্ড ছাত্রদের ফিল্টার
  const matchedParticipants = useMemo(() => {
    if (!eventName) return [];
    const targetEv = String(eventName).trim().toLowerCase();
    const targetGrp = String(group || '')
      .trim()
      .toLowerCase();
    const targetYr = String(year || '').trim();

    return registrations.filter((r) => {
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
    });
  }, [registrations, year, group, eventName]);

  // রিসেন্ট রেজাল্ট তালিকা (নতুন/আপডেট হওয়াগুলো একদম ওপরে)
  const sortedResults = useMemo(() => {
    const targetYr = String(year || '').trim();
    return resultsList
      .filter((r) => !r.year || String(r.year).trim() === targetYr)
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
  }, [resultsList, year]);

  // Edit Search মডালের রেজাল্ট
  const filteredEditResults = useMemo(() => {
    const q = editSearchQuery.trim().toLowerCase();
    if (!q) return sortedResults.slice(0, 15);
    return sortedResults.filter((r) => {
      const evMatch = String(r.eventName || '').toLowerCase().includes(q);
      const grpMatch = String(r.group || '').toLowerCase().includes(q);
      const winnerMatch =
        Array.isArray(r.winners) &&
        r.winners.some((w) =>
          String(w.name || '').toLowerCase().includes(q)
        );
      return evMatch || grpMatch || winnerMatch;
    });
  }, [sortedResults, editSearchQuery]);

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

  // রেজিস্ট্রেশন লিস্ট থেকে সরাসরি 1st / 2nd / 3rd পজিশনে বসানোর ফাংশন
  const assignWinnerFromReg = (pos, reg) => {
    const isEx =
      Boolean(reg.isExStudent) ||
      reg.studentType === 'ex' ||
      String(reg.studentClass || '').toLowerCase() === 'ex-student';

    setWinners((prev) => ({
      ...prev,
      [pos]: {
        isExStudent: isEx,
        studentClass: isEx ? 'V' : reg.studentClass || 'V',
        section: isEx ? 'A' : reg.section || 'A',
        rollNo: isEx ? '' : String(reg.rollNo || reg.roll || ''),
        admissionYear: isEx
          ? String(reg.admissionYear || reg.passingYear || reg.batch || '')
          : '',
        name: reg.studentName || reg.name || '',
        found: true,
      },
    }));
  };

  // পুরনো রেজাল্ট ফর্মে Edit করার জন্য লোড করা
  const loadResultForEdit = (res) => {
    setEditingDocId(res.id);
    if (res.year) setYear(String(res.year));
    if (res.eventName) setEventName(res.eventName);
    if (res.group) setGroup(res.group);
    if (res.date) setEventDate(res.date);

    const nextWinners = {
      '1st': { ...emptyWinner },
      '2nd': { ...emptyWinner },
      '3rd': { ...emptyWinner },
    };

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
            isExStudent: Boolean(w.isExStudent),
            studentClass: w.isExStudent ? 'V' : w.studentClass || 'V',
            section: w.isExStudent ? 'A' : w.section || 'A',
            rollNo: w.isExStudent ? '' : String(w.rollNo || ''),
            admissionYear: w.isExStudent ? String(w.admissionYear || '') : '',
            name: w.name || '',
            found: true,
          };
        }
      });
    }

    setWinners(nextWinners);
    setShowEditSearchModal(false);
    setEditSearchQuery('');
    setStatusMsg({
      type: 'success',
      text: `Edit Mode চালু হয়েছে: ${res.eventName} (${res.group})`,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetForm = () => {
    setEditingDocId(null);
    setEventName('');
    setWinners({
      '1st': { ...emptyWinner },
      '2nd': { ...emptyWinner },
      '3rd': { ...emptyWinner },
    });
  };

  const updateWinnerField = (pos, field, value) => {
    setWinners((prev) => {
      const updated = { ...prev[pos], [field]: value };

      if (!updated.isExStudent) {
        const cls = String(updated.studentClass || '')
          .trim()
          .toLowerCase();
        const sec = String(updated.section || 'A')
          .trim()
          .toLowerCase();
        const roll = String(updated.rollNo || '').trim();

        if (cls && roll) {
          const match = students.find(
            (s) =>
              String(s.studentClass || s.class || '')
                .trim()
                .toLowerCase() === cls &&
              String(s.section || s.sec || 'A')
                .trim()
                .toLowerCase() === sec &&
              String(s.rollNo || s.roll || '').trim() === roll
          );
          if (match) {
            updated.name =
              match.name || match.studentName || match.fullName || '';
            updated.found = true;
          } else {
            updated.found = false;
          }
        }
      }
      return { ...prev, [pos]: updated };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setStatusMsg(null);

    if (!eventName.trim()) {
      setStatusMsg({
        type: 'error',
        text: 'অনুগ্রহ করে খেলার (Event) নাম নির্বাচন করুন।',
      });
      return;
    }

    const entries = Object.entries(winners)
      .filter(([_, w]) => w.name.trim() !== '')
      .map(([pos, w]) => ({
        position:
          pos === '1st'
            ? '1st Place'
            : pos === '2nd'
            ? '2nd Place'
            : '3rd Place',
        name: w.name.trim(),
        isExStudent: Boolean(w.isExStudent),
        studentClass: w.isExStudent ? 'Ex-Student' : w.studentClass,
        section: w.isExStudent ? '' : w.section || 'A',
        rollNo: w.isExStudent ? '' : String(w.rollNo || ''),
        admissionYear: w.isExStudent ? String(w.admissionYear || '') : '',
      }));

    if (entries.length === 0) {
      setStatusMsg({
        type: 'error',
        text: 'অন্তত ১ জন বিজয়ীর নাম দিন (Class ও Roll দিলেই নাম চলে আসবে)।',
      });
      return;
    }

    setSaving(true);
    try {
      const docId =
        editingDocId ||
        `${sanitizeId(year)}_${sanitizeId(eventName)}_${sanitizeId(group)}`;
      const docRef = doc(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        'sports_results',
        docId
      );

      await setDoc(
        docRef,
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

      setStatusMsg({
        type: 'success',
        text: editingDocId
          ? `সফলভাবে আপডেট হয়েছে: ${eventName} (${group})!`
          : `সফলভাবে সেভ হয়েছে: ${eventName} (${group})!`,
      });
      resetForm();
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
              placeholder="PIN লিখুন (যেমন: 2026)"
              className="w-full text-center text-2xl tracking-[0.4em] font-bold border-2 border-slate-300 focus:border-[#0F294A] rounded-xl py-3 outline-none"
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
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="w-full text-xs text-slate-500 hover:text-slate-800 py-2 cursor-pointer"
              >
                ← মূল পোর্টালে ফিরে যান
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                const shareUrl = `${window.location.origin}/?field-entry=1`;
                navigator.clipboard.writeText(shareUrl);
                alert(`লিংক কপি হয়েছে!\n${shareUrl}\nPIN: 2026`);
              }}
              className="w-full py-2 mt-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-medium rounded-lg shadow cursor-pointer"
            >
              Copy Judge Link
            </button>
          </form>
        </div>
      </div>
    );
  }

  const DEFAULT_GROUPS = [
    'Under-12 Boys (V)',
    'Under-12 Girls (V)',
    'Under-14 Boys (VI-VII)',
    'Under-14 Girls (VI-VII)',
    'Under-17 Boys (VIII-IX)',
    'Under-17 Girls (VIII-IX)',
    'Under-19 Boys (X-XII)',
    'Under-19 Girls (X-XII)',
    'Ex-Students (Alumni)',
  ];
  const DEFAULT_EVENTS = [
    '100mt Run',
    '200mt Run',
    '400mt Run',
    '800mt Run',
    'Long Jump',
    'High Jump',
    'Shot Put',
    'Discus Throw',
    'Javelin Throw',
    'Potato Race',
    'Needle & Thread Race',
    'Musical Chair',
    'Slow Cycling',
  ];

  const groups =
    Array.isArray(settings.groups) && settings.groups.length > 0
      ? settings.groups
      : DEFAULT_GROUPS;
  const EVENT_OPTIONS =
    Array.isArray(settings.events) && settings.events.length > 0
      ? settings.events
      : DEFAULT_EVENTS;

  return (
    <div className="max-w-2xl mx-auto p-3 sm:p-5 bg-slate-50 min-h-screen">
      {/* হেডার */}
      <div className="bg-orange-500 text-white rounded-2xl p-4 sm:p-5 mb-5 flex flex-wrap items-center justify-between gap-3 shadow-md border border-[#C9A24B]/40">
        <div className="flex items-center gap-3 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="px-3 py-1.5 bg-white/15 hover:bg-white/25 text-white border border-white/25 rounded-lg text-xs font-semibold transition cursor-pointer shrink-0"
            >
              ← Back
            </button>
          )}
          <div className="w-10 h-10 rounded-xl bg-white/20 border border-white/40 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-base sm:text-lg text-white tracking-wide leading-normal whitespace-nowrap">
              Field Result Entry
            </h1>
            <p className="text-xs text-orange-50 truncate">
              Senpara Radharani High School (H.S.)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowEditSearchModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 bg-white text-orange-700 hover:bg-orange-50 rounded-xl text-xs font-bold shadow-sm cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            খুঁজুন / Edit
          </button>
          <button
            type="button"
            onClick={() => setIsUnlocked(false)}
            className="flex items-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5 text-[#C9A24B]" />
            Lock
          </button>
        </div>
      </div>

      {statusMsg && (
        <div
          className={`mb-4 p-3 rounded-xl flex items-center gap-2 text-sm font-medium ${
            statusMsg.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {editingDocId && (
        <div className="mb-4 px-3.5 py-2.5 bg-amber-50 border border-amber-300 rounded-xl flex items-center justify-between gap-2 text-xs text-amber-900">
          <span>
            <strong>Edit Mode:</strong> "{eventName} ({group})" আপডেট করছেন।
          </span>
          <button
            type="button"
            onClick={resetForm}
            className="underline font-bold cursor-pointer shrink-0"
          >
            বাতিল
          </button>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
          <h3 className="font-bold text-sm text-[#0F294A] border-b pb-2">
            ১. খেলার বিবরণ (Event Details)
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                সাল (Year)
              </label>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#0F294A]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                তারিখ (Date)
              </label>
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#0F294A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              ইভেন্ট / খেলার নাম (যেমন: 100m Race, Long Jump)
            </label>
            <select
              value={eventName}
              onChange={(e) => setEventName(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#0F294A] bg-white cursor-pointer"
            >
              <option value="">-- ইভেন্ট নির্বাচন করুন --</option>
              {EVENT_OPTIONS.map((ev) => (
                <option key={ev} value={ev}>
                  {ev}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              গ্রুপ / বিভাগ (Group)
            </label>
            <select
              value={group}
              onChange={(e) => setGroup(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white outline-none focus:border-[#0F294A]"
            >
              {groups.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* রেজিস্টার্ড তালিকা */}
        {eventName && (
          <div className="bg-blue-50 rounded-2xl p-4 shadow-sm border border-blue-200 space-y-2.5">
            <div className="flex items-center justify-between border-b border-blue-200 pb-2">
              <h3 className="font-bold text-sm text-[#0F294A] flex items-center gap-1.5">
                <Users className="w-4 h-4 text-blue-600" />
                রেজিস্টার্ড তালিকা ({matchedParticipants.length} জন)
              </h3>
              <span className="text-[11px] text-blue-700 font-medium">
                ক্লিক করে সরাসরি বসান
              </span>
            </div>

            {matchedParticipants.length === 0 ? (
              <p className="text-xs text-slate-600">
                এই গ্রুপ ও ইভেন্টে কোনো রেজিস্টার্ড নাম পাওয়া যায়নি। নিচের
                ম্যানুয়াল ফরম দিয়ে সরাসরি এন্ট্রি করুন।
              </p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {matchedParticipants.map((reg) => (
                  <div
                    key={reg.id}
                    className="bg-white rounded-xl p-2.5 border border-blue-100 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-slate-800 truncate">
                        {reg.bibNo || reg.chestNo
                          ? `[#${reg.bibNo || reg.chestNo}] `
                          : ''}
                        {reg.studentName || reg.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {reg.isExStudent || reg.studentType === 'ex'
                          ? 'Ex-Student'
                          : `Class ${reg.studentClass || '-'} | Sec ${
                              reg.section || 'A'
                            } | Roll ${reg.rollNo || reg.roll || '-'}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {['1st', '2nd', '3rd'].map((pos) => (
                        <button
                          key={pos}
                          type="button"
                          onClick={() => assignWinnerFromReg(pos, reg)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition ${
                            pos === '1st'
                              ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                              : pos === '2nd'
                              ? 'bg-slate-200 text-slate-800 hover:bg-slate-300'
                              : 'bg-orange-100 text-orange-800 hover:bg-orange-200'
                          }`}
                        >
                          {pos}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 1st / 2nd / 3rd প্লেস ফর্ম */}
        {['1st', '2nd', '3rd'].map((pos) => {
          const w = winners[pos];
          const label =
            pos === '1st'
              ? '🥇 ১ম স্থান (1st Place)'
              : pos === '2nd'
              ? '🥈 ২য় স্থান (2nd Place)'
              : '🥉 ৩য় স্থান (3rd Place)';
          const exSuggestions =
            w.isExStudent && activeExSuggestPos === pos
              ? getExSuggestions(w.name)
              : [];

          return (
            <div
              key={pos}
              className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3"
            >
              <div className="flex items-center justify-between border-b pb-2">
                <h3 className="font-bold text-sm text-[#0F294A]">{label}</h3>
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={w.isExStudent}
                    onChange={(e) => {
                      updateWinnerField(pos, 'isExStudent', e.target.checked);
                      setActiveExSuggestPos(null);
                    }}
                    className="rounded accent-[#0F294A]"
                  />
                  প্রাক্তন (Ex-Student)
                </label>
              </div>

              {!w.isExStudent ? (
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Class
                    </label>
                    <select
                      value={w.studentClass}
                      onChange={(e) =>
                        updateWinnerField(pos, 'studentClass', e.target.value)
                      }
                      className="w-full border border-slate-300 rounded-lg px-2 py-2 text-sm bg-white"
                    >
                      {['V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'].map(
                        (c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Sec
                    </label>
                    <select
                      value={w.section}
                      onChange={(e) =>
                        updateWinnerField(pos, 'section', e.target.value)
                      }
                      className="w-full border border-slate-300 rounded-lg px-2 py-2 text-sm bg-white"
                    >
                      {['A', 'B', 'C', 'D'].map((s) => (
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
                      value={w.rollNo}
                      onChange={(e) =>
                        updateWinnerField(pos, 'rollNo', e.target.value)
                      }
                      placeholder="যেমন: 12"
                      className="w-full border border-slate-300 rounded-lg px-2 py-2 text-sm"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="block text-[11px] font-semibold text-slate-500">
                    প্রাক্তন ছাত্র/ছাত্রীর নাম লিখুন বা সার্চ করুন (সাল মনে
                    রাখার দরকার নেই)
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={w.name}
                      onFocus={() => setActiveExSuggestPos(pos)}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateWinnerField(pos, 'name', val);
                        updateWinnerField(pos, 'found', false);
                        setActiveExSuggestPos(pos);
                      }}
                      placeholder="নামের ২-৩টি অক্ষর লিখুন..."
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#0F294A]"
                    />
                    {exSuggestions.length > 0 && (
                      <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                        {exSuggestions.map((ex) => {
                          const exNm =
                            ex.exName || ex.name || ex.studentName || '';
                          const exYr =
                            ex.exAdmYear ||
                            ex.admissionYear ||
                            ex.passingYear ||
                            ex.batch ||
                            '';
                          return (
                            <button
                              key={ex.id}
                              type="button"
                              onClick={() => {
                                setWinners((prev) => ({
                                  ...prev,
                                  [pos]: {
                                    ...prev[pos],
                                    name: exNm,
                                    admissionYear: String(exYr),
                                    found: true,
                                  },
                                }));
                                setActiveExSuggestPos(null);
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-orange-50 border-b last:border-b-0 border-slate-100 text-xs cursor-pointer"
                            >
                              <span className="font-bold text-slate-800">
                                {exNm}
                              </span>
                              {exYr && (
                                <span className="ml-2 text-slate-500">
                                  ({exYr})
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  {w.admissionYear && (
                    <p className="text-[11px] text-emerald-700 font-medium">
                      ✓ ডেটাবেস থেকে পাওয়া গেছে (Year/Batch: {w.admissionYear})
                    </p>
                  )}
                </div>
              )}

              <div>
                <label className="flex items-center justify-between text-[11px] font-semibold text-slate-500 mb-1">
                  <span>ছাত্র/ছাত্রীর নাম (Name)</span>
                  {w.found && (
                    <span className="text-emerald-600 flex items-center gap-1">
                      <UserSearch className="w-3.5 h-3.5" /> অটো-ফেচ হয়েছে
                    </span>
                  )}
                </label>
                <input
                  type="text"
                  value={w.name}
                  onChange={(e) =>
                    updateWinnerField(pos, 'name', e.target.value)
                  }
                  placeholder="Roll দিলে অটো-ফেচ হবে, বা এখানে লিখুন"
                  className={`w-full border rounded-lg px-3 py-2 text-sm font-medium outline-none ${
                    w.found
                      ? 'border-emerald-400 bg-emerald-50/40'
                      : 'border-slate-300'
                  }`}
                />
              </div>
            </div>
          );
        })}

        <button
          type="submit"
          disabled={saving}
          className="w-full bg-[#0F294A] hover:bg-[#1a3e6e] disabled:opacity-60 text-white font-bold py-3.5 rounded-2xl shadow-lg flex items-center justify-center gap-2 transition cursor-pointer"
        >
          {saving ? (
            <>
              <RefreshCw className="w-5 h-5 animate-spin" />
              সেভ হচ্ছে...
            </>
          ) : (
            <>
              <Save className="w-5 h-5 text-[#C9A24B]" />
              {editingDocId ? 'Update Result' : 'Save Result'}
            </>
          )}
        </button>
      </form>

      {/* নিচে রিসেন্ট এন্ট্রির তালিকা (নতুনগুলো একদম ওপরে) */}
      <div className="mt-8 bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
        <div className="flex items-center justify-between border-b pb-2">
          <h3 className="font-bold text-sm text-[#0F294A]">
            সাম্প্রতিক ফলাফল তালিকা ({sortedResults.length}টি)
          </h3>
          <span className="text-[11px] text-slate-500">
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
                className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 flex items-start justify-between gap-2"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-bold text-[#0F294A]">
                    {res.eventName}{' '}
                    <span className="text-xs font-medium text-slate-500">
                      • {res.group}
                    </span>
                  </p>
                  <div className="text-xs text-slate-700 space-y-0.5">
                    {Array.isArray(res.winners) &&
                      res.winners.map((w, i) => (
                        <p key={i}>
                          <span className="font-semibold">{w.position}:</span>{' '}
                          {w.name}
                          {w.isExStudent
                            ? ` (Ex${
                                w.admissionYear ? ` - ${w.admissionYear}` : ''
                              })`
                            : w.studentClass
                            ? ` (${w.studentClass}${
                                w.section ? `-${w.section}` : ''
                              }${w.rollNo ? `, Roll: ${w.rollNo}` : ''})`
                            : ''}
                        </p>
                      ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => loadResultForEdit(res)}
                  className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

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
