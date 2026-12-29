import React, { useState, useEffect, useMemo } from 'react';
import {
  BookOpen,
  Printer,
  Filter,
  TrendingUp,
  TrendingDown,
  Wallet,
  Download,
  Save,
} from 'lucide-react';
import { collection, onSnapshot, doc, setDoc } from 'firebase/firestore';

const FUND_OPTIONS = [
  'All Funds',
  'General Fund',
  'Development Fund',
  'Exam & Sports Fund',
  'Mid-Day Meal (MDM) Fund',
  'Samagra Shiksha / PBSSM Grant',
];

const ACTUAL_FUNDS = FUND_OPTIONS.filter((f) => f !== 'All Funds');

const formatDate = (dateStr) => {
  if (!dateStr) return '-';
  const parts = String(dateStr).split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
};

export default function CashBook({ db, appId }) {
  const [vouchers, setVouchers] = useState([]);
  const [openingBalances, setOpeningBalances] = useState({});
  const [openingInput, setOpeningInput] = useState('');
  const [savingOpening, setSavingOpening] = useState(false);

  const [selectedFund, setSelectedFund] = useState('All Funds');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [customFunds, setCustomFunds] = useState([]);
  const [newFundName, setNewFundName] = useState('');

  const allFundNames = useMemo(
    () => Array.from(new Set([...ACTUAL_FUNDS, ...customFunds])),
    [customFunds]
  );
  const allFundOptions = useMemo(
    () => ['All Funds', ...allFundNames],
    [allFundNames]
  );

  // ১. ভাউচার লোড করা
  useEffect(() => {
    if (!db || !appId) return;
    const colRef = collection(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'school_vouchers'
    );

    const unsub = onSnapshot(
      colRef,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
        setVouchers(list);
        setLoading(false);
      },
      (err) => {
        console.error('ক্যাশবুক লোড করতে সমস্যা:', err);
        setLoading(false);
      }
    );

    return () => unsub();
  }, [db, appId]);
  // কাস্টম ফান্ড তালিকা লোড করা
  useEffect(() => {
    if (!db || !appId) return;
    const fundRef = doc(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'school_settings',
      'custom_funds'
    );
    const unsub = onSnapshot(fundRef, (snap) => {
      if (snap.exists() && Array.isArray(snap.data().list)) {
        setCustomFunds(snap.data().list);
      }
    });
    return () => unsub();
  }, [db, appId]);

  // নতুন ফান্ড ম্যানুয়ালি যোগ করা
  const handleAddFund = async () => {
    const cleanName = newFundName.trim();
    if (!cleanName) return;
    if (allFundNames.includes(cleanName)) {
      alert('এই ফান্ডটি আগে থেকেই তালিকায় আছে!');
      return;
    }
    const updated = [...customFunds, cleanName];
    const fundRef = doc(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'school_settings',
      'custom_funds'
    );
    await setDoc(fundRef, { list: updated }, { merge: true });
    setNewFundName('');
    setSelectedFund(cleanName);
    alert(`"${cleanName}" ফান্ডটি সফলভাবে যুক্ত হয়েছে!`);
  };

  // ২. ওপেনিং ব্যালেন্স লোড করা
  useEffect(() => {
    if (!db || !appId) return;
    const settingsRef = doc(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'school_settings',
      'cashbook_opening_balances'
    );

    const unsub = onSnapshot(
      settingsRef,
      (snap) => {
        if (snap.exists()) {
          setOpeningBalances(snap.data() || {});
        }
      },
      (err) => console.error('ওপেনিং ব্যালেন্স লোড করতে সমস্যা:', err)
    );

    return () => unsub();
  }, [db, appId]);

  // ফান্ড বদলালে ইনপুট বক্সে সেই ফান্ডের ওপেনিং ব্যালেন্স বসানো
  useEffect(() => {
    if (selectedFund === 'All Funds') {
      setOpeningInput('');
    } else {
      const val = openingBalances[selectedFund];
      setOpeningInput(val !== undefined ? String(val) : '');
    }
  }, [selectedFund, openingBalances]);

  // ওপেনিং ব্যালেন্স সেভ করা
  const handleSaveOpening = async () => {
    if (!db || !appId || selectedFund === 'All Funds') return;
    const numVal = Number(openingInput) || 0;
    setSavingOpening(true);
    try {
      const settingsRef = doc(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        'school_settings',
        'cashbook_opening_balances'
      );
      await setDoc(
        settingsRef,
        { ...openingBalances, [selectedFund]: numVal },
        { merge: true }
      );
      alert(
        `${selectedFund}-এর Opening Balance (₹${numVal.toLocaleString(
          'en-IN'
        )}) সেভ হয়েছে!`
      );
    } catch (err) {
      console.error(err);
      alert('Opening Balance সেভ করতে সমস্যা হয়েছে।');
    } finally {
      setSavingOpening(false);
    }
  };

  // ফিল্টার, ওপেনিং ব্যালেন্স ও রানিং ব্যালেন্স হিসাব
  const { effectiveOpening, rows, totalReceipt, totalPayment, closingBalance } =
    useMemo(() => {
      const baseOpening =
        selectedFund === 'All Funds'
          ? allFundNames.reduce(
              (sum, f) => sum + (Number(openingBalances[f]) || 0),
              0
            )
          : Number(openingBalances[selectedFund]) || 0;

      // যদি From Date দেওয়া থাকে, তবে তার আগের লেনদেনগুলো ওপেনিং ব্যালেন্সে যোগ হবে
      let carriedForward = baseOpening;
      const filtered = [];

      vouchers.forEach((v) => {
        const matchFund =
          selectedFund === 'All Funds' || v.fund === selectedFund;
        if (!matchFund) return;

        const amt = Number(v.amount) || 0;
        if (fromDate && v.date && v.date < fromDate) {
          carriedForward += v.type === 'Receipt' ? amt : -amt;
          return;
        }
        if (toDate && v.date && v.date > toDate) {
          return;
        }
        filtered.push(v);
      });

      let running = carriedForward;
      let recTotal = 0;
      let payTotal = 0;

      const calculatedRows = filtered.map((v) => {
        const amt = Number(v.amount) || 0;
        if (v.type === 'Receipt') {
          running += amt;
          recTotal += amt;
        } else {
          running -= amt;
          payTotal += amt;
        }
        return {
          ...v,
          receiptAmt: v.type === 'Receipt' ? amt : 0,
          paymentAmt: v.type === 'Payment' ? amt : 0,
          balance: running,
        };
      });

      return {
        effectiveOpening: carriedForward,
        rows: calculatedRows,
        totalReceipt: recTotal,
        totalPayment: payTotal,
        closingBalance: running,
      };
    }, [vouchers, openingBalances, selectedFund, fromDate, toDate]);

  // Excel / CSV ডাউনলোড ফাংশন
  const handleDownloadCSV = () => {
    const headers = [
      'Date',
      'Voucher No',
      'Fund',
      'Party Name',
      'Head of Account',
      'Description',
      'Payment Mode',
      'Ref / Cheque No',
      'Receipt (INR)',
      'Payment (INR)',
      'Balance (INR)',
    ];

    const escapeCSV = (val) => {
      const str = String(val ?? '');
      return `"${str.replace(/"/g, '""')}"`;
    };

    const csvRows = [headers.join(',')];

    // ওপেনিং ব্যালেন্স রো
    csvRows.push(
      [
        escapeCSV(fromDate ? formatDate(fromDate) : '-'),
        escapeCSV('B/F'),
        escapeCSV(selectedFund),
        escapeCSV('Opening Balance'),
        escapeCSV(''),
        escapeCSV('Brought Forward'),
        escapeCSV(''),
        escapeCSV(''),
        escapeCSV(0),
        escapeCSV(0),
        escapeCSV(effectiveOpening),
      ].join(',')
    );

    rows.forEach((r) => {
      csvRows.push(
        [
          escapeCSV(formatDate(r.date)),
          escapeCSV(r.voucherNo),
          escapeCSV(r.fund),
          escapeCSV(r.partyName),
          escapeCSV(r.headOfAccount),
          escapeCSV(r.description),
          escapeCSV(r.paymentMode),
          escapeCSV(r.chequeOrRefNo),
          escapeCSV(r.receiptAmt || 0),
          escapeCSV(r.paymentAmt || 0),
          escapeCSV(r.balance),
        ].join(',')
      );
    });

    // টোটাল রো
    csvRows.push(
      [
        escapeCSV(''),
        escapeCSV(''),
        escapeCSV(''),
        escapeCSV('TOTAL'),
        escapeCSV(''),
        escapeCSV(''),
        escapeCSV(''),
        escapeCSV(''),
        escapeCSV(totalReceipt),
        escapeCSV(totalPayment),
        escapeCSV(closingBalance),
      ].join(',')
    );

    const blob = new Blob(['\uFEFF' + csvRows.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeFund = selectedFund.replace(/[^a-zA-Z0-9]/g, '_');
    link.setAttribute('download', `CashBook_${safeFund}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-5 pt-2 pb-10 bg-slate-50 min-h-screen print:bg-white print:p-0">
      {/* হেডার ব্যানার (প্রিন্টে লুকিয়ে যাবে) */}
      <div className="print:hidden bg-emerald-700 text-white rounded-2xl px-4 py-2.5 mb-4 flex flex-wrap items-center justify-between gap-2 shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-base sm:text-lg leading-tight">
              Auto Cash Book (ক্যাশবুক)
            </h1>
            <p className="text-[11px] sm:text-xs text-emerald-100">
              ভাউচার থেকে স্বয়ংক্রিয়ভাবে তৈরি জমা-খরচ, ওপেনিং ব্যালেন্স ও CSV
              ডাউনলোড
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-400 text-slate-900 hover:bg-amber-300 rounded-lg text-xs font-bold shadow-sm cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download CSV
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-white text-emerald-800 hover:bg-emerald-50 rounded-lg text-xs font-bold shadow-sm cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print Cash Book
          </button>
        </div>
      </div>

      {/* ফিল্টার ও ওপেনিং ব্যালেন্স প্যানেল (প্রিন্টে লুকানো থাকবে) */}
      <div className="print:hidden bg-white rounded-2xl border border-slate-200 p-4 mb-4 shadow-sm">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-3">
          <Filter className="w-4 h-4 text-emerald-600" />
          ফান্ড, তারিখ ও ওপেনিং ব্যালেন্স সেটিংস
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              ফান্ড নির্বাচন করুন
            </label>
            <select
              value={selectedFund}
              onChange={(e) => setSelectedFund(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {allFundOptions.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              শুরুর তারিখ (From)
            </label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              শেষ তারিখ (To)
            </label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              {selectedFund === 'All Funds'
                ? 'ওপেনিং ব্যালেন্স (ফান্ড বাছুন)'
                : `ওপেনিং ব্যালেন্স (₹)`}
            </label>
            <div className="flex gap-1.5">
              <input
                type="number"
                placeholder={
                  selectedFund === 'All Funds' ? 'নির্দিষ্ট ফান্ড বাছুন' : '0'
                }
                disabled={selectedFund === 'All Funds'}
                value={openingInput}
                onChange={(e) => setOpeningInput(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-slate-100"
              />
              <button
                type="button"
                disabled={selectedFund === 'All Funds' || savingOpening}
                onClick={handleSaveOpening}
                className="flex items-center gap-1 px-2.5 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-700 disabled:opacity-50 cursor-pointer shrink-0"
              >
                <Save className="w-3.5 h-3.5" />
                {savingOpening ? '...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
        <div className="mt-3 pt-3 border-t border-slate-200 flex flex-wrap items-center gap-2">
          <input
            type="text"
            placeholder="নতুন ফান্ডের নাম লিখুন (যেমন: Composite Grant)"
            value={newFundName}
            onChange={(e) => setNewFundName(e.target.value)}
            className="flex-1 min-w-[200px] border border-slate-300 rounded-lg px-3 py-1.5 text-xs outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button
            type="button"
            onClick={handleAddFund}
            className="px-3.5 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700 cursor-pointer"
          >
            + Add Fund
          </button>
        </div>
      </div>

      {/* সামারি কার্ড */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-4 print:hidden">
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-amber-700">
              ওপেনিং ব্যালেন্স (B/F)
            </p>
            <p className="text-lg font-extrabold text-amber-900">
              ₹{effectiveOpening.toLocaleString('en-IN')}
            </p>
          </div>
          <BookOpen className="w-6 h-6 text-amber-500" />
        </div>

        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-emerald-700">
              মোট জমা (Receipt)
            </p>
            <p className="text-lg font-extrabold text-emerald-900">
              ₹{totalReceipt.toLocaleString('en-IN')}
            </p>
          </div>
          <TrendingUp className="w-6 h-6 text-emerald-500" />
        </div>

        <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-red-700">
              মোট খরচ (Payment)
            </p>
            <p className="text-lg font-extrabold text-red-900">
              ₹{totalPayment.toLocaleString('en-IN')}
            </p>
          </div>
          <TrendingDown className="w-6 h-6 text-red-500" />
        </div>

        <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-indigo-700">
              ক্লোজিং ব্যালেন্স (Balance)
            </p>
            <p className="text-lg font-extrabold text-indigo-900">
              ₹{closingBalance.toLocaleString('en-IN')}
            </p>
          </div>
          <Wallet className="w-6 h-6 text-indigo-500" />
        </div>
      </div>

      {/* প্রিন্টযোগ্য ক্যাশবুক টেবিল */}
      <div className="bg-white rounded-2xl border border-slate-300 shadow-sm p-4 print:border-none print:shadow-none print:p-0">
        <div className="hidden print:block text-center border-b-2 border-black pb-2 mb-3">
          <h2 className="text-lg font-extrabold">
            SENPARA RADHARANI HIGH SCHOOL (H.S.)
          </h2>
          <p className="text-xs">
            P.O.- Senpara, Karimpur, Dist.- Nadia, West Bengal | CASH BOOK
          </p>
          <p className="text-xs font-bold mt-1">
            Fund: {selectedFund}
            {fromDate || toDate
              ? ` | Period: ${fromDate ? formatDate(fromDate) : 'Start'} to ${
                  toDate ? formatDate(toDate) : 'Today'
                }`
              : ''}
          </p>
        </div>

        {loading ? (
          <p className="text-xs text-center text-slate-500 py-6">
            ক্যাশবুক লোড হচ্ছে...
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse border border-slate-400">
              <thead>
                <tr className="bg-slate-100 print:bg-transparent text-slate-800 border-b border-slate-400">
                  <th className="p-2 border-r border-slate-300 whitespace-nowrap">
                    তারিখ (Date)
                  </th>
                  <th className="p-2 border-r border-slate-300 whitespace-nowrap">
                    V. No.
                  </th>
                  <th className="p-2 border-r border-slate-300">
                    ফান্ড ও বিবরণ (Particulars)
                  </th>
                  <th className="p-2 border-r border-slate-300 whitespace-nowrap">
                    মাধ্যম
                  </th>
                  <th className="p-2 border-r border-slate-300 text-right whitespace-nowrap text-emerald-700 print:text-black">
                    জমা / Receipt (₹)
                  </th>
                  <th className="p-2 border-r border-slate-300 text-right whitespace-nowrap text-red-700 print:text-black">
                    খরচ / Payment (₹)
                  </th>
                  <th className="p-2 text-right whitespace-nowrap">
                    ব্যালেন্স (₹)
                  </th>
                </tr>
              </thead>
              <tbody>
                {/* ওপেনিং ব্যালেন্স সারি */}
                <tr className="bg-amber-50/70 print:bg-transparent border-b border-slate-300 font-semibold">
                  <td className="p-2 border-r border-slate-300 whitespace-nowrap">
                    {fromDate ? formatDate(fromDate) : '-'}
                  </td>
                  <td className="p-2 border-r border-slate-300 whitespace-nowrap">
                    B/F
                  </td>
                  <td colSpan={4} className="p-2 border-r border-slate-300">
                    Opening Balance (ওপেনিং ব্যালেন্স)
                  </td>
                  <td className="p-2 text-right font-bold">
                    ₹{effectiveOpening.toLocaleString('en-IN')}
                  </td>
                </tr>

                {rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="p-4 text-center text-slate-500 border-b border-slate-300"
                    >
                      এই ফিল্টারে কোনো ভাউচার পাওয়া যায়নি।
                    </td>
                  </tr>
                ) : (
                  rows.map((r) => (
                    <tr key={r.id} className="border-b border-slate-300">
                      <td className="p-2 border-r border-slate-300 whitespace-nowrap">
                        {formatDate(r.date)}
                      </td>
                      <td className="p-2 border-r border-slate-300 font-bold whitespace-nowrap">
                        {r.voucherNo}
                      </td>
                      <td className="p-2 border-r border-slate-300">
                        <div className="font-bold text-slate-900">
                          {r.partyName}
                        </div>
                        <div className="text-[11px] text-slate-600">
                          [{r.fund}]
                          {r.headOfAccount ? ` • ${r.headOfAccount}` : ''}
                          {r.description ? ` — ${r.description}` : ''}
                        </div>
                      </td>
                      <td className="p-2 border-r border-slate-300 whitespace-nowrap">
                        {r.paymentMode}
                        {r.chequeOrRefNo ? ` (${r.chequeOrRefNo})` : ''}
                      </td>
                      <td className="p-2 border-r border-slate-300 text-right font-semibold text-emerald-700 print:text-black">
                        {r.receiptAmt > 0
                          ? `₹${r.receiptAmt.toLocaleString('en-IN')}`
                          : '-'}
                      </td>
                      <td className="p-2 border-r border-slate-300 text-right font-semibold text-red-700 print:text-black">
                        {r.paymentAmt > 0
                          ? `₹${r.paymentAmt.toLocaleString('en-IN')}`
                          : '-'}
                      </td>
                      <td className="p-2 text-right font-bold">
                        ₹{r.balance.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))
                )}

                {/* মোট হিসাবের সারি */}
                <tr className="bg-slate-100 print:bg-transparent font-extrabold border-t-2 border-slate-500">
                  <td
                    colSpan={4}
                    className="p-2 text-right border-r border-slate-300"
                  >
                    মোট হিসাব (Total):
                  </td>
                  <td className="p-2 text-right border-r border-slate-300 text-emerald-800 print:text-black">
                    ₹{totalReceipt.toLocaleString('en-IN')}
                  </td>
                  <td className="p-2 text-right border-r border-slate-300 text-red-800 print:text-black">
                    ₹{totalPayment.toLocaleString('en-IN')}
                  </td>
                  <td className="p-2 text-right text-indigo-900 print:text-black">
                    ₹{closingBalance.toLocaleString('en-IN')}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
