import React, { useState, useEffect, useMemo } from 'react';
import {
  Landmark,
  Printer,
  Save,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { collection, onSnapshot, doc, setDoc } from 'firebase/firestore';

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

export default function BankReconciliation({ db, appId }) {
  const [vouchers, setVouchers] = useState([]);
  const [openingBalances, setOpeningBalances] = useState({});
  const [customFunds, setCustomFunds] = useState([]);
  const [saving, setSaving] = useState(false);

  const [selectedFund, setSelectedFund] = useState('General Fund');
  const [asOnDate, setAsOnDate] = useState(
    new Date().toISOString().split('T')[0]
  );

  // রিকনসিলিয়েশন ইনপুট
  const [passbookBalance, setPassbookBalance] = useState('');
  const [unpresentedCheques, setUnpresentedCheques] = useState('');
  const [unclearedDeposits, setUnclearedDeposits] = useState('');
  const [bankInterest, setBankInterest] = useState('');
  const [bankCharges, setBankCharges] = useState('');
  const [notes, setNotes] = useState('');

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

  // ৪. সেভ করা BRS লোড (ফান্ড অনুযায়ী)
  useEffect(() => {
    if (!db || !appId || !selectedFund) return;
    const safeKey = selectedFund.replace(/[^a-zA-Z0-9]/g, '_');
    const brsRef = doc(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'school_settings',
      `brs_${safeKey}`
    );
    const unsub = onSnapshot(brsRef, (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        setPassbookBalance(d.passbookBalance ?? '');
        setUnpresentedCheques(d.unpresentedCheques ?? '');
        setUnclearedDeposits(d.unclearedDeposits ?? '');
        setBankInterest(d.bankInterest ?? '');
        setBankCharges(d.bankCharges ?? '');
        setNotes(d.notes ?? '');
        if (d.asOnDate) setAsOnDate(d.asOnDate);
      } else {
        setPassbookBalance('');
        setUnpresentedCheques('');
        setUnclearedDeposits('');
        setBankInterest('');
        setBankCharges('');
        setNotes('');
      }
    });
    return () => unsub();
  }, [db, appId, selectedFund]);

  // ক্যাশবুক ব্যালেন্স অটো হিসাব (asOnDate পর্যন্ত)
  const cashBookBalance = useMemo(() => {
    let bal = Number(openingBalances[selectedFund]) || 0;
    vouchers.forEach((v) => {
      if (v.fund !== selectedFund) return;
      if (asOnDate && v.date && v.date > asOnDate) return;
      const amt = Number(v.amount) || 0;
      bal += v.type === 'Receipt' ? amt : -amt;
    });
    return bal;
  }, [vouchers, openingBalances, selectedFund, asOnDate]);

  // রিকনসিলিয়েশন হিসাব
  const numPassbook = Number(passbookBalance) || 0;
  const numUnpresented = Number(unpresentedCheques) || 0;
  const numUncleared = Number(unclearedDeposits) || 0;
  const numInterest = Number(bankInterest) || 0;
  const numCharges = Number(bankCharges) || 0;

  const expectedPassbookBalance =
    cashBookBalance + numUnpresented + numInterest - numUncleared - numCharges;

  const difference = numPassbook - expectedPassbookBalance;
  const isMatched = passbookBalance !== '' && Math.abs(difference) < 0.01;

  // সেভ ফাংশন
  const handleSaveBRS = async () => {
    if (!db || !appId) return;
    setSaving(true);
    try {
      const safeKey = selectedFund.replace(/[^a-zA-Z0-9]/g, '_');
      const brsRef = doc(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        'school_settings',
        `brs_${safeKey}`
      );
      await setDoc(brsRef, {
        fund: selectedFund,
        asOnDate,
        passbookBalance,
        unpresentedCheques,
        unclearedDeposits,
        bankInterest,
        bankCharges,
        notes,
        updatedAt: new Date().toISOString(),
      });
      alert(`${selectedFund}-এর Bank Reconciliation সেভ হয়েছে!`);
    } catch (err) {
      console.error(err);
      alert('সেভ করতে সমস্যা হয়েছে।');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-5 pt-2 pb-10 bg-slate-50 min-h-screen print:bg-white print:p-0">
      {/* হেডার (প্রিন্টে লুকানো) */}
      <div className="print:hidden bg-sky-700 text-white rounded-2xl px-4 py-2.5 mb-4 flex flex-wrap items-center justify-between gap-2 shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
            <Landmark className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-base sm:text-lg leading-tight">
              Bank Reconciliation (BRS)
            </h1>
            <p className="text-[11px] sm:text-xs text-sky-100">
              ক্যাশবুকের সাথে ব্যাংকের পাসবুক ব্যালেন্স মিলিয়ে দেখুন
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveBRS}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-400 text-slate-900 hover:bg-amber-300 rounded-lg text-xs font-bold shadow-sm cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save BRS'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-white text-sky-800 hover:bg-sky-50 rounded-lg text-xs font-bold shadow-sm cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print BRS
          </button>
        </div>
      </div>

      {/* ইনপুট ফর্ম (প্রিন্টে লুকানো) */}
      <div className="print:hidden bg-white rounded-2xl border border-slate-200 p-4 mb-4 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              ফান্ড নির্বাচন করুন
            </label>
            <select
              value={selectedFund}
              onChange={(e) => setSelectedFund(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-sky-500"
            >
              {allFunds.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              তারিখ পর্যন্ত (As on Date)
            </label>
            <input
              type="date"
              value={asOnDate}
              onChange={(e) => setAsOnDate(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              পাসবুক ব্যালেন্স (Passbook Closing ₹)
            </label>
            <input
              type="number"
              placeholder="পাসবুকের ব্যালেন্স লিখুন"
              value={passbookBalance}
              onChange={(e) => setPassbookBalance(e.target.value)}
              className="w-full border border-sky-400 bg-sky-50/40 rounded-lg px-2.5 py-1.5 text-xs font-bold outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-slate-200">
          <div>
            <label className="block text-[11px] font-semibold text-emerald-700 mb-1">
              (+) Unpresented Cheques
            </label>
            <input
              type="number"
              placeholder="0"
              value={unpresentedCheques}
              onChange={(e) => setUnpresentedCheques(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-emerald-700 mb-1">
              (+) Bank Interest (Unrecorded)
            </label>
            <input
              type="number"
              placeholder="0"
              value={bankInterest}
              onChange={(e) => setBankInterest(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-red-700 mb-1">
              (-) Uncleared Deposits
            </label>
            <input
              type="number"
              placeholder="0"
              value={unclearedDeposits}
              onChange={(e) => setUnclearedDeposits(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-red-700 mb-1">
              (-) Bank Charges (Unrecorded)
            </label>
            <input
              type="number"
              placeholder="0"
              value={bankCharges}
              onChange={(e) => setBankCharges(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
        </div>

        <div className="mt-3">
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            মন্তব্য / চেক নম্বর (Optional Notes)
          </label>
          <input
            type="text"
            placeholder="যেমন: Cheque No. 458120 not yet presented"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>
      </div>

      {/* স্ট্যাটাস ব্যানার */}
      {passbookBalance !== '' && (
        <div
          className={`print:hidden mb-4 p-3 rounded-xl border flex items-center gap-2 text-xs font-bold ${
            isMatched
              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
              : 'bg-red-50 border-red-300 text-red-800'
          }`}
        >
          {isMatched ? (
            <>
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              অভিনন্দন! ক্যাশবুক ও ব্যাংক পাসবুকের ব্যালেন্স পুরোপুরি মিলে গেছে
              (Reconciled / Matched)।
            </>
          ) : (
            <>
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
              হিসাবে গরমিল রয়েছে! পার্থক্য (Difference): ₹
              {Math.abs(difference).toLocaleString('en-IN')}{' '}
              {difference > 0 ? '(পাসবুকে বেশি আছে)' : '(পাসবুকে কম আছে)'}
            </>
          )}
        </div>
      )}

      {/* প্রিন্টযোগ্য BRS টেবিল */}
      <div className="bg-white rounded-2xl border border-slate-300 shadow-sm p-5 sm:p-7 print:border-none print:shadow-none print:p-0">
        <div className="text-center border-b-2 border-slate-800 pb-3 mb-4">
          <h2 className="text-lg font-extrabold text-slate-900">
            SENPARA RADHARANI HIGH SCHOOL (H.S.)
          </h2>
          <p className="text-xs text-slate-700">
            P.O.- Senpara, Karimpur, Dist.- Nadia, West Bengal
          </p>
          <h3 className="text-sm font-bold mt-2 uppercase underline">
            Bank Reconciliation Statement (BRS)
          </h3>
          <p className="text-xs font-semibold text-slate-700 mt-0.5">
            Fund: {selectedFund} | As on: {formatDate(asOnDate)}
          </p>
        </div>

        <table className="w-full text-xs border-collapse border border-slate-400">
          <thead>
            <tr className="bg-slate-100 print:bg-transparent border-b border-slate-400">
              <th className="p-2 border-r border-slate-300 text-left">
                বিবরণ (Particulars)
              </th>
              <th className="p-2 text-right w-44">টাকা (₹)</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-slate-300 font-bold">
              <td className="p-2 border-r border-slate-300">
                Balance as per Cash Book (ক্যাশবুক অনুযায়ী ব্যালেন্স)
              </td>
              <td className="p-2 text-right">
                ₹{cashBookBalance.toLocaleString('en-IN')}
              </td>
            </tr>
            <tr className="border-b border-slate-300">
              <td className="p-2 border-r border-slate-300 text-emerald-800 print:text-black">
                Add (+): Cheques issued but not yet presented for payment
              </td>
              <td className="p-2 text-right">
                ₹{numUnpresented.toLocaleString('en-IN')}
              </td>
            </tr>
            <tr className="border-b border-slate-300">
              <td className="p-2 border-r border-slate-300 text-emerald-800 print:text-black">
                Add (+): Bank interest credited (not entered in Cash Book)
              </td>
              <td className="p-2 text-right">
                ₹{numInterest.toLocaleString('en-IN')}
              </td>
            </tr>
            <tr className="border-b border-slate-300">
              <td className="p-2 border-r border-slate-300 text-red-800 print:text-black">
                Less (-): Cheques / Cash deposited but not yet cleared
              </td>
              <td className="p-2 text-right">
                - ₹{numUncleared.toLocaleString('en-IN')}
              </td>
            </tr>
            <tr className="border-b border-slate-300">
              <td className="p-2 border-r border-slate-300 text-red-800 print:text-black">
                Less (-): Bank charges debited (not entered in Cash Book)
              </td>
              <td className="p-2 text-right">
                - ₹{numCharges.toLocaleString('en-IN')}
              </td>
            </tr>
            <tr className="bg-slate-50 print:bg-transparent font-bold border-t border-slate-500">
              <td className="p-2 border-r border-slate-300">
                Expected Balance as per Bank Passbook
              </td>
              <td className="p-2 text-right">
                ₹{expectedPassbookBalance.toLocaleString('en-IN')}
              </td>
            </tr>
            <tr className="border-b border-slate-400 font-bold">
              <td className="p-2 border-r border-slate-300">
                Actual Balance as per Bank Passbook
              </td>
              <td className="p-2 text-right">
                ₹{numPassbook.toLocaleString('en-IN')}
              </td>
            </tr>
            <tr className="bg-slate-100 print:bg-transparent font-extrabold border-t-2 border-slate-600">
              <td className="p-2 border-r border-slate-300">
                Difference (গরমিল)
              </td>
              <td className="p-2 text-right">
                {passbookBalance === ''
                  ? '-'
                  : `₹${difference.toLocaleString('en-IN')}`}
              </td>
            </tr>
          </tbody>
        </table>

        {notes && (
          <p className="text-xs text-slate-700 mt-3">
            <strong>Notes:</strong> {notes}
          </p>
        )}

        <div className="grid grid-cols-2 gap-10 mt-14 pt-4 text-center text-xs font-bold text-slate-800">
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
        </div>
      </div>
    </div>
  );
}
