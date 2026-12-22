import React, { useState, useEffect, useMemo } from 'react';
import {
  collection,
  doc,
  addDoc,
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
} from 'lucide-react';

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

  // Firebase থেকে রেজিস্ট্রেশন তালিকা লাইভ লোড করার জন্য
  const [registrations, setRegistrations] = useState([]);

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

  // sports_participants থেকে রেজিস্ট্রেশন লিস্ট লাইভ লোড
  useEffect(() => {
    if (!db || !appId) return;
    const unsub = onSnapshot(
      baseCol('sports_participants'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setRegistrations(list);
      },
      () => {}
    );
    return () => unsub();
  }, [db, appId]);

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
        rollNo: isEx ? '' : String(reg.rollNo || ''),
        admissionYear: isEx
          ? String(reg.admissionYear || reg.passingYear || reg.batch || '')
          : '',
        name: reg.studentName || reg.name || '',
        found: true,
      },
    }));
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
              String(s.studentClass || '')
                .trim()
                .toLowerCase() === cls &&
              String(s.section || 'A')
                .trim()
                .toLowerCase() === sec &&
              String(s.rollNo || '').trim() === roll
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
        text: 'অনুগ্রহ করে খেলার (Event) নাম লিখুন।',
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
      await addDoc(baseCol('sports_results'), {
        year: String(year),
        eventName: eventName.trim(),
        group,
        date: eventDate,
        winners: entries,
        approved: Boolean(settings.autoApprove),
        source: 'field_entry',
        createdAt: serverTimestamp(),
      });

      setStatusMsg({
        type: 'success',
        text: `সফলভাবে সেভ হয়েছে: ${eventName} (${group})!`,
      });
      setEventName('');
      setWinners({
        '1st': { ...emptyWinner },
        '2nd': { ...emptyWinner },
        '3rd': { ...emptyWinner },
      });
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
              placeholder="4 সংখ্যার PIN দিন "
              className="w-full text-center text-2xl tracking-normal  font-bold border-2 border-slate-300 focus:border-[#0F294A] rounded-xl py-3 outline-none"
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
            {!window.location.search.includes('field-entry=1') && (
            <button
                type="button"
                onClick={onBack}
                className="w-full text-xs text-slate-500 hover:text-slate-800 py-2 cursor-pointer"
              >
                ← মূল পোর্টালে ফিরে যান
              </button>
            )}

            {!window.location.search.includes('field-entry=1') && (
             <button
              type="button"
              onClick={() => {
                const shareUrl = `${window.location.origin}/?field-entry=1`;
                navigator.clipboard.writeText(shareUrl);
                alert(`লিংক কপি হয়েছে!\n${shareUrl}`);
              }}
              className="w-full py-2 mt-2 bg-indigo-600 hover:bg-indigo-700 text-green-400   text-xl  sm:text-sm font-bold  rounded-lg shadow cursor-pointer"
            >
              Copy Judge Link
            </button>
        )}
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

  // SportsRegistration-এর "গ্রুপ ও ইভেন্ট পরিচালনা" থেকে লাইভ সিঙ্ক হবে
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
      <div className="bg-orange-500 text-white rounded-2xl p-4 sm:p-5 mb-5 flex flex-wrap items-center justify-between gap-3 shadow-md border border-[#C9A24B]/40">
        {/* বাম পাশ: ব্যাক বাটন, ট্রফি আইকন ও শিরোনাম */}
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
            <p className="text-bold text-white-300 truncate">
              Senpara Radharani High School (H.S.)
            </p>
          </div>
        </div>

        {/* ডান পাশ: লক বাটন */}
        <button
          type="button"
          onClick={() => setIsUnlocked(false)}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl text-xs font-semibold transition cursor-pointer shrink-0"
        >
          <Lock className="w-3.5 h-3.5 text-[#C9A24B]" />
          Lock
        </button>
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

        {/* নতুন: রেজিস্ট্রেশন তালিকা থেকে দ্রুত 1st / 2nd / 3rd পিক করার বক্স */}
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
                        {reg.chestNo ? `[#${reg.chestNo}] ` : ''}
                        {reg.studentName || reg.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {reg.isExStudent || reg.studentType === 'ex'
                          ? 'Ex-Student'
                          : `Class ${reg.studentClass || '-'} | Sec ${
                              reg.section || 'A'
                            } | Roll ${reg.rollNo || '-'}`}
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

        {['1st', '2nd', '3rd'].map((pos) => {
          const w = winners[pos];
          const label =
            pos === '1st'
              ? '🥇 ১ম স্থান (1st Place)'
              : pos === '2nd'
              ? '🥈 ২য় স্থান (2nd Place)'
              : '🥉 ৩য় স্থান (3rd Place)';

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
                    onChange={(e) =>
                      updateWinnerField(pos, 'isExStudent', e.target.checked)
                    }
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
                      list={`ex-list-${pos}`}
                      value={w.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateWinnerField(pos, 'name', val);
                        const matched = exStudents.find(
                          (ex) =>
                            (ex.exName || ex.name || '').toLowerCase() ===
                            val.toLowerCase()
                        );
                        if (matched) {
                          updateWinnerField(
                            pos,
                            'admissionYear',
                            matched.exAdmYear || matched.admissionYear || ''
                          );
                        }
                      }}
                      placeholder="নামের ২-৩টি অক্ষর লিখুন..."
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#0F294A]"
                    />
                    <datalist id={`ex-list-${pos}`}>
                      {exStudents.map((ex) => (
                        <option key={ex.id} value={ex.exName || ex.name} />
                      ))}
                    </datalist>
                  </div>
                  {w.admissionYear && (
                    <p className="text-[11px] text-emerald-700 font-medium">
                      ✓ ডেটাবেস থেকে পাওয়া গেছে (Admission Year:{' '}
                      {w.admissionYear})
                    </p>
                  )}
                </div>
              )}

              <div>
                <label className="flex items-center justify-between text-[11px] font-semibold text-slate-500 mb-1">
                  <span>ছাত্র/ছাত্রীর নাম (Name)</span>
                  {w.found && !w.isExStudent && (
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
              Save Result
            </>
          )}
        </button>
      </form>
    </div>
  );
}
