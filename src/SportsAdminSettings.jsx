import React, { useState, useEffect } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import {
  Save,
  Upload,
  Lock,
  PenTool,
  CheckCircle2,
  Trophy,
  Plus,
} from 'lucide-react';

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
  'Spoon Race',
  'Skipping',
  'Needle & Thread',
  'Musical Chair',
];

export default function SportsAdminSettings({ db, appId }) {
  const [config, setConfig] = useState({
    fieldEntryEnabled: true,
    fieldPin: '2026',
    autoApprove: true,
    eventDate: new Date().toISOString().split('T')[0],
  });

  const [signatures, setSignatures] = useState({
    sig1Title: 'Sports Convener',
    sig1Url: '',
    sig2Title: 'Secretary',
    sig2Url: '',
    sig3Title: 'Teacher-in-Charge',
    sig3Url: '',
  });

  // গ্রুপ অনুযায়ী নির্দিষ্ট খেলার স্টেট
  const [groupEvents, setGroupEvents] = useState({});
  const [selectedGroup, setSelectedGroup] = useState(DEFAULT_GROUPS[0]);
  const [allEvents, setAllEvents] = useState(DEFAULT_EVENTS);
  const [newEventName, setNewEventName] = useState('');

  const [savedMsg, setSavedMsg] = useState('');
  const [groupBibStarts, setGroupBibStarts] = useState({});

  useEffect(() => {
    if (!db || !appId) return;

    const unsubConfig = onSnapshot(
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
          setConfig((prev) => ({ ...prev, ...data }));
          setGroupBibStarts(data.groupBibStarts || {});
        }
      }
    );

    const unsubSig = onSnapshot(
      doc(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        'sports_settings',
        'signatures'
      ),
      (snap) => {
        if (snap.exists())
          setSignatures((prev) => ({ ...prev, ...snap.data() }));
      }
    );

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
          const data = snap.data();
          setGroupEvents(data);
          // আগে সেভ করা কোনো কাস্টম খেলা থাকলে লিস্টে যোগ করে নেওয়া
          const savedAll = new Set(DEFAULT_EVENTS);
          Object.values(data).forEach((arr) => {
            if (Array.isArray(arr)) arr.forEach((ev) => savedAll.add(ev));
          });
          setAllEvents(Array.from(savedAll));
        }
      }
    );

    return () => {
      unsubConfig();
      unsubSig();
      unsubGroupEvents();
    };
  }, [db, appId]);

  // স্বাক্ষরের ছবি Base64-এ কনভার্ট করে সেভ করার জন্য প্রস্তুত করা
  const handleSigUpload = (key, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setSignatures((prev) => ({ ...prev, [key]: ev.target.result }));
    };
    reader.readAsDataURL(file);
  };

  // গ্রুপের জন্য খেলা টিক / আনটিক করা
  const handleToggleGroupEvent = (eventName) => {
    setGroupEvents((prev) => {
      const current = Array.isArray(prev[selectedGroup])
        ? prev[selectedGroup]
        : [];
      const updated = current.includes(eventName)
        ? current.filter((ev) => ev !== eventName)
        : [...current, eventName];
      return { ...prev, [selectedGroup]: updated };
    });
  };

  // নতুন খেলার নাম যোগ করা
  const handleAddNewEvent = () => {
    const trimmed = newEventName.trim();
    if (!trimmed) return;
    if (!allEvents.includes(trimmed)) {
      setAllEvents((prev) => [...prev, trimmed]);
    }
    setGroupEvents((prev) => {
      const current = Array.isArray(prev[selectedGroup])
        ? prev[selectedGroup]
        : [];
      if (current.includes(trimmed)) return prev;
      return { ...prev, [selectedGroup]: [...current, trimmed] };
    });
    setNewEventName('');
  };

  const handleSaveAll = async () => {
    try {
      await setDoc(
        doc(
          db,
          'artifacts',
          appId,
          'public',
          'data',
          'sports_settings',
          'config'
        ),
        { ...config, groupBibStarts },
        { merge: true }
      );

      await setDoc(
        doc(
          db,
          'artifacts',
          appId,
          'public',
          'data',
          'sports_settings',
          'signatures'
        ),
        signatures,
        { merge: true }
      );
      await setDoc(
        doc(
          db,
          'artifacts',
          appId,
          'public',
          'data',
          'sports_settings',
          'groupEvents'
        ),
        groupEvents,
        { merge: true }
      );
      setSavedMsg('সেটিংস, ৩টি স্বাক্ষর ও গ্রুপ-ওয়াইজ খেলা সফলভাবে সেভ হয়েছে!');
      setTimeout(() => setSavedMsg(''), 3000);
    } catch (err) {
      console.error(err);
      alert('সেভ করতে সমস্যা হয়েছে!');
    }
  };

  // 👇 এখানে নতুন ফাংশনটি বসান
  const handleSaveGroupEvents = async () => {
    try {
      await setDoc(
        doc(
          db,
          'artifacts',
          appId,
          'public',
          'data',
          'sports_settings',
          'groupEvents'
        ),
        groupEvents,
        { merge: true }
      );
      setSavedMsg('গ্রুপ-ওয়াইজ খেলার তালিকা সফলভাবে সেভ হয়েছে!');
      setTimeout(() => setSavedMsg(''), 3000);
    } catch (err) {
      console.error(err);
      alert('সেভ করতে সমস্যা হয়েছে!');
    }
  };

  const currentGroupList = Array.isArray(groupEvents[selectedGroup])
    ? groupEvents[selectedGroup]
    : [];

  return (
    <div className="space-y-6 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
      <div className="flex items-center justify-between border-b pb-3">
        <h2 className="text-lg font-bold text-[#0F294A] flex items-center gap-2">
          <PenTool className="w-5 h-5 text-[#C9A24B]" />
          Sports Certificate Signatures & PIN Settings
        </h2>
        <button
          onClick={handleSaveAll}
          className="bg-[#0F294A] hover:bg-[#1a3e6e] text-white px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 cursor-pointer"
        >
          <Save className="w-4 h-4" /> Save All
        </button>
      </div>

      {savedMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {savedMsg}
        </div>
      )}

      {/* মাঠ থেকে এন্ট্রির পিন ও সুইচ */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-[#0F294A]" />
          <label className="text-sm font-semibold text-slate-700">
            Teacher Entry(Reg & Field):
          </label>
          <input
            type="checkbox"
            checked={config.fieldEntryEnabled}
            onChange={(e) =>
              setConfig({ ...config, fieldEntryEnabled: e.target.checked })
            }
            className="w-4 h-4 accent-[#0F294A] cursor-pointer"
          />
          <span className="text-xs font-bold">
            {config.fieldEntryEnabled ? 'ON' : 'OFF'}
          </span>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            শিক্ষকদের জন্য ৪-সংখ্যার PIN
          </label>
          <input
            type="text"
            value={config.fieldPin}
            onChange={(e) => setConfig({ ...config, fieldPin: e.target.value })}
            className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-bold tracking-widest bg-white"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            খেলার ডিফল্ট তারিখ (Default Date)
          </label>
          <input
            type="date"
            value={config.eventDate || ''}
            onChange={(e) =>
              setConfig({ ...config, eventDate: e.target.value })
            }
            className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-bold bg-white"
          />
        </div>

        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={config.autoApprove}
            onChange={(e) =>
              setConfig({ ...config, autoApprove: e.target.checked })
            }
            className="w-4 h-4 accent-[#0F294A] cursor-pointer"
          />
          <span className="text-xs font-medium text-slate-700">
            মাঠ থেকে এন্ট্রি হলে সরাসরি পাবলিশ (Auto-Approve)
          </span>
        </div>
      </div>

      {/* ৩টি স্বাক্ষর আপলোড ও পদবি এডিট */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            num: 1,
            label: 'বামদিকের স্বাক্ষর (Left)',
            tKey: 'sig1Title',
            uKey: 'sig1Url',
          },
          {
            num: 2,
            label: 'মাঝখানের স্বাক্ষর (Middle)',
            tKey: 'sig2Title',
            uKey: 'sig2Url',
          },
          {
            num: 3,
            label: 'ডানদিকের স্বাক্ষর (Right / T.I.C.)',
            tKey: 'sig3Title',
            uKey: 'sig3Url',
          },
        ].map((item) => (
          <div
            key={item.num}
            className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/50"
          >
            <p className="text-xs font-bold text-[#0F294A]">{item.label}</p>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                পদবি (যেকোনো সময় বদলানো যাবে)
              </label>
              <input
                type="text"
                value={signatures[item.tKey]}
                onChange={(e) =>
                  setSignatures({ ...signatures, [item.tKey]: e.target.value })
                }
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm bg-white"
              />
            </div>

            <div className="h-20 border-2 border-dashed border-slate-300 rounded-lg bg-white flex items-center justify-center overflow-hidden">
              {signatures[item.uKey] ? (
                <img
                  src={signatures[item.uKey]}
                  alt="Signature Preview"
                  className="max-h-full max-w-full object-contain p-1"
                />
              ) : (
                <span className="text-[11px] text-slate-400">
                  কোনো স্বাক্ষর নেই
                </span>
              )}
            </div>

            <label className="w-full flex items-center justify-center gap-1.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-semibold py-2 rounded-lg cursor-pointer transition">
              <Upload className="w-3.5 h-3.5" />
              স্বাক্ষর আপলোড (PNG/JPG)
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleSigUpload(item.uKey, e)}
                className="hidden"
              />
            </label>
          </div>
        ))}
      </div>

      {/* গ্রুপ অনুযায়ী নির্দিষ্ট খেলা সেট করা (নতুন সেকশন) */}
      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
          <h3 className="text-sm font-bold text-[#0F294A] flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#C9A24B]" />
            গ্রুপ অনুযায়ী খেলা নির্দিষ্ট করুন (Group-wise Events)
          </h3>
          <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200">
            সিলেক্ট করা হয়েছে: {currentGroupList.length}টি খেলা
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="sm:w-1/2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              গ্রুপ / বিভাগ নির্বাচন করুন
            </label>
            <select
              value={selectedGroup}
              onChange={(e) => setSelectedGroup(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-semibold bg-white text-[#0F294A]"
            >
              {DEFAULT_GROUPS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          {/* প্রতিটি গ্রুপের শুরুর বিব নম্বর সেট করার বক্স */}

          <div className="sm:w-1/2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              নতুন খেলার নাম যোগ করুন (ঐচ্ছিক)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newEventName}
                onChange={(e) => setNewEventName(e.target.value)}
                placeholder="যেমন: Ball Throw"
                className="flex-1 border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white"
              />
              <button
                type="button"
                onClick={handleAddNewEvent}
                className="bg-[#0F294A] hover:bg-[#1a3e6e] text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" /> যোগ করুন
              </button>
            </div>
          </div>
        </div>
        <div className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-xl">
          <h4 className="text-sm font-bold text-slate-800 mb-3">
            গ্রুপ অনুযায়ী শুরুর বিব নং (Starting Bib No.)
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {DEFAULT_GROUPS.map((g) => (
              <div
                key={g}
                className="flex items-center justify-between gap-2 bg-white p-2.5 rounded-lg border border-slate-200"
              >
                <span className="text-xs font-semibold text-slate-700">
                  {g}
                </span>
                <input
                  type="number"
                  min="1"
                  value={groupBibStarts[g] || ''}
                  onChange={(e) =>
                    setGroupBibStarts((prev) => ({
                      ...prev,
                      [g]: Number(e.target.value) || '',
                    }))
                  }
                  placeholder="যেমন: 101"
                  className="w-24 border border-slate-300 rounded px-2 py-1 text-xs bg-white"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
          {allEvents.map((ev) => {
            const isChecked = currentGroupList.includes(ev);
            return (
              <label
                key={ev}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs sm:text-sm font-semibold cursor-pointer transition ${
                  isChecked
                    ? 'bg-blue-50 border-blue-400 text-[#0F294A]'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => handleToggleGroupEvent(ev)}
                  className="w-4 h-4 accent-[#0F294A] cursor-pointer"
                />
                <span className="truncate">{ev}</span>
              </label>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-200">
          <p className="text-[11px] text-slate-500">
            * এতে স্বাক্ষর বা পিন সেটিংসে কোনো পরিবর্তন হবে না।
          </p>
          <button
            type="button"
            onClick={handleSaveGroupEvents}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <Save className="w-4 h-4" /> Save Group Events
          </button>
        </div>
      </div>
    </div>
  );
}
