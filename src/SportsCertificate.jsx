import React, { useState, useEffect, useMemo } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  updateDoc,
  deleteDoc,
} from 'firebase/firestore';
import {
  Trophy,
  Award,
  Search,
  Calendar,
  Filter,
  ClipboardEdit,
  Users,
  Trash2,
} from 'lucide-react';
import SportsCertificate from './SportsCertificate.jsx';

export default function SportsSection({
  db,
  appId,
  schoolLogo = '/logo.png',
  onOpenFieldEntry,
  onBack,
  selectedSession, //
}) {
  const [results, setResults] = useState([]);
  const [signatures, setSignatures] = useState({});
  const [loading, setLoading] = useState(true);

  // ফিল্টার স্টেট
  const [selectedYear, setSelectedYear] = useState('All');
  useEffect(() => {
    if (selectedSession && selectedSession !== 'All') {
      setSelectedYear(String(selectedSession));
    } else {
      setSelectedYear('All');
    }
  }, [selectedSession]);

  const [selectedGroup, setSelectedGroup] = useState('All');
  const [selectedEvent, setSelectedEvent] = useState('All');

  const [searchQuery, setSearchQuery] = useState('');

  // সার্টিফিকেট প্রিভিউ স্টেট
  const [certTarget, setCertTarget] = useState(null);

  // Firestore থেকে স্পোর্টস রেজাল্ট ও স্বাক্ষর লোড করা
  useEffect(() => {
    if (!db || !appId) return;

    const resultsRef = collection(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'sports_results'
    );

    const unsubResults = onSnapshot(
      resultsRef,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

        // সাল ও ইভেন্টের নাম অনুযায়ী সাজানো
        list.sort((a, b) => {
          const yDiff = Number(b.year || 0) - Number(a.year || 0);
          if (yDiff !== 0) return yDiff;
          return String(a.eventName || a.event || '').localeCompare(
            String(b.eventName || b.event || '')
          );
        });

        setResults(list);
        setLoading(false);
      },
      (err) => {
        console.error(err);
        setLoading(false);
      }
    );

    const sigRef = doc(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'sports_settings',
      'signatures'
    );

    const unsubSig = onSnapshot(
      sigRef,
      (snap) => {
        if (snap.exists()) {
          setSignatures(snap.data());
        }
      },
      () => {}
    );

    return () => {
      unsubResults();
      unsubSig();
    };
  }, [db, appId]);

  // ইউনিক সাল ও গ্রুপের তালিকা
  const years = useMemo(() => {
    const s = new Set(results.map((r) => String(r.year)).filter(Boolean));
    if (selectedSession && selectedSession !== 'All') {
      s.add(String(selectedSession));
    }
    return ['All', ...Array.from(s).sort((a, b) => Number(b) - Number(a))];
  }, [results, selectedSession]);

  const groups = useMemo(() => {
    const s = new Set(results.map((r) => r.group).filter(Boolean));
    return ['All', ...Array.from(s)];
  }, [results]);

  // ড্রপডাউনের জন্য সব ইভেন্টের তালিকা
  const eventsList = useMemo(() => {
    const s = new Set(
      results
        .map((r) => String(r.eventName || r.event || '').trim())
        .filter(Boolean)
    );
    return ['All', ...Array.from(s).sort()];
  }, [results]);

  // ফিল্টার করা রেজাল্ট
  const filteredResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return results.filter((ev) => {
      if (selectedYear !== 'All' && String(ev.year) !== selectedYear) {
        return false;
      }
      if (selectedGroup !== 'All' && ev.group !== selectedGroup) {
        return false;
      }
      if (
        selectedEvent !== 'All' &&
        String(ev.eventName || ev.event || '').trim() !== selectedEvent
      ) {
        return false;
      }

      if (q) {
        const matchEvent = String(ev.eventName || '')
          .toLowerCase()
          .includes(q);
        const matchWinner = (ev.winners || []).some((w) =>
          String(w.name || '')
            .toLowerCase()
            .includes(q)
        );
        if (!matchEvent && !matchWinner) return false;
      }
      return true;
    });
  }, [results, selectedYear, selectedGroup, selectedEvent, searchQuery]);

  const getBadgeStyle = (pos) => {
    const p = String(pos || '').toLowerCase();
    if (p.includes('1st'))
      return 'bg-amber-100 text-amber-900 border-amber-300';
    if (p.includes('2nd'))
      return 'bg-slate-200 text-slate-800 border-slate-300';
    if (p.includes('3rd'))
      return 'bg-orange-100 text-orange-900 border-orange-300';
    return 'bg-blue-50 text-blue-800 border-blue-200';
  };

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-6 space-y-6 h-[calc(100vh-80px)] overflow-y-auto p-4 md:p-6">
      {/* হেডার ব্যানার */}
      <div className="bg-orange-400 text-white rounded-2xl px-5 py-3 shadow-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border border-orange-500/30 print:hidden">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-white/95 border border-white shadow-sm flex items-center justify-center shrink-0">
            <Trophy className="w-6 h-6 text-amber-600" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-white tracking-wide leading-tight">
              Annual Sports & Results
            </h1>
            <p className="text-xs sm:text-sm font-bold text-slate-900 mt-0.5 leading-snug">
              সাল অনুযায়ী ফলাফল ও সার্টিফিকেট
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 print:hidden">
          {/* নতুন Print Results বাটন */}
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center justify-center gap-2 bg-white hover:bg-slate-100 text-[#0F294A] font-bold px-4 py-2.5 rounded-xl shadow transition cursor-pointer text-sm shrink-0"
          >
            🖨️ Print Results
          </button>
          {onOpenFieldEntry && (
            <button
              onClick={onOpenFieldEntry}
              className="bg-[#0F294A] text-white hover:bg-[#1a3e6e] font-semibold px-4 py-2 rounded-xl shadow-md flex items-center gap-2 transition cursor-pointer"
            >
              <ClipboardEdit className="w-4 h-4" />
              Field Entry (Teachers)
            </button>
          )}
        </div>
      </div>
      {/* প্রিন্ট করার সময় শুধুমাত্র কাগজে এই হেডারটি দেখাবে */}
      <div className="hidden print:block text-center mb-6 border-b-2 border-black pb-3">
        <h1 className="text-2xl font-extrabold uppercase tracking-wide text-black">
          SENPARA RADHARANI HIGH SCHOOL (H.S.)
        </h1>
        <p className="text-sm font-semibold text-gray-700">
          P.O. – Senpara, Karimpur, Dist. – Nadia, West Bengal | ESTD: 1970
        </p>
        <h2 className="text-lg font-bold mt-2 uppercase text-black">
          Annual Sports Meet – {filteredResults[0]?.year || '2026'} (Final
          Result Sheet)
        </h2>
      </div>

      {/* সার্চ ও ফিল্টার বার */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 print:hidden">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ছাত্র/ছাত্রী বা খেলার নাম লিখুন..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl outline-none focus:border-[#0F294A]"
          />
        </div>

        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#0F294A] shrink-0" />
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="w-full py-2 px-3 text-sm border border-slate-300 rounded-xl bg-white outline-none focus:border-[#0F294A]"
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y === 'All' ? 'সকল সাল (All Years)' : `সাল: ${y}`}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-[#0F294A] shrink-0" />
          <select
            value={selectedGroup}
            onChange={(e) => setSelectedGroup(e.target.value)}
            className="w-full py-2 px-3 text-sm border border-slate-300 rounded-xl bg-white outline-none focus:border-[#0F294A]"
          >
            {groups.map((g) => (
              <option key={g} value={g}>
                {g === 'All' ? 'সকল গ্রুপ (All Groups)' : g}
              </option>
            ))}
          </select>
        </div>
        <select
          value={selectedEvent}
          onChange={(e) => setSelectedEvent(e.target.value)}
          className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-700 outline-none cursor-pointer focus:border-[#0F294A]"
        >
          {eventsList.map((evName) => (
            <option key={evName} value={evName}>
              {evName === 'All' ? 'সকল ইভেন্ট (All Events)' : evName}
            </option>
          ))}
        </select>
      </div>

      {/* রেজাল্ট তালিকা */}
      {loading ? (
        <div className="text-center py-12 text-slate-500 text-sm">
          ফলাফল লোড হচ্ছে...
        </div>
      ) : filteredResults.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
          <Trophy className="w-10 h-10 mx-auto text-slate-300 mb-2" />
          <p className="font-medium text-sm">কোনো খেলার ফলাফল পাওয়া যায়নি।</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 print:grid-cols-1 print:gap-2">
          {filteredResults.map((ev) => (
            <div
              key={ev.id}
              className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition"
            >
              <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 flex items-start justify-between gap-2 print:px-2 print:py-1">
                <div>
                  <h3 className="font-bold text-[#0F294A] text-base">
                    {ev.eventName}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-0.5">
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" /> {ev.group}
                    </span>
                    {ev.date && (
                      <span>• {ev.date.split('-').reverse().join('-')}</span>
                    )}
                  </div>
                </div>
                <span className="bg-[#0F294A] text-[#C9A24B] text-xs font-bold px-2.5 py-1 rounded-lg shrink-0">
                  {ev.year}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = window.confirm(
                      `সতর্কতা! "${ev.eventName}" ইভেন্টের সব এন্ট্রি ডিলিট করতে চান?`
                    );
                    if (!ok) return;
                    try {
                      await deleteDoc(
                        doc(
                          db,
                          'artifacts',
                          appId,
                          'public',
                          'data',
                          'sports_results',
                          ev.id
                        )
                      );
                    } catch (err) {
                      console.error(err);
                      alert('গ্রুপ ডিলিট করতে সমস্যা হয়েছে!');
                    }
                  }}
                  title="পুরো ইভেন্ট ডিলিট করুন"
                  className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition cursor-pointer print:hidden"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3 space-y-2 print:p-1.5 print:space-y-0 print:grid print:grid-cols-2 print:gap-x-4 print:gap-y-1">
                {(ev.winners || []).map((w, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50/70 border border-slate-100 print:p-1 print:px-2 print:rounded-none print:border-x-0 print:border-t-0 print:bg-transparent"
                  >
                    <div className="min-w-0 print:flex print:items-center print:gap-2 print:flex-wrap">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getBadgeStyle(
                            w.position
                          )}`}
                        >
                          {w.position}
                        </span>
                        <p className="font-semibold text-sm text-slate-800 truncate print:text-xs">
                          {w.name}
                        </p>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 pl-1 print:mt-0 print:pl-0 print:text-slate-700">
                        <span className="hidden print:inline">— </span>
                        {w.isExStudent
                          ? `Ex-Student${
                              w.admissionYear
                                ? ` (Batch: ${w.admissionYear})`
                                : ''
                            }`
                          : `Class: ${w.studentClass} | Sec: ${
                              w.section || 'A'
                            } | Roll: ${w.rollNo || '-'}`}
                      </p>
                    </div>

                    <button
                      onClick={() =>
                        setCertTarget({ winner: w, eventInfo: ev })
                      }
                      className="flex items-center gap-1 bg-white hover:bg-[#0F294A] hover:text-white text-[#0F294A] border border-[#0F294A]/30 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer shrink-0 print:hidden"
                    >
                      <Award className="w-3.5 h-3.5" />
                      Certificate
                    </button>
                    {w.approved !== true && (
                      <button
                        onClick={async () => {
                          const updatedWinners = ev.winners.map((item) =>
                            item.rollNo === w.rollNo && item.name === w.name
                              ? { ...item, approved: true }
                              : item
                          );
                          await updateDoc(
                            doc(
                              db,
                              'artifacts',
                              appId,
                              'public',
                              'data',
                              'sports_results',
                              ev.id
                            ),
                            { winners: updatedWinners }
                          );
                        }}
                        className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium rounded-lg cursor-pointer shrink-0 print:hidden"
                      >
                        ✓ Approve
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = window.confirm(
                          'আপনি কি নিশ্চিত এই ছাত্র/ছাত্রীর নামটি ডিলিট করতে চান?'
                        );
                        if (!ok) return;
                        try {
                          const updatedWinners = ev.winners.filter(
                            (_, i) => i !== idx
                          );
                          await updateDoc(
                            doc(
                              db,
                              'artifacts',
                              appId,
                              'public',
                              'data',
                              'sports_results',
                              ev.id
                            ),
                            {
                              winners: updatedWinners,
                            }
                          );
                        } catch (err) {
                          console.error(err);
                          alert('ডিলিট করতে সমস্যা হয়েছে!');
                        }
                      }}
                      title="ডিলিট করুন"
                      className="p-1.5 text-red-500 hover:bg-red-50 border border-red-200 rounded-lg transition cursor-pointer shrink-0 print:hidden"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* সার্টিফিকেট প্রিভিউ মডাল */}
      {certTarget && (
        <SportsCertificate
          winner={certTarget.winner}
          eventInfo={certTarget.eventInfo}
          signatures={signatures}
          schoolLogo={schoolLogo}
          onClose={() => setCertTarget(null)}
        />
      )}
    </div>
  );
}
