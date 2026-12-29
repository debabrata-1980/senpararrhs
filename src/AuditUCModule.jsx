import React, { useState, useEffect, useMemo } from 'react';
import { FileCheck, Printer, Filter, ClipboardList, Award } from 'lucide-react';
import { collection, onSnapshot, doc } from 'firebase/firestore';

const DEFAULT_FUNDS = [
  'General Fund',
  'Development Fund',
  'Exam & Sports Fund',
  'Mid-Day Meal (MDM) Fund',
  'Samagra Shiksha / PBSSM Grant',
];

const formatDate = (dateStr) => {
  if (!dateStr) return '-';
  const parts = String(dateStr).split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
};

export default function AuditUCModule({ db, appId }) {
  const [vouchers, setVouchers] = useState([]);
  const [openingBalances, setOpeningBalances] = useState({});
  const [customFunds, setCustomFunds] = useState([]);
  const [loading, setLoading] = useState(true);

  const [viewMode, setViewMode] = useState('audit'); // 'audit' | 'uc'
  const [selectedFund, setSelectedFund] = useState('General Fund');
  const [financialYear, setFinancialYear] = useState('2026-27');
  const [fromDate, setFromDate] = useState('2026-04-01');
  const [toDate, setToDate] = useState('2027-03-31');

  // UC-এর জন্য অতিরিক্ত তথ্য (প্রয়োজনমতো এডিট করা যাবে)
  const [memoNo, setMemoNo] = useState('');
  const [memoDate, setMemoDate] = useState('');
  const [sanctioningAuthority, setSanctioningAuthority] = useState(
    'D.P.O., PBSSM / D.I. of Schools (S.E.), Nadia'
  );
  const [purposeText, setPurposeText] = useState(
    'School Development, Maintenance & Academic Activities'
  );

  // ১. ভাউচার লোড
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
    const unsub = onSnapshot(colRef, (snap) => {
      setVouchers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, [db, appId]);

  // ২. ওপেনিং ব্যালেন্স লোড
  useEffect(() => {
    if (!db || !appId) return;
    const ref = doc(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'school_settings',
      'cashbook_opening_balances'
    );
    const unsub = onSnapshot(ref, (snap) => {
      if (snap.exists()) setOpeningBalances(snap.data() || {});
    });
    return () => unsub();
  }, [db, appId]);

  // ৩. কাস্টম ফান্ড লোড
  useEffect(() => {
    if (!db || !appId) return;
    const ref = doc(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'school_settings',
      'custom_funds'
    );
    const unsub = onSnapshot(ref, (snap) => {
      if (snap.exists() && Array.isArray(snap.data().list)) {
        setCustomFunds(snap.data().list);
      }
    });
    return () => unsub();
  }, [db, appId]);

  const allFunds = useMemo(
    () => Array.from(new Set([...DEFAULT_FUNDS, ...customFunds])),
    [customFunds]
  );

  // ফান্ড-ভিত্তিক অডিট সামারি হিসাব
  const fundSummary = useMemo(() => {
    return allFunds.map((fund) => {
      let opening = Number(openingBalances[fund]) || 0;
      let receipt = 0;
      let payment = 0;
      let count = 0;

      vouchers.forEach((v) => {
        if (v.fund !== fund) return;
        const amt = Number(v.amount) || 0;
        if (fromDate && v.date && v.date < fromDate) {
          opening += v.type === 'Receipt' ? amt : -amt;
          return;
        }
        if (toDate && v.date && v.date > toDate) return;

        count += 1;
        if (v.type === 'Receipt') receipt += amt;
        else payment += amt;
      });

      const closing = opening + receipt - payment;
      return { fund, opening, receipt, payment, closing, count };
    });
  }, [allFunds, vouchers, openingBalances, fromDate, toDate]);

  // গ্র্যান্ড টোটাল (অডিট রিপোর্ট)
  const grandTotal = useMemo(() => {
    return fundSummary.reduce(
      (acc, row) => ({
        opening: acc.opening + row.opening,
        receipt: acc.receipt + row.receipt,
        payment: acc.payment + row.payment,
        closing: acc.closing + row.closing,
        count: acc.count + row.count,
      }),
      { opening: 0, receipt: 0, payment: 0, closing: 0, count: 0 }
    );
  }, [fundSummary]);

  // নির্বাচিত ফান্ডের UC ডেটা
  const ucData = useMemo(() => {
    const found = fundSummary.find((f) => f.fund === selectedFund);
    return (
      found || {
        fund: selectedFund,
        opening: 0,
        receipt: 0,
        payment: 0,
        closing: 0,
        count: 0,
      }
    );
  }, [fundSummary, selectedFund]);

  const totalAvailable = ucData.opening + ucData.receipt;

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-5 pt-2 pb-10 bg-slate-50 min-h-screen print:bg-white print:p-0">
      {/* হেডার ব্যানার (প্রিন্টে লুকানো) */}
      <div className="print:hidden bg-purple-700 text-white rounded-2xl px-4 py-2.5 mb-4 flex flex-wrap items-center justify-between gap-2 shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
            <FileCheck className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-base sm:text-lg leading-tight">
              Auto Audit Report &amp; UC
            </h1>
            <p className="text-[11px] sm:text-xs text-purple-100">
              ফান্ড-ভিত্তিক অডিট সামারি ও সরকারি Utilization Certificate (A4
              প্রিন্ট)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center gap-1.5 px-3.5 py-1.5 bg-white text-purple-800 hover:bg-purple-50 rounded-lg text-xs font-bold shadow-sm cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          {viewMode === 'audit' ? 'Print Audit Report' : 'Print UC'}
        </button>
      </div>

      {/* মোড সুইচার + ফিল্টার (প্রিন্টে লুকানো) */}
      <div className="print:hidden bg-white rounded-2xl border border-slate-200 p-4 mb-4 shadow-sm">
        <div className="flex flex-wrap gap-2 mb-3 pb-3 border-b border-slate-200">
          <button
            type="button"
            onClick={() => setViewMode('audit')}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              viewMode === 'audit'
                ? 'bg-purple-700 text-white shadow'
                : 'bg-purple-100 text-purple-900 hover:bg-purple-200'
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            Fund-wise Audit Summary
          </button>

          <button
            type="button"
            onClick={() => setViewMode('uc')}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              viewMode === 'uc'
                ? 'bg-teal-700 text-white shadow'
                : 'bg-teal-100 text-teal-900 hover:bg-teal-200'
            }`}
          >
            <Award className="w-4 h-4" />
            Utilization Certificate (UC)
          </button>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-2">
          <Filter className="w-4 h-4 text-purple-600" />
          সময়সীমা ও তথ্য
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              আর্থিক বছর (F.Y.)
            </label>
            <input
              type="text"
              value={financialYear}
              onChange={(e) => setFinancialYear(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              শুরুর তারিখ (From)
            </label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-purple-500"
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
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          {viewMode === 'uc' && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                UC-এর জন্য ফান্ড বাছুন
              </label>
              <select
                value={selectedFund}
                onChange={(e) => setSelectedFund(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-teal-500"
              >
                {allFunds.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* UC-এর অতিরিক্ত ফিল্ড */}
        {viewMode === 'uc' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-3 pt-3 border-t border-slate-200">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Sanction / Memo No.
              </label>
              <input
                type="text"
                placeholder="যেমন: 123/PBSSM/2026"
                value={memoNo}
                onChange={(e) => setMemoNo(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Memo Date
              </label>
              <input
                type="date"
                value={memoDate}
                onChange={(e) => setMemoDate(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Sanctioning Authority
              </label>
              <input
                type="text"
                value={sanctioningAuthority}
                onChange={(e) => setSanctioningAuthority(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Purpose of Grant
              </label>
              <input
                type="text"
                value={purposeText}
                onChange={(e) => setPurposeText(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>
        )}
      </div>

      {/* প্রিন্টযোগ্য এরিয়া */}
      <div className="bg-white rounded-2xl border border-slate-300 shadow-sm p-5 sm:p-7 print:border-none print:shadow-none print:p-0">
        {loading ? (
          <p className="text-xs text-center text-slate-500 py-8">
            হিসাব লোড হচ্ছে...
          </p>
        ) : viewMode === 'audit' ? (
          /* ================= অডিট রিপোর্ট (Fund-wise Summary) ================= */
          <div>
            <div className="text-center border-b-2 border-slate-800 pb-3 mb-4">
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                SENPARA RADHARANI HIGH SCHOOL (H.S.)
              </h2>
              <p className="text-xs text-slate-700">
                P.O.- Senpara, Karimpur, Dist.- Nadia, West Bengal | ESTD: 1970
              </p>
              <p className="text-sm font-bold mt-2 uppercase tracking-wide text-purple-900 print:text-black">
                Fund-wise Receipts &amp; Payments Summary (Audit Statement)
              </p>
              <p className="text-xs font-semibold text-slate-700 mt-0.5">
                Financial Year: {financialYear} | Period:{' '}
                {fromDate ? formatDate(fromDate) : 'Start'} to{' '}
                {toDate ? formatDate(toDate) : 'Today'}
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse border border-slate-400">
                <thead>
                  <tr className="bg-slate-100 print:bg-transparent border-b border-slate-400 text-slate-900">
                    <th className="p-2 border-r border-slate-300 text-center w-10">
                      SL
                    </th>
                    <th className="p-2 border-r border-slate-300">
                      ফান্ডের নাম (Name of the Fund)
                    </th>
                    <th className="p-2 border-r border-slate-300 text-center">
                      ভাউচার সংখ্যা
                    </th>
                    <th className="p-2 border-r border-slate-300 text-right">
                      Opening Balance (₹)
                    </th>
                    <th className="p-2 border-r border-slate-300 text-right text-emerald-800 print:text-black">
                      Total Receipt (₹)
                    </th>
                    <th className="p-2 border-r border-slate-300 text-right text-red-800 print:text-black">
                      Total Payment (₹)
                    </th>
                    <th className="p-2 text-right font-bold">
                      Closing Balance (₹)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {fundSummary.map((row, idx) => (
                    <tr key={row.fund} className="border-b border-slate-300">
                      <td className="p-2 border-r border-slate-300 text-center">
                        {idx + 1}
                      </td>
                      <td className="p-2 border-r border-slate-300 font-bold text-slate-900">
                        {row.fund}
                      </td>
                      <td className="p-2 border-r border-slate-300 text-center">
                        {row.count}
                      </td>
                      <td className="p-2 border-r border-slate-300 text-right">
                        ₹{row.opening.toLocaleString('en-IN')}
                      </td>
                      <td className="p-2 border-r border-slate-300 text-right text-emerald-700 print:text-black">
                        ₹{row.receipt.toLocaleString('en-IN')}
                      </td>
                      <td className="p-2 border-r border-slate-300 text-right text-red-700 print:text-black">
                        ₹{row.payment.toLocaleString('en-IN')}
                      </td>
                      <td className="p-2 text-right font-bold">
                        ₹{row.closing.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-100 print:bg-transparent font-extrabold border-t-2 border-slate-600">
                    <td
                      colSpan={2}
                      className="p-2 border-r border-slate-300 text-right"
                    >
                      সর্বমোট (Grand Total):
                    </td>
                    <td className="p-2 border-r border-slate-300 text-center">
                      {grandTotal.count}
                    </td>
                    <td className="p-2 border-r border-slate-300 text-right">
                      ₹{grandTotal.opening.toLocaleString('en-IN')}
                    </td>
                    <td className="p-2 border-r border-slate-300 text-right text-emerald-800 print:text-black">
                      ₹{grandTotal.receipt.toLocaleString('en-IN')}
                    </td>
                    <td className="p-2 border-r border-slate-300 text-right text-red-800 print:text-black">
                      ₹{grandTotal.payment.toLocaleString('en-IN')}
                    </td>
                    <td className="p-2 text-right text-purple-900 print:text-black">
                      ₹{grandTotal.closing.toLocaleString('en-IN')}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* স্বাক্ষরের ঘর */}
            <div className="grid grid-cols-3 gap-6 mt-14 pt-4 text-center text-xs font-bold text-slate-800">
              <div>
                <div className="border-t border-slate-600 pt-1">
                  Accountant / Dealing Clerk
                </div>
              </div>
              <div>
                <div className="border-t border-slate-600 pt-1">
                  Headmaster / Teacher-In-Charge
                </div>
              </div>
              <div>
                <div className="border-t border-slate-600 pt-1">
                  Secretary / President (M.C.)
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* ================= Utilization Certificate (UC) ================= */
          <div className="max-w-3xl mx-auto">
            <div className="text-center border-b-2 border-slate-800 pb-3 mb-5">
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                SENPARA RADHARANI HIGH SCHOOL (H.S.)
              </h2>
              <p className="text-xs text-slate-700">
                P.O.- Senpara, Karimpur, Dist.- Nadia, West Bengal | ESTD: 1970
              </p>
              <h3 className="text-base font-extrabold mt-3 underline uppercase tracking-wide">
                Utilization Certificate (UC)
              </h3>
              <p className="text-xs font-semibold text-slate-700 mt-1">
                Financial Year: {financialYear} | Fund: {ucData.fund}
              </p>
            </div>

            <table className="w-full text-xs border-collapse border border-slate-500 mb-5">
              <thead>
                <tr className="bg-slate-100 print:bg-transparent border-b border-slate-500">
                  <th className="p-2 border-r border-slate-400 text-center w-12">
                    SL
                  </th>
                  <th className="p-2 border-r border-slate-400">
                    Sanction Letter / Memo No. &amp; Date
                  </th>
                  <th className="p-2 text-right w-40">Amount (₹)</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-slate-300">
                  <td className="p-2 border-r border-slate-400 text-center">
                    1
                  </td>
                  <td className="p-2 border-r border-slate-400">
                    Opening / Unspent Balance Brought Forward (as on{' '}
                    {fromDate ? formatDate(fromDate) : '-'})
                  </td>
                  <td className="p-2 text-right font-semibold">
                    ₹{ucData.opening.toLocaleString('en-IN')}
                  </td>
                </tr>
                <tr className="border-b border-slate-300">
                  <td className="p-2 border-r border-slate-400 text-center">
                    2
                  </td>
                  <td className="p-2 border-r border-slate-400">
                    Grant / Receipt Received during the period
                    {memoNo ? ` (Memo No.: ${memoNo}` : ''}
                    {memoDate
                      ? `, Date: ${formatDate(memoDate)})`
                      : memoNo
                      ? ')'
                      : ''}
                  </td>
                  <td className="p-2 text-right font-semibold">
                    ₹{ucData.receipt.toLocaleString('en-IN')}
                  </td>
                </tr>
                <tr className="bg-slate-50 print:bg-transparent font-bold border-t border-slate-500">
                  <td
                    colSpan={2}
                    className="p-2 border-r border-slate-400 text-right"
                  >
                    Total Available Fund (1 + 2):
                  </td>
                  <td className="p-2 text-right">
                    ₹{totalAvailable.toLocaleString('en-IN')}
                  </td>
                </tr>
                <tr className="border-t border-slate-400 font-bold">
                  <td
                    colSpan={2}
                    className="p-2 border-r border-slate-400 text-right"
                  >
                    Less: Total Expenditure / Utilized Amount:
                  </td>
                  <td className="p-2 text-right text-red-700 print:text-black">
                    ₹{ucData.payment.toLocaleString('en-IN')}
                  </td>
                </tr>
                <tr className="bg-slate-100 print:bg-transparent border-t-2 border-slate-600 font-extrabold">
                  <td
                    colSpan={2}
                    className="p-2 border-r border-slate-400 text-right"
                  >
                    Unspent / Closing Balance (as on{' '}
                    {toDate ? formatDate(toDate) : 'Today'}):
                  </td>
                  <td className="p-2 text-right text-teal-900 print:text-black">
                    ₹{ucData.closing.toLocaleString('en-IN')}
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="text-xs sm:text-sm leading-relaxed text-slate-800 space-y-3 text-justify">
              <p>
                Certified that out of{' '}
                <strong>₹{totalAvailable.toLocaleString('en-IN')}</strong>{' '}
                (Rupees in total available including opening balance of{' '}
                <strong>₹{ucData.opening.toLocaleString('en-IN')}</strong> and
                grant/receipt of{' '}
                <strong>₹{ucData.receipt.toLocaleString('en-IN')}</strong>)
                sanctioned by <strong>{sanctioningAuthority}</strong> under{' '}
                <strong>{ucData.fund}</strong> for the Financial Year{' '}
                <strong>{financialYear}</strong>, a sum of{' '}
                <strong>₹{ucData.payment.toLocaleString('en-IN')}</strong> has
                been utilized for the purpose of <strong>{purposeText}</strong>{' '}
                for which it was sanctioned, and that the balance of{' '}
                <strong>₹{ucData.closing.toLocaleString('en-IN')}</strong>{' '}
                remaining unspent at the end of the period has been carried
                forward to the next year / will be adjusted accordingly.
              </p>
              <p>
                Certified further that the expenditure has been incurred as per
                approved norms and all relevant vouchers ({ucData.count} nos.)
                are properly maintained in the school office for audit
                verification.
              </p>
            </div>

            {/* স্বাক্ষরের ঘর */}
            <div className="grid grid-cols-2 gap-10 mt-16 pt-4 text-center text-xs font-bold text-slate-800">
              <div>
                <div className="border-t border-slate-600 pt-1">
                  Headmaster / Teacher-In-Charge
                  <div className="font-normal text-[11px]">
                    (With Official Seal &amp; Date)
                  </div>
                </div>
              </div>
              <div>
                <div className="border-t border-slate-600 pt-1">
                  President / Secretary, Managing Committee
                  <div className="font-normal text-[11px]">
                    (Countersigned with Seal)
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
