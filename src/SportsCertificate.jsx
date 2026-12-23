import React, { useState, useEffect } from 'react';
import { Printer, X, Edit3, Check, Award } from 'lucide-react';

export default function SportsCertificate({
  winner,
  eventInfo,
  signatures = {},
  schoolLogo = '/logo.png',
  onClose,
}) {
  const [isEditing, setIsEditing] = useState(false);

  // অটো-ফেচ হওয়া ডেটা লোকাল স্টেটে রাখা, যাতে প্রিন্টের আগে এডিট করা যায়
  const [certData, setCertData] = useState({
    name: '',
    isExStudent: false,
    studentClass: '',
    section: 'A',
    rollNo: '',
    admissionYear: '',
    position: '',
    eventName: '',
    group: '',
    year: '',
    date: '',
    sig1Name: 'Partha Pratim Biswas',
    sig1Title: "Teacher-In-Charge 'Games & Sports'",
    sig2Name: 'Atanu Ghosh',
    sig2Title: 'President of the M.C.',
    sig3Name: 'Tuya Mandal',
    sig3Title: 'Teacher-in-Charge',
  });

  useEffect(() => {
    if (!winner) return;
    setCertData({
      name: winner.name || '',
      isExStudent: Boolean(winner.isExStudent),
      studentClass: winner.studentClass || '',
      section: winner.section || 'A',
      rollNo: winner.rollNo || '',
      admissionYear: winner.admissionYear || '',
      position: winner.position || '1st Place',
      eventName: eventInfo?.eventName || 'Sports Event',
      group: eventInfo?.group || '',
      year: eventInfo?.year || String(new Date().getFullYear()),
      date: eventInfo?.date || '',
      sig1Name: signatures?.sig1Name || 'Partha Pratim Biswas',
      sig1Title: signatures?.sig1Title || "Teacher-In-Charge 'Games & Sports'",
      sig2Name: signatures?.sig2Name || 'Atanu Ghosh',
      sig2Title: signatures?.sig2Title || 'President of the M.C.',
      sig3Name: signatures?.sig3Name || 'Tuya Mandal',
      sig3Title: signatures?.sig3Title || 'Teacher-in-Charge',
    });
  }, [winner, eventInfo, signatures]);

  if (!winner) return null;

  const handlePrint = () => {
    setIsEditing(false);
    setTimeout(() => window.print(), 100);
  };

  // তারিখ DD/MM/YYYY ফরম্যাটে দেখানো
  const formattedDate = certData.date
    ? certData.date.includes('-')
      ? certData.date.split('-').reverse().join('/')
      : certData.date
    : '';

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-start py-10 bg-black/80 p-2 sm:p-4 overflow-y-auto print:static print:bg-white print:p-0">
      {/* প্রিন্টের সময় লুকানো কন্ট্রোল বার */}
      <div className="fixed top-4 right-4 z-50 flex flex-wrap gap-2 print:hidden">
        <button
          onClick={() => setIsEditing((prev) => !prev)}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg shadow-lg font-medium transition cursor-pointer ${
            isEditing
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
              : 'bg-amber-500 hover:bg-amber-600 text-white'
          }`}
        >
          {isEditing ? (
            <Check className="w-4 h-4" />
          ) : (
            <Edit3 className="w-4 h-4" />
          )}
          {isEditing ? 'Done Editing' : 'Edit Text'}
        </button>

        <button
          onClick={handlePrint}
          className="flex items-center gap-2 bg-[#0F294A] hover:bg-[#1a3e6e] text-white px-4 py-2 rounded-lg shadow-lg font-medium transition cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          Print / Save PDF
        </button>

        <button
          onClick={onClose}
          className="flex items-center gap-1 bg-white hover:bg-gray-100 text-gray-800 px-3 py-2 rounded-lg shadow-lg font-medium transition cursor-pointer"
        >
          <X className="w-4 h-4" />
          Close
        </button>
      </div>

      {/* অটো-ফেচ হওয়া তথ্য এডিট করার প্যানেল (প্রিন্টে দেখাবে না) */}
      {isEditing && (
        <div className="print:hidden fixed left-4 top-4 z-50 w-72 max-h-[88vh] overflow-y-auto bg-white rounded-xl shadow-2xl border border-slate-200 p-4 space-y-2.5 text-xs">
          <h3 className="font-bold text-sm text-[#0F294A] border-b pb-1.5">
            সার্টিফিকেটের লেখা এডিট করুন
          </h3>

          <div>
            <label className="font-semibold text-slate-600">বিজয়ীর নাম</label>
            <input
              type="text"
              value={certData.name}
              onChange={(e) =>
                setCertData({ ...certData, name: e.target.value })
              }
              className="w-full border rounded px-2 py-1 mt-0.5"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="font-semibold text-slate-600">
                স্থান (Position)
              </label>
              <input
                type="text"
                value={certData.position}
                onChange={(e) =>
                  setCertData({ ...certData, position: e.target.value })
                }
                className="w-full border rounded px-2 py-1 mt-0.5"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600">সাল (Year)</label>
              <input
                type="text"
                value={certData.year}
                onChange={(e) =>
                  setCertData({ ...certData, year: e.target.value })
                }
                className="w-full border rounded px-2 py-1 mt-0.5"
              />
            </div>
          </div>

          {!certData.isExStudent ? (
            <div className="grid grid-cols-3 gap-1.5">
              <div>
                <label className="font-semibold text-slate-600">Class</label>
                <input
                  type="text"
                  value={certData.studentClass}
                  onChange={(e) =>
                    setCertData({ ...certData, studentClass: e.target.value })
                  }
                  className="w-full border rounded px-2 py-1 mt-0.5"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-600">Sec</label>
                <input
                  type="text"
                  value={certData.section}
                  onChange={(e) =>
                    setCertData({ ...certData, section: e.target.value })
                  }
                  className="w-full border rounded px-2 py-1 mt-0.5"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-600">Roll</label>
                <input
                  type="text"
                  value={certData.rollNo}
                  onChange={(e) =>
                    setCertData({ ...certData, rollNo: e.target.value })
                  }
                  className="w-full border rounded px-2 py-1 mt-0.5"
                />
              </div>
            </div>
          ) : (
            <div>
              <label className="font-semibold text-slate-600">
                Batch / Admission Year
              </label>
              <input
                type="text"
                value={certData.admissionYear}
                onChange={(e) =>
                  setCertData({ ...certData, admissionYear: e.target.value })
                }
                className="w-full border rounded px-2 py-1 mt-0.5"
              />
            </div>
          )}

          <div>
            <label className="font-semibold text-slate-600">
              ইভেন্ট / খেলার নাম
            </label>
            <input
              type="text"
              value={certData.eventName}
              onChange={(e) =>
                setCertData({ ...certData, eventName: e.target.value })
              }
              className="w-full border rounded px-2 py-1 mt-0.5"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="font-semibold text-slate-600">গ্রুপ</label>
              <input
                type="text"
                value={certData.group}
                onChange={(e) =>
                  setCertData({ ...certData, group: e.target.value })
                }
                className="w-full border rounded px-2 py-1 mt-0.5"
              />
            </div>
            <div>
              <label className="font-semibold text-slate-600">তারিখ</label>
              <input
                type="text"
                value={certData.date}
                onChange={(e) =>
                  setCertData({ ...certData, date: e.target.value })
                }
                className="w-full border rounded px-2 py-1 mt-0.5"
              />
            </div>
          </div>

          <div className="border-t pt-2 space-y-1.5">
            <label className="block font-bold text-slate-700">
              স্বাক্ষরকারীর নাম ও পদবি
            </label>
            <input
              type="text"
              value={certData.sig1Name}
              onChange={(e) =>
                setCertData({ ...certData, sig1Name: e.target.value })
              }
              placeholder="Left Name"
              className="w-full border rounded px-2 py-1"
            />
            <input
              type="text"
              value={certData.sig1Title}
              onChange={(e) =>
                setCertData({ ...certData, sig1Title: e.target.value })
              }
              placeholder="Left Title"
              className="w-full border rounded px-2 py-1"
            />
            <input
              type="text"
              value={certData.sig2Name}
              onChange={(e) =>
                setCertData({ ...certData, sig2Name: e.target.value })
              }
              placeholder="Middle Name"
              className="w-full border rounded px-2 py-1 mt-1"
            />
            <input
              type="text"
              value={certData.sig2Title}
              onChange={(e) =>
                setCertData({ ...certData, sig2Title: e.target.value })
              }
              placeholder="Middle Title"
              className="w-full border rounded px-2 py-1"
            />
            <input
              type="text"
              value={certData.sig3Name}
              onChange={(e) =>
                setCertData({ ...certData, sig3Name: e.target.value })
              }
              placeholder="Right Name"
              className="w-full border rounded px-2 py-1 mt-1"
            />
            <input
              type="text"
              value={certData.sig3Title}
              onChange={(e) =>
                setCertData({ ...certData, sig3Title: e.target.value })
              }
              placeholder="Right Title"
              className="w-full border rounded px-2 py-1"
            />
          </div>
        </div>
      )}

      {/* A4 Landscape প্রিন্ট-রেডি গোল্ডেন সার্টিফিকেট কন্টেইনার */}
      <div
        id="printable-certificate"
        className="relative w-full max-w-[1050px] min-h-[700px] h-auto bg-gradient-to-br from-[#FFF9E6] via-[#F7E7B4] to-[#EED484] text-[#0F294A] shadow-2xl mx-auto p-3 sm:p-4 print:shadow-none print:max-w-none print:w-[297mm] print:h-[210mm] print:p-4 overflow-visible shrink-0 scale-[0.82] origin-top print:scale-100"
        style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
      >
        <style>{`
          @media print {
            @page {
              size: A4 landscape;
              margin: 0;
            }
            body * {
              visibility: hidden;
            }
            #printable-certificate,
            #printable-certificate * {
              visibility: visible;
            }
            #printable-certificate {
              position: fixed;
              left: 0;
              top: 0;
              width: 297mm;
              height: 210mm;
              margin: 0;
              padding: 10mm;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
          }
        `}</style>

        <div className="relative w-full h-full border-[5px] border-[#0F294A] p-1.5">
          <div className="relative w-full h-full border-[2px] border-[#9B7523] p-1">
            <div className="relative w-full h-full border-[1.5px] border-[#8B1E24] flex flex-col justify-between items-center text-center px-5 sm:px-10 py-5 sm:py-7 overflow-hidden">
              {/* চার কোণের ডেকোরেটিভ কর্নার */}
              <div className="absolute top-1.5 left-1.5 w-10 h-10 border-t-[3px] border-l-[3px] border-[#0F294A]" />
              <div className="absolute top-1.5 right-1.5 w-10 h-10 border-t-[3px] border-r-[3px] border-[#0F294A]" />
              <div className="absolute bottom-1.5 left-1.5 w-10 h-10 border-b-[3px] border-l-[3px] border-[#0F294A]" />
              <div className="absolute bottom-1.5 right-1.5 w-10 h-10 border-b-[3px] border-r-[3px] border-[#0F294A]" />

              {/* মাঝখানের বড় ও স্পষ্ট Athletic Watermark (SVG) */}
              <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center opacity-[0.10]">
                <svg
                  viewBox="0 0 200 200"
                  className="w-80 sm:w-[440px] text-[#0F294A]"
                  fill="currentColor"
                >
                  <circle cx="122" cy="40" r="14" />
                  <path d="M98 62c-10 4-24 14-32 24l-14-6c-4-2-9 0-11 4s0 9 4 11l20 8c3 1 7 0 9-2l12-12 10 20-26 32-24 6c-5 1-8 6-7 11 1 5 6 8 11 7l30-8c3-1 5-2 7-4l16-20 20 18-6 28c-1 5 2 10 7 11 5 1 10-2 11-7l8-34c1-4 0-8-3-10l-18-16 14-26 16 10c4 3 10 1 12-3 3-4 1-10-3-12l-24-14c-4-2-9-1-12 2l-10 16-8-18c-3-6-9-10-16-8z" />
                </svg>
              </div>

              {/* ১. হেডার অংশ: ওপরে পুরো চওড়ায় বড় স্কুলের নাম, নিচে দুই পাশে বড় রিবন ও লোগো */}
              <div className="relative z-10 w-full flex flex-col items-center">
                {/* সবার ওপরে অর্ধ-গোল (Arch) আকারে বড় ও রাজকীয় স্কুলের নাম */}
                <div className="w-full flex justify-center -mt-6 sm:-mt-8 -mb-6 sm:-mb-8 pointer-events-none">
                  {/* সবার ওপরে সোজা, বড় ও রাজকীয় এক-লাইনের স্কুলের নাম */}
                  <div className="w-full text-center px-2 mb-1">
                    <h1
                      className="text-2xl sm:text-[34px] md:text-[35px] font-extrabold tracking-[0.04em] text-[#0F294A] uppercase whitespace-nowrap leading-tight drop-shadow-sm"
                      style={{ fontFamily: "'Cinzel', Georgia, serif" }}
                    >
                      SENPARA RADHARANI HIGH SCHOOL (H.S.)
                    </h1>
                    {/* নামের নিচে পাতলা গোল্ডেন-মেরুন লাইন, যাতে নামটা ফুটে ওঠে */}
                    <div className="mx-auto mt-1 h-[2px] w-4/5 bg-gradient-to-r from-transparent via-[#C9A24B] to-transparent" />
                  </div>
                </div>

                {/* নিচে ৩টি অংশ: বামে বড় Award Ribbon, মাঝে ESTD/GOVT/CERTIFICATE, ডানে বড় School Logo */}
                <div className="w-full flex items-center justify-between gap-2 sm:gap-4 px-1 sm:px-4">
                  {/* বাম পাশ: বড় Award Symbol / Ribbon */}
                  <div className="w-20 sm:w-28 flex flex-col items-center shrink-0">
                    <div className="w-16 h-16 sm:w-22 sm:h-22 rounded-full bg-gradient-to-br from-[#FFF3C4] via-[#C9A24B] to-[#8C6214] border-[3px] border-[#0F294A] flex flex-col items-center justify-center shadow-lg text-[#0F294A]">
                      <Award className="w-7 h-7 sm:w-10 sm:h-10" />
                      <span className="text-[8px] sm:text-[9px] font-extrabold tracking-widest leading-none mt-0.5">
                        AWARD
                      </span>
                    </div>
                    <div className="flex gap-1.5 -mt-2">
                      <div className="w-4 h-7 sm:w-5 sm:h-9 bg-[#0F294A] [clip-path:polygon(0_0,100%_0,100%_100%,50%_75%,0_100%)]" />
                      <div className="w-4 h-7 sm:w-5 sm:h-9 bg-[#8B1E24] [clip-path:polygon(0_0,100%_0,100%_100%,50%_75%,0_100%)]" />
                    </div>
                  </div>

                  {/* মাঝখান: গর্জিয়াস ESTD, GOVT. SPONSORED ও CERTIFICATE OF MERIT */}
                  <div className="flex-1 flex flex-col items-center text-center min-w-0">
                    {/* লাইন ১: ESTD : 1970 */}
                    <div className="flex items-center justify-center gap-2.5">
                      <div className="h-[1.5px] w-10 sm:w-14 bg-gradient-to-r from-transparent to-[#8B1E24]" />
                      <span className="text-xs sm:text-sm font-extrabold tracking-[0.22em] text-[#8B1E24] uppercase">
                        ESTD : 1970
                      </span>
                      <div className="h-[1.5px] w-10 sm:w-14 bg-gradient-to-l from-transparent to-[#8B1E24]" />
                    </div>

                    {/* লাইন ২: গর্জিয়াস GOVT. SPONSORED ব্যাজ */}
                    <div className="mt-1.5">
                      <span className="inline-block px-6 py-0.5 rounded-full bg-gradient-to-r from-[#0F294A] via-[#1B4275] to-[#0F294A] border-[1.5px] border-[#C9A24B] text-[#FDE68A] text-[10px] sm:text-xs font-bold tracking-[0.22em] shadow uppercase">
                        GOVT. SPONSORED
                      </span>
                    </div>

                    <p className="text-[11px] sm:text-sm text-[#0F294A] font-semibold tracking-wide mt-1">
                      P.O. – Senpara, Karimpur, Dist. – Nadia, West Bengal
                    </p>

                    {/* ডেকোরেটিভ ডিভাইডার */}
                    <div className="flex items-center gap-3 my-2 w-64 sm:w-80">
                      <div className="h-[1.5px] flex-1 bg-[#8B1E24]/60" />
                      <div className="w-2.5 h-2.5 rotate-45 bg-[#C9A24B] border border-[#0F294A]" />
                      <div className="h-[1.5px] flex-1 bg-[#8B1E24]/60" />
                    </div>

                    {/* উজ্জ্বল মেরুন ও গোল্ডেন ছোঁয়ায় CERTIFICATE OF MERIT */}
                    <h2
                      className="text-2xl sm:text-[34pxl md:text-[38px] font-extrabold tracking-[0.06em] text-[#8B1E24] uppercase whitespace-nowrap drop-shadow-sm"
                      style={{ fontFamily: "'Cinzel', Georgia, serif" }}
                    >
                      CERTIFICATE OF MERIT
                    </h2>

                    <div className="mt-1.5 bg-gradient-to-r from-[#0F294A] via-[#183C6B] to-[#0F294A] text-[#FDE68A] border-[1.5px] border-[#C9A24B] px-7 py-1 rounded-sm text-xs sm:text-sm tracking-[0.18em] uppercase font-bold shadow">
                      Annual Sports Meet – {certData.year}
                    </div>
                  </div>

                  {/* ডান পাশ: বড় স্কুলের লোগো */}
                  <div className="w-20 sm:w-28 flex justify-center shrink-0">
                    <img
                      src={schoolLogo}
                      alt="School Logo"
                      className="w-16 h-16 sm:w-24 sm:h-24 object-contain rounded-full border-[3px] border-[#0F294A] bg-white p-0.5 shadow-lg"
                    />
                  </div>
                </div>
              </div>

              {/* ২. মূল লেখা */}
              <div className="relative z-10 my-2 max-w-3xl w-full space-y-2 text-[#0F294A]">
                <p className="text-sm sm:text-lg italic font-medium text-[#0F294A]">
                  This is to certify that
                </p>

                <div className="border-b-2 border-[#0F294A] pb-1 px-6 inline-block min-w-[260px] sm:min-w-[420px]">
                  <p className="text-2xl sm:text-4xl font-bold text-[#0F294A] tracking-wide">
                    {certData.name}
                  </p>
                </div>

                <p className="text-xs sm:text-base font-semibold text-[#0F294A]/90">
                  {certData.isExStudent
                    ? `(Ex-Student${
                        certData.admissionYear
                          ? ` | Batch: ${certData.admissionYear}`
                          : ''
                      })`
                    : `(Class: ${certData.studentClass || '-'} | Section: ${
                        certData.section || 'A'
                      } | Roll No: ${certData.rollNo || '-'})`}
                </p>

                <p className="text-sm sm:text-xl leading-relaxed pt-1">
                  has successfully secured{' '}
                  <span className="font-bold text-[#8B1E24] px-2.5 py-0.5 border border-[#8B1E24]/50 bg-white/60 rounded shadow-sm">
                    {certData.position}
                  </span>{' '}
                  in{' '}
                  <span className="font-bold text-[#0F294A]">
                    &ldquo;{certData.eventName}&rdquo;
                  </span>
                  {certData.group ? ` — ${certData.group}` : ''}
                  {formattedDate ? ` held on ${formattedDate}.` : '.'}
                </p>

                <p className="text-sm sm:text-lg italic font-semibold text-[#0F294A] pt-1 tracking-wide">
                  We wish him / her every success in future life.
                </p>
              </div>

              {/* ৩. ফুটার অংশ: ৩টি স্বাক্ষরের দাগ একদম সমান এক লাইনে */}
              <div className="relative z-10 w-full grid grid-cols-3 items-start gap-4 pt-2">
                {/* বাম পাশ */}
                <div className="flex flex-col items-center">
                  <div className="h-14 flex items-end justify-center mb-1">
                    {signatures?.sig1Url && (
                      <img
                        src={signatures.sig1Url}
                        alt={certData.sig1Title}
                        className="max-h-full max-w-[140px] object-contain mix-blend-multiply contrast-125"
                      />
                    )}
                  </div>
                  <div className="w-40 sm:w-56 border-t-[1.5px] border-[#0F294A] pt-1.5 text-center">
                    <p
                      className="text-sm sm:text-base font-bold text-[#0F294A] leading-snug"
                      style={{
                        fontFamily: "'Playfair Display', Georgia, serif",
                      }}
                    >
                      {certData.sig1Name}
                    </p>
                    <p className="text-xs sm:text-[13px] italic font-medium text-[#0F294A]/90 leading-tight">
                      {certData.sig1Title}
                    </p>
                  </div>
                </div>

                {/* মাঝখান */}
                <div className="flex flex-col items-center">
                  <div className="h-14 flex items-end justify-center mb-1">
                    {signatures?.sig2Url ? (
                      <img
                        src={signatures.sig2Url}
                        alt={certData.sig2Title}
                        className="max-h-full max-w-[140px] object-contain mix-blend-multiply contrast-125"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#F3D786] via-[#C9A24B] to-[#8C661A] border-2 border-[#0F294A] flex items-center justify-center shadow-md">
                        <span className="text-[9px] font-bold text-[#0F294A] leading-tight uppercase">
                          SRHS
                          <br />
                          Seal
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="w-40 sm:w-56 border-t-[1.5px] border-[#0F294A] pt-1.5 text-center">
                    <p
                      className="text-sm sm:text-base font-bold text-[#0F294A] leading-snug"
                      style={{
                        fontFamily: "'Playfair Display', Georgia, serif",
                      }}
                    >
                      {certData.sig2Name}
                    </p>
                    <p className="text-xs sm:text-[13px] italic font-medium text-[#0F294A]/90 leading-tight">
                      {certData.sig2Title}
                    </p>
                  </div>
                </div>

                {/* ডান পাশ */}
                <div className="flex flex-col items-center">
                  <div className="h-14 flex items-end justify-center mb-1">
                    {signatures?.sig3Url && (
                      <img
                        src={signatures.sig3Url}
                        alt={certData.sig3Title}
                        className="max-h-full max-w-[140px] object-contain mix-blend-multiply contrast-125"
                      />
                    )}
                  </div>
                  <div className="w-40 sm:w-56 border-t-[1.5px] border-[#0F294A] pt-1.5 text-center">
                    <p
                      className="text-sm sm:text-base font-bold text-[#0F294A] leading-snug"
                      style={{
                        fontFamily: "'Playfair Display', Georgia, serif",
                      }}
                    >
                      {certData.sig3Name}
                    </p>
                    <p className="text-xs sm:text-[13px] italic font-medium text-[#0F294A]/90 leading-tight">
                      {certData.sig3Title}
                    </p>
                    <p className="text-[10px] sm:text-[11px] font-medium text-[#0F294A]/80 leading-tight mt-0.5">
                      Senpara Radharani H.S.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
