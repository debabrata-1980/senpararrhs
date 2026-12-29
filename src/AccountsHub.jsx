import React, { useState } from 'react';
import { FileText, BookOpen, FileCheck, Landmark } from 'lucide-react';
import VoucherGenerator from './VoucherGenerator';
import CashBook from './CashBook';
import AuditUCModule from './AuditUCModule';
import BankReconciliation from './BankReconciliation';

export default function AccountsHub({ db, appId }) {
  const [subTab, setSubTab] = useState('voucher');

  return (
    <div className="w-full">
      {/* সাব-ট্যাব বাটন (প্রিন্টে লুকানো থাকবে) */}
      <div className="print:hidden flex flex-wrap justify-center items-center gap-4 sm:gap-8 my-4 px-3">
        {/* ১. Voucher Generator */}
        <button
          type="button"
          onClick={() => setSubTab('voucher')}
          className={`flex items-center gap-2.5 px-6 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer ${
            subTab === 'voucher'
              ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-lg shadow-indigo-500/30 scale-105 ring-2 ring-indigo-300'
              : 'bg-indigo-200 text-indigo-900 border-2 border-indigo-400 hover:bg-indigo-300'
          }`}
        >
          <FileText className="w-4 h-4 sm:w-5 sm:h-5" />
          Voucher Generator
        </button>

        {/* ২. Auto Cash Book */}
        <button
          type="button"
          onClick={() => setSubTab('cashbook')}
          className={`flex items-center gap-2.5 px-6 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer ${
            subTab === 'cashbook'
              ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-500/30 scale-105 ring-2 ring-emerald-300'
              : 'bg-emerald-200 text-emerald-900 border-2 border-emerald-400 hover:bg-emerald-300'
          }`}
        >
          <BookOpen className="w-4 h-4 sm:w-5 sm:h-5" />
          Auto Cash Book
        </button>

        {/* ৩. Audit & UC */}
        <button
          type="button"
          onClick={() => setSubTab('audit')}
          className={`flex items-center gap-2.5 px-6 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer ${
            subTab === 'audit'
              ? 'bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white shadow-lg shadow-purple-500/30 scale-105 ring-2 ring-purple-300'
              : 'bg-purple-200 text-purple-900 border-2 border-purple-400 hover:bg-purple-300'
          }`}
        >
          <FileCheck className="w-4 h-4 sm:w-5 sm:h-5" />
          Audit &amp; UC
        </button>
        {/* ৪. Bank Reconciliation */}
        <button
          type="button"
          onClick={() => setSubTab('brs')}
          className={`flex items-center gap-2.5 px-6 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer ${
            subTab === 'brs'
              ? 'bg-gradient-to-r from-sky-600 to-cyan-600 text-white shadow-lg shadow-sky-500/30 scale-105 ring-2 ring-sky-300'
              : 'bg-sky-200 text-sky-900 border-2 border-sky-400 hover:bg-sky-300'
          }`}
        >
          <Landmark className="w-4 h-4 sm:w-5 sm:h-5" />
          Bank BRS
        </button>
      </div>

      {/* সক্রিয় মডিউল */}
      {subTab === 'voucher' && <VoucherGenerator db={db} appId={appId} />}
      {subTab === 'cashbook' && <CashBook db={db} appId={appId} />}
      {subTab === 'audit' && <AuditUCModule db={db} appId={appId} />}
      {subTab === 'brs' && <BankReconciliation db={db} appId={appId} />}
    </div>
  );
}
