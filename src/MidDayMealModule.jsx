import React, { useState, useEffect } from 'react';
import {
  Utensils,
  Plus,
  Trash2,
  Save,
  Calculator,
  Calendar,
  Pencil,
  X,
  Printer,
  Share2,
  Package,
  RefreshCw,
} from 'lucide-react';
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  getDoc,
} from 'firebase/firestore';

export default function MidDayMealModule({ db, appId }) {
  // বেসিক রেট, চালের স্টক ও ফান্ড/টাকার সেটিংস
  const [riceRatePerStudent, setRiceRatePerStudent] = useState(0.15); // কেজি
  const [costRatePerStudent, setCostRatePerStudent] = useState(8.17); // টাকা
  const [openingRiceStock, setOpeningRiceStock] = useState(0); // মাসের শুরুতে চাল (কেজি)
  const [receivedRiceStock, setReceivedRiceStock] = useState(0); // নতুন প্রাপ্ত চাল (কেজি)
  const [openingFund, setOpeningFund] = useState(0); // মাসের শুরুতে টাকা (₹)
  const [receivedFund, setReceivedFund] = useState(0); // নতুন প্রাপ্ত টাকা (₹)
  const [cchCost, setCchCost] = useState(''); // রাঁধুনিদের (CCH) মোট সাম্মানিক
  const [fuelCost, setFuelCost] = useState(''); // গ্যাস বা জ্বালানি খরচ

  // মাসিক রিপোর্ট ফিল্টার (ডিফল্ট: চলতি মাস, যেমন '2026-12')
  const [selectedMonth, setSelectedMonth] = useState(
    new Date().toISOString().slice(0, 7)
  );

  // নতুন এন্ট্রি ফর্ম
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [mealsServed, setMealsServed] = useState('');
  const [classV, setClassV] = useState('');
  const [classVI, setClassVI] = useState('');
  const [classVII, setClassVII] = useState('');
  const [classVIII, setClassVIII] = useState('');

  // ম্যানুয়ালি কোনো ক্লাসের ঘরে লিখলে মোট সংখ্যা নিজেই যোগ করে নেবে
  const handleClassCountChange = (setter, value) => {
    setter(value);
  };
  useEffect(() => {
    const v = Number(classV) || 0;
    const vi = Number(classVI) || 0;
    const vii = Number(classVII) || 0;
    const viii = Number(classVIII) || 0;
    const total = v + vi + vii + viii;
    if (total > 0) {
      setMealsServed(String(total));
    }
  }, [classV, classVI, classVII, classVIII]);

  const [menu, setMenu] = useState('ভাত, ডাল, সবজি ও ডিম');
  const [editingId, setEditingId] = useState(null);
  const [loadingAtt, setLoadingAtt] = useState(false);

  // রেকর্ড তালিকা (Firebase থেকে রিয়েলটাইম লোড হবে)
  const [records, setRecords] = useState([]);

  // ১. Firebase থেকে রেকর্ড লোড করা
  useEffect(() => {
    if (!db || !appId) return;
    const recordsRef = collection(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'mdm_records'
    );
    const unsub = onSnapshot(recordsRef, (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => a.date.localeCompare(b.date)); // মাসিক রিপোর্টে ১ থেকে ৩১ তারিখ ক্রমানুসারে
      setRecords(list);
    });
    return () => unsub();
  }, [db, appId]);

  // ২. Firebase থেকে মাস অনুযায়ী (selectedMonth) সেটিংস লোড করা
  useEffect(() => {
    if (!db || !appId || !selectedMonth) return;
    const settingsRef = doc(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'mdm_settings',
      selectedMonth
    );
    const unsub = onSnapshot(settingsRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        if (data.riceRatePerStudent !== undefined)
          setRiceRatePerStudent(Number(data.riceRatePerStudent));
        if (data.costRatePerStudent !== undefined)
          setCostRatePerStudent(Number(data.costRatePerStudent));
        setOpeningRiceStock(Number(data.openingRiceStock || 0));
        setReceivedRiceStock(Number(data.receivedRiceStock || 0));
        setOpeningFund(Number(data.openingFund || 0));
        setReceivedFund(Number(data.receivedFund || 0));
      } else {
        // নতুন মাসে এখনো কিছু সেভ না থাকলে স্টক ০ দেখাবে
        setOpeningRiceStock(0);
        setReceivedRiceStock(0);
        setOpeningFund(0);
        setReceivedFund(0);
      }
    });
    return () => unsub();
  }, [db, appId, selectedMonth]);

  // মাস অনুযায়ী সেটিংস Firebase-এ সেভ করা
  const saveSettingsToFirebase = async () => {
    if (!db || !appId || !selectedMonth) return;
    try {
      const settingsRef = doc(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        'mdm_settings',
        selectedMonth
      );
      await setDoc(
        settingsRef,
        {
          riceRatePerStudent: Number(riceRatePerStudent),
          costRatePerStudent: Number(costRatePerStudent),
          openingRiceStock: Number(openingRiceStock),
          receivedRiceStock: Number(receivedRiceStock),
          openingFund: Number(openingFund),
          receivedFund: Number(receivedFund),
          cchCost: Number(cchCost) || 0,
          fuelCost: Number(fuelCost) || 0,
        },
        { merge: true }
      );
      alert(`${selectedMonth} মাসের রেট, চাল ও ফান্ড স্টক সফলভাবে সেভ হয়েছে!`);
    } catch (err) {
      console.error(err);
      alert('সেটিংস সেভ করতে সমস্যা হয়েছে।');
    }
  };
  // আগের মাসের Closing ব্যালেন্স হিসাব করে এই মাসের Opening-এ আনা
  const handleCarryForwardFromPrevMonth = async () => {
    if (!db || !appId || !selectedMonth) return;
    const [year, month] = selectedMonth.split('-').map(Number);
    const prevDate = new Date(year, month - 2, 1);
    const prevMonthStr = `${prevDate.getFullYear()}-${String(
      prevDate.getMonth() + 1
    ).padStart(2, '0')}`;

    try {
      const prevSettingsSnap = await getDoc(
        doc(
          db,
          'artifacts',
          appId,
          'public',
          'data',
          'mdm_settings',
          prevMonthStr
        )
      );
      const prevSettings = prevSettingsSnap.exists()
        ? prevSettingsSnap.data()
        : {};

      const prevRecords = records.filter(
        (r) => r.date && r.date.startsWith(prevMonthStr)
      );
      const prevRiceUsed = prevRecords.reduce(
        (sum, r) => sum + Number(r.riceUsed || 0),
        0
      );
      const prevCostUsed = prevRecords.reduce(
        (sum, r) => sum + Number(r.totalCost || 0),
        0
      );

      const prevClosingRice =
        Number(prevSettings.openingRiceStock || 0) +
        Number(prevSettings.receivedRiceStock || 0) -
        prevRiceUsed;

      const prevClosingFund =
        Number(prevSettings.openingFund || 0) +
        Number(prevSettings.receivedFund || 0) -
        prevCostUsed;

      setOpeningRiceStock(Number(prevClosingRice.toFixed(3)));
      setOpeningFund(Number(prevClosingFund.toFixed(2)));

      alert(
        `${prevMonthStr} মাসের অবশিষ্ট চাল (${prevClosingRice.toFixed(
          3
        )} কেজি) ও টাকা (₹${prevClosingFund.toFixed(
          2
        )}) ওপেনিংয়ে আনা হয়েছে। এবার "স্টক ও রেট সেভ করুন" বাটনে ক্লিক করুন!`
      );
    } catch (err) {
      console.error(err);
      alert('আগের মাসের হিসাব আনতে সমস্যা হয়েছে।');
    }
  };

  // Daily Attendance থেকে ক্লাস V-VIII (A ও B সেকশন যোগ করে) মোট উপস্থিতি অটোমেটিক টানা
  const handleAutoFillAttendance = async () => {
    if (!db || !appId || !date) return;
    setLoadingAtt(true);
    try {
      const classes = ['V', 'VI', 'VII', 'VIII'];
      const sections = ['A', 'B'];
      let total = 0;
      let foundAny = false;

      for (const cls of classes) {
        for (const sec of sections) {
          const docId = `${date}_${cls}_${sec}`;
          const docRef = doc(
            db,
            'artifacts',
            appId,
            'public',
            'data',
            'attendance',
            docId
          );
          const snap = await getDoc(docRef);

          if (snap.exists()) {
            foundAny = true;
            const data = snap.data();
            const pIds = data.presentIds || {};
            const presentCount = Object.values(pIds).filter(
              (val) => val !== false
            ).length;
            total += presentCount;
          }
        }
      }

      if (!foundAny) {
        alert(
          `${date
            .split('-')
            .reverse()
            .join('-')} তারিখের কোনো Daily Attendance ডেটা পাওয়া যায়নি।`
        );
        return;
      }

      setMealsServed(String(total));
      alert(
        `${date
          .split('-')
          .reverse()
          .join('-')} তারিখের মোট উপস্থিতি পাওয়া গেছে: ${total} জন`
      );
    } catch (err) {
      console.error('Auto-Fill Error:', err);
      alert(`সমস্যা হয়েছে: ${err.message}`);
    } finally {
      setLoadingAtt(false);
    }
  };

  // এন্ট্রি সেভ / আপডেট করা (Firebase)
  const handleAddRecord = async (e) => {
    e.preventDefault();
    const count = Number(mealsServed);
    if (!date || !count || count <= 0) {
      alert('অনুগ্রহ করে সঠিক তারিখ এবং ছাত্রসংখ্যা দিন।');
      return;
    }

    const riceUsed = Number((count * Number(riceRatePerStudent)).toFixed(3));
    const totalCost = Number((count * Number(costRatePerStudent)).toFixed(2));
    const docId = editingId || date;

    try {
      const recordRef = doc(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        'mdm_records',
        docId
      );
      await setDoc(recordRef, {
        date,
        mealsServed: count,
        classV: Number(classV) || 0,
        classVI: Number(classVI) || 0,
        classVII: Number(classVII) || 0,
        classVIII: Number(classVIII) || 0,
        riceUsed,
        totalCost,
        menu: menu.trim() || '-',
        updatedAt: new Date().toISOString(),
      });

      setEditingId(null);
      setMealsServed('');
      setClassV('');
      setClassVI('');
      setClassVII('');
      setClassVIII('');
    } catch (err) {
      console.error(err);
      alert('ডেটাবেসে সেভ করতে সমস্যা হয়েছে।');
    }
  };

  const handleEdit = (item) => {
    setDate(item.date);
    setMealsServed(String(item.mealsServed));
    setMenu(item.menu);
    setEditingId(item.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setDate(new Date().toISOString().split('T')[0]);
    setMealsServed('');
    setMenu('ভাত, ডাল, সবজি ও ডিম');
  };

  const handleDelete = async (id) => {
    if (window.confirm('এই এন্ট্রিটি মুছে ফেলতে চান?')) {
      try {
        await deleteDoc(
          doc(db, 'artifacts', appId, 'public', 'data', 'mdm_records', id)
        );
        if (editingId === id) handleCancelEdit();
      } catch (err) {
        console.error(err);
        alert('মুছে ফেলতে সমস্যা হয়েছে।');
      }
    }
  };

  // WhatsApp / Send রিপোর্ট ফাংশন (একদিনের)
  const handleShareWhatsApp = (item) => {
    const text =
      `*SENPARA RADHARANI HIGH SCHOOL (H.S.)*\n` +
      `📅 *Mid-Day Meal Report*\n` +
      `তারিখ: ${item.date}\n` +
      `উপস্থিতি (মিল): ${item.mealsServed} জন\n` +
      `চাল খরচ: ${Number(item.riceUsed).toFixed(3)} কেজি\n` +
      `কুকিং কস্ট: ₹${Number(item.totalCost).toFixed(2)}\n` +
      `মেনু: ${item.menu}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  // নির্বাচিত মাসের রেকর্ড ফিল্টার
  const monthlyRecords = selectedMonth
    ? records.filter((r) => r.date && r.date.startsWith(selectedMonth))
    : records;

  // নির্বাচিত মাসের মোট হিসাব ও ক্লোজিং ব্যালেন্স (চাল ও টাকা)
  const totalMeals = monthlyRecords.reduce(
    (sum, r) => sum + Number(r.mealsServed || 0),
    0
  );
  const totalRiceUsed = monthlyRecords.reduce(
    (sum, r) => sum + Number(r.riceUsed || 0),
    0
  );
  const totalExpense = monthlyRecords.reduce(
    (sum, r) => sum + Number(r.totalCost || 0),
    0
  );

  const closingRiceStock =
    Number(openingRiceStock) + Number(receivedRiceStock) - totalRiceUsed;
  const totalExtraCost = (Number(cchCost) || 0) + (Number(fuelCost) || 0);
  const closingFundBalance =
    (Number(openingFund) || 0) +
    (Number(receivedFund) || 0) -
    totalExpense -
    totalExtraCost;
  // মাসিক রিপোর্ট CSV (Excel) হিসেবে ডাউনলোড
  const handleDownloadCSV = () => {
    if (!monthlyRecords || monthlyRecords.length === 0) {
      alert('ডাউনলোড করার মতো কোনো ডেটা নেই।');
      return;
    }

    const headers = [
      'তারিখ',
      'Class V',
      'Class VI',
      'Class VII',
      'Class VIII',
      'মোট ছাত্রসংখ্যা',
      'চাল খরচ (কেজি)',
      'কুকিং কস্ট (₹)',
      'মেনু',
    ];

    const rows = monthlyRecords.map((r) => [
      r.date ? r.date.split('-').reverse().join('-') : '-',
      r.classV || 0,
      r.classVI || 0,
      r.classVII || 0,
      r.classVIII || 0,
      r.mealsServed || 0,
      Number(r.riceUsed || 0).toFixed(3),
      Number(r.totalCost || 0).toFixed(2),
      `"${(r.menu || '-').replace(/"/g, '""')}"`,
    ]);

    rows.push([]);
    rows.push([
      'মোট (Total)',
      '',
      '',
      '',
      '',
      monthlyRecords.reduce((s, r) => s + Number(r.mealsServed || 0), 0),
      totalRiceUsed.toFixed(3),
      totalExpense.toFixed(2),
      '',
    ]);
    rows.push([
      'CCH সাম্মানিক (₹)',
      '',
      '',
      '',
      '',
      '',
      '',
      Number(cchCost || 0).toFixed(2),
      '',
    ]);
    rows.push([
      'গ্যাস / জ্বালানি (₹)',
      '',
      '',
      '',
      '',
      '',
      '',
      Number(fuelCost || 0).toFixed(2),
      '',
    ]);
    rows.push([
      'Closing Balance (₹)',
      '',
      '',
      '',
      '',
      '',
      '',
      closingFundBalance.toFixed(2),
      '',
    ]);

    const csvContent =
      '\uFEFF' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `MDM_Report_${selectedMonth}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* হেডার */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm print:border-none print:shadow-none">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-100 text-emerald-700 rounded-lg print:hidden">
            <Utensils size={24} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              Mid-Day Meal (PM POSHAN)
            </h2>

            <p className="text-xs text-slate-500">
              Senpara Radharani High School (H.S.) • মাসিক রিপোর্ট ও স্টক
              রেজিস্টার
              {selectedMonth && (
                <span className="font-semibold text-slate-700">
                  {' '}
                  ({selectedMonth})
                </span>
              )}
            </p>
          </div>
        </div>

        {/* মাস সিলেক্ট ও প্রিন্ট বাটন */}
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white"
            title="মাস নির্বাচন করুন"
          />
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold px-4 py-2 rounded-lg"
          >
            <Printer size={15} /> মাসিক রিপোর্ট প্রিন্ট
          </button>
          <button
            type="button"
            onClick={handleDownloadCSV}
            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-4 py-2 rounded-lg"
          >
            CSV / Excel ডাউনলোড
          </button>
        </div>
      </div>

      {/* রেট, চালের স্টক ও ফান্ড সেটিংস (প্রিন্টে লুকানো থাকবে) */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm print:hidden">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <Package size={15} className="text-amber-600" /> রেট, চালের স্টক ও
            ফান্ড সেটিংস
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCarryForwardFromPrevMonth}
              className="text-xs bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded-md font-semibold"
            >
              আগের মাসের ব্যালেন্স আনুন
            </button>
            <button
              onClick={saveSettingsToFirebase}
              className="text-xs bg-amber-600 hover:bg-amber-700 text-white px-3 py-1 rounded-md font-semibold"
            >
              স্টক ও রেট সেভ করুন
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3 text-xs">
          <div className="bg-slate-50 p-2 rounded-lg border">
            <label className="text-slate-500 block mb-1">
              চাল/ছাত্র (কেজি)
            </label>
            <input
              type="number"
              step="0.01"
              value={riceRatePerStudent}
              onChange={(e) => setRiceRatePerStudent(e.target.value)}
              className="w-full bg-white border rounded px-2 py-1 font-semibold"
            />
          </div>
          <div className="bg-slate-50 p-2 rounded-lg border">
            <label className="text-slate-500 block mb-1">খরচ/ছাত্র (₹)</label>
            <input
              type="number"
              step="0.01"
              value={costRatePerStudent}
              onChange={(e) => setCostRatePerStudent(e.target.value)}
              className="w-full bg-white border rounded px-2 py-1 font-semibold"
            />
          </div>
          <div className="bg-amber-50/60 p-2 rounded-lg border border-amber-200">
            <label className="text-amber-800 block mb-1">
              ওপেনিং চাল (কেজি)
            </label>
            <input
              type="number"
              step="0.1"
              value={openingRiceStock}
              onChange={(e) => setOpeningRiceStock(e.target.value)}
              className="w-full bg-white border rounded px-2 py-1 font-semibold"
            />
          </div>
          <div className="bg-amber-50/60 p-2 rounded-lg border border-amber-200">
            <label className="text-amber-800 block mb-1">
              প্রাপ্ত চাল (কেজি)
            </label>
            <input
              type="number"
              step="0.1"
              value={receivedRiceStock}
              onChange={(e) => setReceivedRiceStock(e.target.value)}
              className="w-full bg-white border rounded px-2 py-1 font-semibold"
            />
          </div>
          <div className="bg-emerald-50/60 p-2 rounded-lg border border-emerald-200">
            <label className="text-emerald-800 block mb-1">
              ওপেনিং টাকা (₹)
            </label>
            <input
              type="number"
              step="0.01"
              value={openingFund}
              onChange={(e) => setOpeningFund(e.target.value)}
              className="w-full bg-white border rounded px-2 py-1 font-semibold"
            />
          </div>
          <div className="bg-emerald-50/60 p-2 rounded-lg border border-emerald-200">
            <label className="text-emerald-800 block mb-1">
              প্রাপ্ত টাকা (₹)
            </label>
            <input
              type="number"
              step="0.01"
              value={receivedFund}
              onChange={(e) => setReceivedFund(e.target.value)}
              className="w-full bg-white border rounded px-2 py-1 font-semibold"
            />
          </div>
          <div className="bg-amber-50/60 p-2 rounded">
            <label className="text-amber-800 block">CCH সাম্মানিক (₹)</label>
            <input
              type="number"
              step="0.01"
              value={cchCost}
              onChange={(e) => setCchCost(e.target.value)}
              placeholder="যেমন: 3000"
              className="w-full bg-white border rounded px-2 py-1 font-semibold"
            />
          </div>
          <div className="bg-orange-50/60 p-2 rounded">
            <label className="text-orange-800 block">
              গ্যাস / জ্বালানি (₹)
            </label>
            <input
              type="number"
              step="0.01"
              value={fuelCost}
              onChange={(e) => setFuelCost(e.target.value)}
              placeholder="যেমন: 1900"
              className="w-full bg-white border rounded px-2 py-1 font-semibold"
            />
          </div>
        </div>
      </div>

      {/* সামারি ও ক্লোজিং ব্যালেন্স কার্ড */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-blue-50 border border-blue-200 p-3.5 rounded-xl">
          <p className="text-xs font-medium text-blue-700">মোট মিল সংখ্যা</p>
          <p className="text-xl font-bold text-blue-900 mt-1">
            {totalMeals} জন
          </p>
        </div>
        <div className="bg-amber-50 border border-amber-200 p-3.5 rounded-xl">
          <p className="text-xs font-medium text-amber-700">মোট চাল খরচ</p>
          <p className="text-xl font-bold text-amber-900 mt-1">
            {totalRiceUsed.toFixed(3)} কেজি
          </p>
        </div>
        <div className="bg-purple-50 border border-purple-200 p-3.5 rounded-xl">
          <p className="text-xs font-medium text-purple-700">
            অবশিষ্ট চাল (Closing)
          </p>
          <p
            className={`text-xl font-bold mt-1 ${
              closingRiceStock < 0 ? 'text-red-600' : 'text-purple-900'
            }`}
          >
            {closingRiceStock.toFixed(3)} কেজি
          </p>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-xl">
          <p className="text-xs font-medium text-emerald-700">মোট কুকিং কস্ট</p>
          <p className="text-xl font-bold text-emerald-900 mt-1">
            ₹ {totalExpense.toFixed(2)}
          </p>
        </div>
        <div className="bg-teal-50 border border-teal-200 p-3.5 rounded-xl col-span-2 md:col-span-1">
          <p className="text-xs font-medium text-teal-700">
            অবশিষ্ট টাকা (Closing)
          </p>
          <p
            className={`text-xl font-bold mt-1 ${
              closingFundBalance < 0 ? 'text-red-600' : 'text-teal-900'
            }`}
          >
            ₹ {closingFundBalance.toFixed(2)}
          </p>
        </div>
      </div>

      {/* নতুন এন্ট্রি / এডিট ফর্ম (প্রিন্টে লুকানো থাকবে) */}
      <form
        onSubmit={handleAddRecord}
        className={`p-5 rounded-xl border shadow-sm space-y-4 print:hidden ${
          editingId
            ? 'bg-amber-50 border-amber-300'
            : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-700 flex items-center gap-2">
            {editingId ? (
              <>
                <Pencil size={16} className="text-amber-600" /> এন্ট্রি এডিট
                করুন
              </>
            ) : (
              <>
                <Plus size={16} className="text-emerald-600" /> নতুন দিনের হিসাব
                যুক্ত করুন
              </>
            )}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={handleCancelEdit}
              className="text-xs text-slate-600 hover:text-slate-900 flex items-center gap-1"
            >
              <X size={14} /> বাতিল
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              তারিখ
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
              required
            />
          </div>
          {/* ক্লাস অনুযায়ী ম্যানুয়াল এন্ট্রি (A ও B সেকশন একসাথে) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Class V
              </label>
              <input
                type="number"
                min="0"
                value={classV}
                onChange={(e) => setClassV(e.target.value)}
                placeholder="0"
                className="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-sm bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Class VI
              </label>
              <input
                type="number"
                min="0"
                value={classVI}
                onChange={(e) => setClassVI(e.target.value)}
                placeholder="0"
                className="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-sm bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Class VII
              </label>
              <input
                type="number"
                min="0"
                value={classVII}
                onChange={(e) => setClassVII(e.target.value)}
                placeholder="0"
                className="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-sm bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Class VIII
              </label>
              <input
                type="number"
                min="0"
                value={classVIII}
                onChange={(e) => setClassVIII(e.target.value)}
                placeholder="0"
                className="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-sm bg-white"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-600">
                ছাত্রসংখ্যা
              </label>
              <button
                type="button"
                onClick={handleAutoFillAttendance}
                disabled={loadingAtt}
                className="text-[11px] text-blue-600 hover:text-blue-800 font-semibold inline-flex items-center gap-1"
              >
                <RefreshCw
                  size={11}
                  className={loadingAtt ? 'animate-spin' : ''}
                />{' '}
                Auto-Fill
              </button>
            </div>
            <input
              type="number"
              min="1"
              placeholder="যেমন: 185"
              value={mealsServed}
              onChange={(e) => setMealsServed(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
              required
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              আজকের মেনু
            </label>
            <input
              type="text"
              value={menu}
              onChange={(e) => setMenu(e.target.value)}
              placeholder="ভাত, ডাল, সবজি..."
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
            />
          </div>
        </div>

        {mealsServed > 0 && (
          <div className="bg-white border border-slate-200 rounded-lg p-3 text-xs text-slate-700 flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-1 font-semibold text-emerald-700">
              <Calculator size={14} /> অটো হিসাব:
            </span>
            <span>
              চাল লাগবে:{' '}
              <b>
                {(Number(mealsServed) * Number(riceRatePerStudent)).toFixed(3)}{' '}
                কেজি
              </b>
            </span>
            <span>
              মোট খরচ:{' '}
              <b>
                ₹{' '}
                {(Number(mealsServed) * Number(costRatePerStudent)).toFixed(2)}
              </b>
            </span>
          </div>
        )}

        <button
          type="submit"
          className={`inline-flex items-center gap-2 text-white text-sm font-semibold px-5 py-2 rounded-lg transition ${
            editingId
              ? 'bg-amber-600 hover:bg-amber-700'
              : 'bg-emerald-600 hover:bg-emerald-700'
          }`}
        >
          <Save size={16} /> {editingId ? 'আপডেট করুন' : 'সেভ করুন'}
        </button>
      </form>

      {/* মাসিক রিপোর্ট টেবিল */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-700 flex items-center gap-2">
            <Calendar size={16} className="text-slate-500" /> মাসিক রেজিস্টার (
            {selectedMonth})
          </h3>
          <span className="text-xs text-slate-500">
            মোট এন্ট্রি: {monthlyRecords.length} দিন
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b">
              <tr>
                <th className="px-4 py-3">তারিখ</th>
                <th className="px-4 py-3 text-center">ছাত্রসংখ্যা</th>
                <th className="px-4 py-3 text-center">চাল খরচ (কেজি)</th>
                <th className="px-4 py-3 text-center">কুকিং কস্ট (₹)</th>
                <th className="px-4 py-3">মেনু</th>
                <th className="px-4 py-3 text-center print:hidden">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {monthlyRecords.length === 0 ? (
                <tr>
                  <td
                    colSpan="6"
                    className="px-4 py-8 text-center text-slate-400 text-xs"
                  >
                    এই মাসে ({selectedMonth}) এখনো কোনো মিড ডে মিলের হিসাব যুক্ত
                    করা হয়নি।
                  </td>
                </tr>
              ) : (
                monthlyRecords.map((item) => (
                  <tr
                    key={item.id}
                    className={`hover:bg-slate-50 ${
                      editingId === item.id ? 'bg-amber-50' : ''
                    }`}
                  >
                    <td className="px-4 py-3 font-medium text-slate-800">
                      {item.date
                        ? item.date.split('-').reverse().join('-')
                        : ''}
                    </td>

                    <td className="px-4 py-3 text-center font-semibold text-blue-700">
                      {item.mealsServed}
                    </td>
                    <td className="px-4 py-3 text-center text-amber-700 font-medium">
                      {Number(item.riceUsed).toFixed(3)}
                    </td>
                    <td className="px-4 py-3 text-center text-emerald-700 font-medium">
                      ₹ {Number(item.totalCost).toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-slate-600 text-xs">
                      {item.menu}
                    </td>
                    <td className="px-4 py-3 text-center print:hidden">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => handleShareWhatsApp(item)}
                          className="text-emerald-600 hover:text-emerald-800 p-1 rounded"
                          title="WhatsApp-এ পাঠান"
                        >
                          <Share2 size={16} />
                        </button>
                        <button
                          onClick={() => handleEdit(item)}
                          className="text-amber-600 hover:text-amber-800 p-1 rounded"
                          title="এডিট করুন"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="text-red-500 hover:text-red-700 p-1 rounded"
                          title="মুছে ফেলুন"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {monthlyRecords.length > 0 && (
              <tfoot className="bg-slate-100 font-bold text-slate-800 text-xs border-t">
                <tr>
                  <td className="px-4 py-3">মোট (Total)</td>
                  <td className="px-4 py-3 text-center text-blue-800">
                    {totalMeals} জন
                  </td>
                  <td className="px-4 py-3 text-center text-amber-800">
                    {totalRiceUsed.toFixed(3)} কেজি
                  </td>
                  <td className="px-4 py-3 text-center text-emerald-800">
                    ₹ {totalExpense.toFixed(2)}
                  </td>
                  <td
                    colSpan="2"
                    className="px-4 py-3 text-right text-slate-600"
                  >
                    Closing: {closingRiceStock.toFixed(3)} কেজি | ₹{' '}
                    {closingFundBalance.toFixed(2)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
        {/* প্রিন্ট/PDF ও রিপোর্টে CCH এবং গ্যাস/জ্বালানি খরচের আলাদা হিসাব */}
        <div className="mt-3 pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700 px-2">
          <div className="flex flex-wrap gap-4">
            <span>
              <strong>CCH সাম্মানিক:</strong> ₹{' '}
              {Number(cchCost || 0).toFixed(2)}
            </span>
            <span>
              <strong>গ্যাস / জ্বালানি:</strong> ₹{' '}
              {Number(fuelCost || 0).toFixed(2)}
            </span>
          </div>
          <div>
            <strong>মোট অতিরিক্ত খরচ:</strong> ₹{' '}
            {((Number(cchCost) || 0) + (Number(fuelCost) || 0)).toFixed(2)}
          </div>
        </div>
      </div>
    </div>
  );
}
