import React, { useState, useEffect } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { Save, Upload, Lock, PenTool, CheckCircle2 } from 'lucide-react';

export default function SportsAdminSettings({ db, appId }) {
  const [config, setConfig] = useState({
    fieldEntryEnabled: true,
    fieldPin: '2026',
    autoApprove: true,
  });

  const [signatures, setSignatures] = useState({
    sig1Title: 'Sports Convener',
    sig1Url: '',
    sig2Title: 'Secretary',
    sig2Url: '',
    sig3Title: 'Teacher-in-Charge',
    sig3Url: '',
  });

  const [savedMsg, setSavedMsg] = useState('');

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
        if (snap.exists()) setConfig((prev) => ({ ...prev, ...snap.data() }));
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

    return () => {
      unsubConfig();
      unsubSig();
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
        config,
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
      setSavedMsg('সেটিংস ও ৩টি স্বাক্ষর সফলভাবে সেভ হয়েছে!');
      setTimeout(() => setSavedMsg(''), 3000);
    } catch (err) {
      console.error(err);
      alert('সেভ করতে সমস্যা হয়েছে!');
    }
  };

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
    </div>
  );
}
