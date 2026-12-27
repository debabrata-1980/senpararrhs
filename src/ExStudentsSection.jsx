import React from 'react';
import { doc, writeBatch } from 'firebase/firestore';
import { Edit2, FileDown, FileUp, Search, Trash2 } from 'lucide-react';
import {
  downloadExStudentTemplate,
  downloadNewStudentTemplate,
  getField,
  normYear,
} from './csvTemplates.js';

export default function ExStudentsSection({
  exColRef,
  exStudents,
  students = [],
  editingExId,
  setEditingExId,
  exAdmYear,
  setExAdmYear,
  exAdmSlNo,
  setExAdmSlNo,
  exAdmDate,
  setExAdmDate,
  exName,
  setExName,
  exFatherName,
  setExFatherName,
  exDob,
  setExDob,
  exAdmClass,
  setExAdmClass,
  exRegBookNo,
  setExRegBookNo,
  exRegPageNo,
  setExRegPageNo,
  exVillage,
  setExVillage,
  exPostOffice,
  setExPostOffice,
  exDistrict,
  setExDistrict,
  exLeavingClass,
  setExLeavingClass,
  exLastSession,
  setExLastSession,
  filterExYear,
  setFilterExYear,
  searchExQuery,
  setSearchExQuery,
  exDeleteSearch,
  setExDeleteSearch,
  exDeleteMatches,
  resetExForm,
  handleSaveExStudent,
  handleExCSVUpload,
  loadExStudentToCertificate,
  triggerExStudentDelete,
  showToast,
}) {
  const normText = (val) =>
    String(val || '')
      .trim()
      .toLowerCase();

  const normDob = (val) => {
    const s = normText(val).replace(/\//g, '-');
    const parts = s.split('-');
    if (parts.length !== 3) return s;

    let [a, b, c] = parts;
    // YYYY-MM-DD -> DD-MM-YYYY
    if (a.length === 4) {
      return `${c.padStart(2, '0')}-${b.padStart(2, '0')}-${a}`;
    }
    // DD-MM-YYYY -> 2-3-2010 কে 02-03-2010 বানাবে
    return `${a.padStart(2, '0')}-${b.padStart(2, '0')}-${c}`;
  };

  const findCurrentStudent = (ex) => {
    const exName = normText(ex.name);
    const exFather = normText(ex.fatherName);
    const exDob = normDob(ex.dob);

    const matches = students.filter((curr) => {
      const currName = normText(curr.name);
      const currFather = normText(curr.guardianName || curr.fatherName);
      const currDob = normDob(curr.dob);

      const nameMatch = exName !== '' && exName === currName;
      const fatherMatch = exFather !== '' && exFather === currFather;
      const dobMatch = exDob !== '' && exDob === currDob;

      return (
        (nameMatch && fatherMatch) ||
        (nameMatch && dobMatch) ||
        (fatherMatch && dobMatch)
      );
    });

    if (matches.length === 0) return null;

    // সবসময় সবচেয়ে নতুন সেশনটি (যেমন 2027) আগে দেখাবে
    matches.sort((a, b) => Number(b.session || 0) - Number(a.session || 0));
    return matches[0];
  };

  const uniqueExYears = Array.from(
    new Set(exStudents.map((e) => normYear(e.admissionYear)).filter(Boolean))
  ).sort(
    (a, b) =>
      (parseInt(String(b).split('-')[0], 10) || 0) -
      (parseInt(String(a).split('-')[0], 10) || 0)
  );

  const filteredExStudents = exStudents.filter((ex) => {
    const matchYear =
      filterExYear === 'ALL' || normYear(ex.admissionYear) === filterExYear;
    const q = searchExQuery.toLowerCase().trim();
    const matchQ =
      !q ||
      ex.name?.toLowerCase().includes(q) ||
      ex.fatherName?.toLowerCase().includes(q) ||
      String(ex.admissionSlNo || '')
        .toLowerCase()
        .includes(q) ||
      String(ex.admissionDate || '')
        .toLowerCase()
        .includes(q) ||
      String(ex.regBookNo || '')
        .toLowerCase()
        .includes(q) ||
      String(ex.regPageNo || '')
        .toLowerCase()
        .includes(q);
    return matchYear && matchQ;
  });

  const handleCleanDuplicateExStudents = async () => {
    const grouped = new Map();
    const toDelete = [];

    for (const ex of exStudents) {
      const yr = normYear(ex.admissionYear || '');
      const sl = String(ex.admissionSlNo || '').trim();
      const nm = String(ex.name || '')
        .trim()
        .toUpperCase();
      const key = sl ? `${yr}__${sl}` : `${yr}__${nm}`;

      if (!grouped.has(key)) {
        grouped.set(key, ex);
        continue;
      }

      const prev = grouped.get(key);
      const prevHasFather = Boolean(String(prev.fatherName || '').trim());
      const currHasFather = Boolean(String(ex.fatherName || '').trim());
      if (!prevHasFather && currHasFather) {
        toDelete.push(prev);
        grouped.set(key, ex);
      } else {
        toDelete.push(ex);
      }
    }

    const toNormalize = [];
    for (const ex of grouped.values()) {
      const cleanYr = normYear(ex.admissionYear || '');
      if (cleanYr && ex.admissionYear !== cleanYr) {
        toNormalize.push({ id: ex.id, admissionYear: cleanYr });
      }
    }

    if (toDelete.length === 0 && toNormalize.length === 0) {
      showToast('কোনো ডুপ্লিকেট রেকর্ড বা বাড়তি সাল পাওয়া যায়নি।');
      return;
    }

    if (
      !window.confirm(
        `${toDelete.length}টি ডুপ্লিকেট রেকর্ড মুছে ফেলা হবে এবং ${toNormalize.length}টি রেকর্ডের সাল এক ফরম্যাটে আনা হবে। এগোবেন?`
      )
    ) {
      return;
    }

    const ops = [
      ...toDelete.map((item) => ({ type: 'delete', id: item.id })),
      ...toNormalize.map((item) => ({
        type: 'update',
        id: item.id,
        admissionYear: item.admissionYear,
      })),
    ];

    const BATCH_SIZE = 450;
    const firestoreDb = exColRef.firestore;
    for (let i = 0; i < ops.length; i += BATCH_SIZE) {
      const chunk = ops.slice(i, i + BATCH_SIZE);
      const batch = writeBatch(firestoreDb);
      chunk.forEach((op) => {
        if (op.type === 'delete') {
          batch.delete(doc(exColRef, op.id));
        } else {
          batch.update(doc(exColRef, op.id), {
            admissionYear: op.admissionYear,
          });
        }
      });
      await batch.commit();
    }

    showToast(
      `${toDelete.length}টি ডুপ্লিকেট মোছা হয়েছে ও ${toNormalize.length}টি রেকর্ডের সাল ঠিক করা হয়েছে।`
    );
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-5">
      <div className="bg-white p-4 rounded-2xl border space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-2 border-b pb-3">
          <div>
            <h3 className="font-extrabold text-base text-indigo-950">
              {editingExId
                ? 'Edit Admission Register Record'
                : 'Add Admission Register Record (1970 Onwards)'}
            </h3>
            <p className="text-[11px] text-slate-600">
              CSV হেডার:{' '}
              <code className="bg-slate-100 px-1.5 py-0.5 rounded font-bold">
                AdmissionYear, AdmissionSlNo, DateOfAdmission, Name,
                FATHER&apos;S NAME, DOB, AdmissionClass, RegisterBookNo,
                RegisterPageNo, Village, PostOffice, District
              </code>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={downloadNewStudentTemplate}
              className="px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <FileDown className="w-4 h-4" /> New Student Model CSV
            </button>
            <button
              type="button"
              onClick={downloadExStudentTemplate}
              className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <FileDown className="w-4 h-4" /> Admission Register Model CSV
            </button>
            <label className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer flex items-center gap-1.5">
              <FileUp className="w-4 h-4" /> Bulk Upload Admission Register CSV
              <input
                type="file"
                accept=".csv"
                onChange={handleExCSVUpload}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={handleCleanDuplicateExStudents}
              className="px-3 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
            >
              Remove Duplicates
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSaveExStudent}
          className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 text-xs"
        >
          <div>
            <label className="block text-[11px] font-bold mb-1">
              Admission Year (সাল) *
            </label>
            <input
              type="text"
              required
              value={exAdmYear}
              onChange={(e) => setExAdmYear(e.target.value)}
              placeholder="e.g. 1992 - 1993"
              className="w-full px-3 py-2 border rounded-lg font-bold bg-amber-50/40"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">
              Admission Sl No (সিরিয়াল নং) *
            </label>
            <input
              type="text"
              value={exAdmSlNo}
              onChange={(e) => setExAdmSlNo(e.target.value)}
              placeholder="e.g. 142"
              className="w-full px-3 py-2 border rounded-lg font-bold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">
              Date of Admission (ভর্তির তারিখ)
            </label>
            <input
              type="text"
              value={exAdmDate}
              onChange={(e) => setExAdmDate(e.target.value)}
              placeholder="DD/MM/YYYY"
              className="w-full px-3 py-2 border rounded-lg font-semibold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">
              Student Name (নাম) *
            </label>
            <input
              type="text"
              required
              value={exName}
              onChange={(e) => setExName(e.target.value)}
              placeholder="Full Name"
              className="w-full px-3 py-2 border rounded-lg font-bold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">
              Father&apos;s Name (বাবার নাম) *
            </label>
            <input
              type="text"
              value={exFatherName}
              onChange={(e) => setExFatherName(e.target.value)}
              placeholder="Father Name"
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">
              Date of Birth (জন্মতারিখ)
            </label>
            <input
              type="text"
              value={exDob}
              onChange={(e) => setExDob(e.target.value)}
              placeholder="DD/MM/YYYY"
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">
              Admission Class (ভর্তির ক্লাস)
            </label>
            <input
              type="text"
              value={exAdmClass}
              onChange={(e) => setExAdmClass(e.target.value)}
              placeholder="e.g. V / VI / IX"
              className="w-full px-3 py-2 border rounded-lg font-bold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">
              Register Book No (রেজিস্টার খাতা নং)
            </label>
            <input
              type="text"
              value={exRegBookNo}
              onChange={(e) => setExRegBookNo(e.target.value)}
              placeholder="e.g. Vol-1 / Book-2"
              className="w-full px-3 py-2 border rounded-lg font-semibold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">
              Register Page No (খাতার পৃষ্ঠা নং)
            </label>
            <input
              type="text"
              value={exRegPageNo}
              onChange={(e) => setExRegPageNo(e.target.value)}
              placeholder="e.g. 45"
              className="w-full px-3 py-2 border rounded-lg font-semibold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">
              Village (গ্রাম)
            </label>
            <input
              type="text"
              value={exVillage}
              onChange={(e) => setExVillage(e.target.value)}
              placeholder="Village"
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">
              Post Office (ডাকঘর)
            </label>
            <input
              type="text"
              value={exPostOffice}
              onChange={(e) => setExPostOffice(e.target.value)}
              placeholder="P.O."
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">
              District (জেলা)
            </label>
            <input
              type="text"
              value={exDistrict}
              onChange={(e) => setExDistrict(e.target.value)}
              placeholder="Nadia"
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">
              Last Class (ছেড়ে যাওয়ার ক্লাস)
            </label>
            <input
              type="text"
              value={exLeavingClass}
              onChange={(e) => setExLeavingClass(e.target.value)}
              placeholder="e.g. X / XII"
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">
              Last Session (শেষ সেশন)
            </label>
            <input
              type="text"
              value={exLastSession}
              onChange={(e) => setExLastSession(e.target.value)}
              placeholder="e.g. 1997 - 1998"
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>
          <div className="flex items-end gap-2">
            <button
              type="submit"
              className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl"
            >
              {editingExId ? 'Update Record' : '+ Save to Register'}
            </button>
            {editingExId && (
              <button
                type="button"
                onClick={resetExForm}
                className="px-3 py-2.5 bg-slate-200 rounded-xl font-bold"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* WIDE SINGLE-PAGE TABLE WITH ALL 9 COLUMNS */}
      <div className="bg-white rounded-2xl border overflow-hidden">
        <div className="sticky top-0 z-20 p-3 border-b bg-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold text-indigo-950">
              Year:
            </span>
            <select
              value={filterExYear}
              onChange={(e) => setFilterExYear(e.target.value)}
              className="px-2.5 py-1.5 border-2 border-indigo-300 rounded-lg text-xs font-extrabold bg-white"
            >
              <option value="ALL">All Years ({exStudents.length})</option>
              {uniqueExYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>
          <div className="relative w-64 sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2" />
            <input
              type="text"
              value={searchExQuery}
              onChange={(e) => setSearchExQuery(e.target.value)}
              placeholder="Search Name, Father, Sl No, Adm Date, Book/Page..."
              className="w-full pl-9 pr-3 py-1.5 border rounded-lg text-xs bg-white"
            />
          </div>
        </div>

        <div className="w-full overflow-x-auto max-h-[580px] overflow-y-auto">
          <table className="w-full text-[11.5px] text-left border-collapse">
            <thead className="bg-indigo-950 text-white font-bold sticky top-0 z-10">
              <tr>
                <th className="px-2 py-2.5 whitespace-nowrap">Adm. Year</th>
                <th className="px-2 py-2.5 whitespace-nowrap">Adm. Sl No</th>
                <th className="px-2 py-2.5 whitespace-nowrap">Adm. Date</th>
                <th className="px-2 py-2.5 whitespace-nowrap">Name</th>
                <th className="px-2 py-2.5 whitespace-nowrap">
                  Father&apos;s Name
                </th>
                <th className="px-2 py-2.5 whitespace-nowrap">DOB</th>
                <th className="px-2 py-2.5 whitespace-nowrap">Adm. Class</th>
                <th className="px-2 py-2.5 whitespace-nowrap">Reg. Book No</th>
                <th className="px-2 py-2.5 whitespace-nowrap">Reg. Page No</th>
                <th className="px-2 py-2.5 whitespace-nowrap">
                  Current Status
                </th>
                <th className="px-2 py-2.5 text-center whitespace-nowrap">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filteredExStudents.length === 0 ? (
                <tr>
                  <td
                    colSpan={11}
                    className="p-6 text-center text-slate-500 font-semibold"
                  >
                    কোনো ভর্তি রেজিস্টারের রেকর্ড পাওয়া যায়নি। ওপরের ফর্ম বা CSV
                    আপলোড করে যুক্ত করুন।
                  </td>
                </tr>
              ) : (
                filteredExStudents.slice(0, 100).map((ex) => {
                  const currentMatch = findCurrentStudent(ex);
                  return (
                    <tr key={ex.id} className="hover:bg-amber-50">
                      <td className="px-2 py-2 font-extrabold text-indigo-900 whitespace-nowrap">
                        {normYear(ex.admissionYear)}
                      </td>
                      <td className="px-2 py-2 font-bold whitespace-nowrap">
                        {ex.admissionSlNo || '-'}
                      </td>
                      <td className="px-2 py-2 whitespace-nowrap">
                        {getField(ex, ['admissionDate', 'dateOfAdmission']) ||
                          '-'}
                      </td>
                      <td className="px-2 py-2 font-black text-slate-900">
                        {ex.name}
                      </td>
                      <td className="px-2 py-2">{ex.fatherName || '-'}</td>
                      <td className="px-2 py-2 whitespace-nowrap">
                        {ex.dob || '-'}
                      </td>
                      <td className="px-2 py-2 font-bold text-emerald-800 whitespace-nowrap">
                        {ex.admissionClass || '-'}
                      </td>
                      <td className="px-2 py-2 whitespace-nowrap">
                        {ex.regBookNo || '-'}
                      </td>
                      <td className="px-2 py-2 whitespace-nowrap">
                        {ex.regPageNo || '-'}
                      </td>
                      <td className="px-2 py-2 whitespace-nowrap">
                        {currentMatch ? (
                          <span className="inline-block px-2 py-1 text-[10.5px] font-bold rounded-lg bg-green-100 text-green-800 border border-green-300">
                            {currentMatch.studentClass || ''}
                            {currentMatch.section
                              ? ` - ${currentMatch.section}`
                              : ''}
                            {currentMatch.rollNo
                              ? ` | Roll: ${currentMatch.rollNo}`
                              : ''}
                            {currentMatch.session
                              ? ` (${currentMatch.session})`
                              : ''}
                          </span>
                        ) : (
                          <span className="inline-block px-2 py-1 text-[10.5px] font-bold rounded-lg bg-slate-100 text-slate-600 border border-slate-300">
                            Ex Student
                          </span>
                        )}
                      </td>

                      <td className="px-2 py-2 whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => loadExStudentToCertificate(ex)}
                            className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded text-[11px]"
                          >
                            Certificate
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingExId(ex.id);
                              setExAdmYear(normYear(ex.admissionYear || ''));
                              setExAdmSlNo(ex.admissionSlNo || '');
                              setExAdmDate(
                                ex.admissionDate || ex.dateOfAdmission || ''
                              );
                              setExName(ex.name || '');
                              setExFatherName(ex.fatherName || '');
                              setExDob(ex.dob || '');
                              setExAdmClass(ex.admissionClass || 'V');
                              setExRegBookNo(ex.regBookNo || '');
                              setExRegPageNo(ex.regPageNo || '');
                              setExVillage(ex.village || '');
                              setExPostOffice(ex.postOffice || 'Senpara');
                              setExDistrict(ex.district || 'Nadia');
                              setExLeavingClass(ex.leavingClass || 'X');
                              setExLastSession(ex.lastSession || '');
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded font-bold inline-flex items-center gap-1 text-[11px]"
                          >
                            <Edit2 className="w-3 h-3" /> Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* DEDICATED SAFE DELETE SECTION FOR EX-STUDENTS */}
      <div className="bg-red-50/60 p-5 rounded-2xl border-2 border-red-200 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-extrabold text-sm text-red-800 flex items-center gap-1.5">
              <Trash2 className="w-4 h-4" /> Delete Admission Register Record
              (Search &amp; Delete)
            </h4>
            <p className="text-[11px] text-slate-600">
              ভর্তি রেজিস্টারের কোনো ভুল এন্ট্রি মুছতে নিচে ছাত্রের নাম, বাবার
              নাম, সাল বা Adm. Sl No লিখে সার্চ করুন:
            </p>
          </div>
          {exDeleteSearch && (
            <button
              type="button"
              onClick={() => setExDeleteSearch('')}
              className="text-xs font-bold text-slate-600 underline"
            >
              Clear
            </button>
          )}
        </div>

        <input
          type="text"
          value={exDeleteSearch}
          onChange={(e) => setExDeleteSearch(e.target.value)}
          placeholder="ডিলিট করার জন্য  ছাত্রের নাম, বাবার নাম, সাল বা Sl No লিখুন..."
          className="w-full px-3.5 py-2 border border-red-300 rounded-xl text-xs bg-white font-semibold"
        />

        {exDeleteSearch.trim() !== '' && (
          <div className="bg-white rounded-xl border overflow-x-auto">
            {exDeleteMatches.length === 0 ? (
              <p className="p-3 text-xs text-center text-slate-500">
                কোনো রেকর্ড খুঁজে পাওয়া যায়নি।
              </p>
            ) : (
              <table className="w-full text-xs text-left">
                <thead className="bg-red-100 text-red-950 font-bold">
                  <tr>
                    <th className="p-2">Adm. Year</th>
                    <th className="p-2">Adm. Sl No</th>
                    <th className="p-2">Adm. Date</th>
                    <th className="p-2">Student Name</th>
                    <th className="p-2">Father&apos;s Name</th>
                    <th className="p-2">Book &amp; Page</th>
                    <th className="p-2 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {exDeleteMatches.map((ex) => (
                    <tr key={ex.id} className="hover:bg-red-50/50">
                      <td className="p-2 font-extrabold text-indigo-900">
                        {normYear(ex.admissionYear)}
                      </td>
                      <td className="p-2 font-bold">
                        {ex.admissionSlNo || '-'}
                      </td>
                      <td className="p-2">{ex.admissionDate || '-'}</td>
                      <td className="p-2 font-black">{ex.name}</td>
                      <td className="p-2">{ex.fatherName || '-'}</td>
                      <td className="p-2 text-[11px]">
                        Book: {ex.regBookNo || '-'}, Pg: {ex.regPageNo || '-'}
                      </td>
                      <td className="p-2 text-center">
                        <button
                          type="button"
                          onClick={() => triggerExStudentDelete(ex)}
                          className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg text-[11px] inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
