import React, { useState, useEffect } from 'react';
import {
  Printer,
  Save,
  PlusCircle,
  Trash2,
  FileText,
  RotateCcw,
} from 'lucide-react';
import {
  collection,
  addDoc,
  onSnapshot,
  deleteDoc,
  doc,
  query,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';

const FUND_OPTIONS = [
  'General Fund',
  'Development Fund',
  'Exam & Sports Fund',
  'Mid-Day Meal (MDM) Fund',
  'Samagra Shiksha / PBSSM Grant',
];

const PAYMENT_MODES = ['Cash', 'Cheque', 'Online / NEFT / UPI'];

const formatDate = (dateStr) => {
  if (!dateStr) return '-';
  const parts = String(dateStr).split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
};

export default function VoucherGenerator({ db, appId }) {
  const today = new Date().toISOString().split('T')[0];

  const [formData, setFormData] = useState({
    voucherNo: '',
    date: today,
    type: 'Payment', // 'Payment' বা 'Receipt'
    fund: 'General Fund',
    partyName: '', // কার নামে টাকা / কার কাছ থেকে প্রাপ্তি
    headOfAccount: '', // খাতের নাম (যেমন: Stationery, Electric Bill)
    amount: '',
    paymentMode: 'Cash',
    chequeOrRefNo: '',
    description: '',
  });
  const [customFunds, setCustomFunds] = useState([]);

  const [vouchers, setVouchers] = useState([]);
  const [saving, setSaving] = useState(false);

  // Firebase থেকে পুরোনো ভাউচারগুলো লোড করা (ইনডেক্স ছাড়াই কাজ করবে)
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
        // নতুন ভাউচারগুলো ওপরে দেখানোর জন্য সর্ট করা হচ্ছে
        list.sort((a, b) => {
          const timeA = a.createdAt?.seconds || 0;
          const timeB = b.createdAt?.seconds || 0;
          return timeB - timeA;
        });
        setVouchers(list);
      },
      (error) => {
        console.error('ভাউচার লোড করতে সমস্যা:', error);
      }
    );

    return () => unsub();
  }, [db, appId]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleReset = () => {
    setFormData({
      voucherNo: '',
      date: today,
      type: 'Payment',
      fund: 'General Fund',
      partyName: '',
      headOfAccount: '',
      amount: '',
      paymentMode: 'Cash',
      chequeOrRefNo: '',
      description: '',
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (
      !formData.voucherNo.trim() ||
      !formData.partyName.trim() ||
      !formData.amount
    ) {
      return alert(
        'অনুগ্রহ করে ভাউচার নম্বর, নাম এবং টাকার পরিমাণ অবশ্যই দিন।'
      );
    }

    setSaving(true);
    try {
      const colRef = collection(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        'school_vouchers'
      );
      await addDoc(colRef, {
        ...formData,
        amount: Number(formData.amount),
        createdAt: serverTimestamp(),
      });
      alert('ভাউচার সফলভাবে সেভ হয়েছে! এখন প্রিন্ট করতে পারেন।');
    } catch (err) {
      console.error(err);
      alert('সেভ করতে সমস্যা হয়েছে: ' + (err.message || err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('আপনি কি নিশ্চিত এই ভাউচারটি মুছে ফেলতে চান?')) return;
    try {
      await deleteDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'school_vouchers', id)
      );
    } catch (err) {
      console.error(err);
      alert('মুছে ফেলতে সমস্যা হয়েছে।');
    }
  };

  const handleLoadForPrint = (v) => {
    setFormData({
      voucherNo: v.voucherNo || '',
      date: v.date || today,
      type: v.type || 'Payment',
      fund: v.fund || 'General Fund',
      partyName: v.partyName || '',
      headOfAccount: v.headOfAccount || '',
      amount: v.amount || '',
      paymentMode: v.paymentMode || 'Cash',
      chequeOrRefNo: v.chequeOrRefNo || '',
      description: v.description || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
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

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-5 pt-2 pb-10 bg-slate-50 min-h-screen print:bg-white print:p-0">
      {/* হেডার ব্যানার (প্রিন্টে লুকিয়ে যাবে) */}
      <div className="print:hidden bg-indigo-700 text-white rounded-2xl px-4 py-2.5 mb-4 flex flex-wrap items-center justify-between gap-2 shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
            <FileText className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-base sm:text-lg leading-tight">
              Voucher Generator & Accounts
            </h1>
            <p className="text-[11px] sm:text-xs text-indigo-100">
              পেমেন্ট / রিসিট ভাউচার তৈরি, সেভ এবং A4 প্রিন্ট
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center gap-1.5 px-3.5 py-1.5 bg-white text-indigo-700 hover:bg-indigo-50 rounded-lg text-xs font-bold shadow-sm cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          Print Voucher
        </button>
      </div>

      {/* মূল গ্রিড: বাম পাশে ফর্ম, ডান পাশে লাইভ প্রিভিউ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* ১. ইনপুট ফর্ম (প্রিন্টে লুকানো থাকবে) */}
        <form
          onSubmit={handleSave}
          className="print:hidden bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3"
        >
          <div className="flex items-center justify-between border-b pb-2">
            <h2 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
              <PlusCircle className="w-4 h-4 text-indigo-600" />
              নতুন ভাউচার এন্ট্রি
            </h2>
            <button
              type="button"
              onClick={handleReset}
              className="text-xs text-slate-500 hover:text-indigo-600 flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                ভাউচারের ধরন
              </label>
              <select
                name="type"
                value={formData.type}
                onChange={handleChange}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
              >
                <option value="Payment">Payment (খরচ)</option>
                <option value="Receipt">Receipt (জমা)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                তারিখ (Date) *
              </label>
              <input
                type="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                ভাউচার নম্বর (V. No.) *
              </label>
              <input
                type="text"
                name="voucherNo"
                placeholder="যেমন: V-01/2026"
                value={formData.voucherNo}
                onChange={handleChange}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                টাকার পরিমাণ (₹) *
              </label>
              <input
                type="number"
                name="amount"
                placeholder="যেমন: 1500"
                value={formData.amount}
                onChange={handleChange}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              ফান্ড / ক্যাশবুক নির্বাচন করুন
            </label>
            <select
              name="fund"
              value={formData.fund}
              onChange={handleChange}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            >
              {Array.from(new Set([...FUND_OPTIONS, ...customFunds])).map(
                (f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                )
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {formData.type === 'Payment'
                ? 'যাকে টাকা দেওয়া হলো (Payee Name) *'
                : 'যার কাছ থেকে টাকা পাওয়া গেল (Received From) *'}
            </label>
            <input
              type="text"
              name="partyName"
              placeholder="নাম বা দোকানের নাম লিখুন"
              value={formData.partyName}
              onChange={handleChange}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              খাতের নাম (Head of Account)
            </label>
            <input
              type="text"
              name="headOfAccount"
              placeholder="যেমন: Stationery, Exam Paper, Electric Bill"
              value={formData.headOfAccount}
              onChange={handleChange}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                মাধ্যম (Mode)
              </label>
              <select
                name="paymentMode"
                value={formData.paymentMode}
                onChange={handleChange}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
              >
                {PAYMENT_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Cheque / Ref No. (যদি থাকে)
              </label>
              <input
                type="text"
                name="chequeOrRefNo"
                placeholder="ঐচ্ছিক"
                value={formData.chequeOrRefNo}
                onChange={handleChange}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              বিবরণ (Particulars / Being the amount...)
            </label>
            <textarea
              name="description"
              rows={2}
              placeholder="খরচ বা জমার সংক্ষিপ্ত বিবরণ লিখুন..."
              value={formData.description}
              onChange={handleChange}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? 'সেভ হচ্ছে...' : 'Save Voucher to Database'}
          </button>
        </form>

        {/* ২. লাইভ প্রিভিউ ও প্রিন্ট পেজ */}
        <div className="bg-white border-2 border-slate-800 p-6 rounded-lg shadow-sm print:border-2 print:border-black print:shadow-none print:rounded-none print:w-full">
          <div className="text-center border-b-2 border-slate-800 pb-3">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-wide">
              SENPARA RADHARANI HIGH SCHOOL (H.S.)
            </h2>
            <p className="text-xs text-slate-600">
              P.O.- Senpara, Karimpur, Dist.- Nadia, West Bengal | ESTD: 1970
            </p>
            <div className="inline-block mt-2 px-4 py-0.5 bg-slate-900 text-white text-xs font-bold uppercase tracking-widest rounded print:bg-transparent print:text-black print:border print:border-black">
              {formData.type === 'Payment'
                ? 'PAYMENT VOUCHER'
                : 'RECEIPT VOUCHER'}
            </div>
          </div>

          <div className="flex justify-between items-center text-xs sm:text-sm font-semibold mt-4 text-slate-800">
            <p>
              Voucher No.:{' '}
              <span className="font-bold">
                {formData.voucherNo || '__________'}
              </span>
            </p>
            <p>
              <span className="font-bold">
                {formData.date ? formatDate(formData.date) : '___________'}
              </span>
            </p>
          </div>

          <div className="text-xs sm:text-sm mt-2 text-slate-700">
            <p>
              <strong>Fund:</strong> {formData.fund}
            </p>
            {formData.headOfAccount && (
              <p className="mt-1">
                <strong>Head of Account:</strong> {formData.headOfAccount}
              </p>
            )}
          </div>

          <div className="mt-4 border border-slate-400 rounded print:rounded-none">
            <table className="w-full text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-400 print:bg-transparent">
                  <th className="p-2 text-left border-r border-slate-400">
                    Particulars / বিবরণ
                  </th>
                  <th className="p-2 text-right w-28">Amount (₹)</th>
                </tr>
              </thead>
              <tbody>
                <tr className="align-top min-h-[80px]">
                  <td className="p-3 border-r border-slate-400 space-y-2">
                    <p>
                      <strong>
                        {formData.type === 'Payment'
                          ? 'Paid to:'
                          : 'Received from:'}
                      </strong>{' '}
                      {formData.partyName || '________________________'}
                    </p>
                    <p className="text-slate-700 whitespace-pre-wrap">
                      {formData.description ||
                        'Being the amount paid/received towards...'}
                    </p>
                    <p className="text-xs text-slate-500 pt-2">
                      Mode: <strong>{formData.paymentMode}</strong>
                      {formData.chequeOrRefNo
                        ? ` (Ref/Chq: ${formData.chequeOrRefNo})`
                        : ''}
                    </p>
                  </td>
                  <td className="p-3 text-right font-bold text-base">
                    {formData.amount
                      ? `₹${Number(formData.amount).toLocaleString('en-IN')}`
                      : '₹0'}
                  </td>
                </tr>
                <tr className="border-t border-slate-400 bg-slate-50 print:bg-transparent font-bold">
                  <td className="p-2 text-right border-r border-slate-400">
                    Total Amount
                  </td>
                  <td className="p-2 text-right">
                    {formData.amount
                      ? `₹${Number(formData.amount).toLocaleString('en-IN')}`
                      : '₹0'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center text-[11px] sm:text-xs font-semibold text-slate-700 mt-14 pt-2">
            <div className="border-t border-slate-600 pt-1">
              Accountant / Clerk
            </div>
            <div className="border-t border-slate-600 pt-1">
              {formData.type === 'Payment'
                ? 'Passed by HM / TIC'
                : 'Verified by HM / TIC'}
            </div>
            <div className="border-t border-slate-600 pt-1">
              Receiver&apos;s Signature
            </div>
          </div>
        </div>
      </div>

      {/* ৩. সেভ করা ভাউচারের তালিকা (প্রিন্টে লুকানো থাকবে) */}
      <div className="print:hidden mt-6 bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
        <h3 className="font-bold text-slate-800 text-sm mb-3">
          সেভ করা ভাউচারের তালিকা ({vouchers.length} টি)
        </h3>

        {vouchers.length === 0 ? (
          <p className="text-xs text-slate-500">
            এখনো কোনো ভাউচার সেভ করা হয়নি।
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 border-b">
                  <th className="p-2">তারিখ</th>
                  <th className="p-2">V. No.</th>
                  <th className="p-2">ধরন</th>
                  <th className="p-2">ফান্ড</th>
                  <th className="p-2">নাম</th>
                  <th className="p-2 text-right">টাকা (₹)</th>
                  <th className="p-2 text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {vouchers.map((v) => (
                  <tr key={v.id} className="border-b hover:bg-slate-50">
                    <td className="p-2 whitespace-nowrap">{v.date}</td>
                    <td className="p-2 font-bold">{v.voucherNo}</td>
                    <td className="p-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          v.type === 'Payment'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {v.type}
                      </span>
                    </td>
                    <td className="p-2">{v.fund}</td>
                    <td className="p-2 font-medium">{v.partyName}</td>
                    <td className="p-2 text-right font-bold">
                      ₹{Number(v.amount).toLocaleString('en-IN')}
                    </td>
                    <td className="p-2 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleLoadForPrint(v)}
                          className="text-indigo-600 hover:underline font-semibold cursor-pointer"
                        >
                          View / Print
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(v.id)}
                          className="text-red-500 hover:text-red-700 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
