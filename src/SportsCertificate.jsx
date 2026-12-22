import React, { useState, useEffect } from 'react';
import { Printer, X, Edit3, Check } from 'lucide-react';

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
    sig1Title: '',
    sig2Title: '',
    sig3Title: '',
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
      sig1Title: signatures?.sig1Title || 'Sports Convener',
      sig2Title: signatures?.sig2Title || 'Secretary',
      sig3Title: signatures?.sig3Title || 'Teacher-in-Charge',
    });
  }, [winner, eventInfo, signatures]);

  if (!winner) return null;

  const handlePrint = () => {
    setIsEditing(false);
    setTimeout(() => window.print(), 100);
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-start py-12 bg-black/75 p-2 sm:p-4 overflow-y-auto print:static print:bg-white print:p-0">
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
              স্বাক্ষরের পদবি (Designations)
            </label>
            <input
              type="text"
              value={certData.sig1Title}
              onChange={(e) =>
                setCertData({ ...certData, sig1Title: e.target.value })
              }
              placeholder="Left Signature Title"
              className="w-full border rounded px-2 py-1"
            />
            <input
              type="text"
              value={certData.sig2Title}
              onChange={(e) =>
                setCertData({ ...certData, sig2Title: e.target.value })
              }
              placeholder="Middle Signature Title"
              className="w-full border rounded px-2 py-1"
            />
            <input
              type="text"
              value={certData.sig3Title}
              onChange={(e) =>
                setCertData({ ...certData, sig3Title: e.target.value })
              }
              placeholder="Right Signature Title"
              className="w-full border rounded px-2 py-1"
            />
          </div>
        </div>
      )}

      {/* A4 Landscape প্রিন্ট-রেডি সার্টিফিকেট কন্টেইনার */}
      <div
        id="printable-certificate"
        className="relative w-full max-w-[1050px] min-h-[700px] h-auto bg-[#FBF8F1] text-[#0F294A] shadow-2xl mx-auto p-2 sm:p-3 print:shadow-none print:max-w-none print:w-[297mm] print:h-[210mm] print:p-4 overflow-visible shrink-0 scale-[0.80] origin-top print:scale-100"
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
              padding: 12mm;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
          }
        `}</style>

        <div className="relative w-full h-full border-[3px] border-[#0F294A] p-1.5">
          <div className="relative w-full h-full border-[1.5px] border-[#C9A24B] p-1">
            <div className="relative w-full h-full border-[1px] border-[#8B1E24] flex flex-col justify-between items-center text-center px-3 sm:px-8 py-6 sm:py-10 overflow-visible">
              <div className="absolute top-1.5 left-1.5 w-8 h-8 border-t-2 border-l-2 border-[#C9A24B]" />
              <div className="absolute top-1.5 right-1.5 w-8 h-8 border-t-2 border-r-2 border-[#C9A24B]" />
              <div className="absolute bottom-1.5 left-1.5 w-8 h-8 border-b-2 border-l-2 border-[#C9A24B]" />
              <div className="absolute bottom-1.5 right-1.5 w-8 h-8 border-b-2 border-r-2 border-[#C9A24B]" />

              <img
                src={schoolLogo}
                alt="School Watermark"
                className="pointer-events-none select-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 sm:w-80 opacity-[0.05] object-contain"
              />

              {/* হেডার অংশ */}
              <div className="relative z-10 flex flex-col items-center">
                <img
                  src={schoolLogo}
                  alt="School Logo"
                  className="w-16 h-16 sm:w-20 sm:h-20 object-contain mb-2"
                />
                <h1
                  className="text-xl sm:text-3xl font-bold tracking-wider text-[#0F294A] uppercase"
                  style={{ fontFamily: "'Cinzel', Georgia, serif" }}
                >
                  SENPARA RADHARANI HIGH SCHOOL (H.S.)
                </h1>
                <p className="text-xs sm:text-sm text-[#0F294A]/80 tracking-wide mt-0.5">
                  Senpara, Karimpur, Nadia, West Bengal
                </p>

                <div className="flex items-center gap-3 my-3 w-64">
                  <div className="h-[1px] flex-1 bg-[#C9A24B]" />
                  <div className="w-2 h-2 rotate-45 bg-[#C9A24B]" />
                  <div className="h-[1px] flex-1 bg-[#C9A24B]" />
                </div>

                <h2
                  className="text-2xl sm:text-4xl font-bold tracking-widest text-[#8B1E24] uppercase"
                  style={{ fontFamily: "'Cinzel', Georgia, serif" }}
                >
                  CERTIFICATE OF MERIT
                </h2>

                <div className="mt-2 bg-[#0F294A] text-[#FBF8F1] border border-[#C9A24B] px-6 py-1 rounded-sm text-xs sm:text-sm tracking-widest uppercase font-semibold shadow-sm">
                  Annual Sports Meet - {certData.year}
                </div>
              </div>

              {/* মূল লেখা */}
              <div className="relative z-10 my-4 max-w-2xl w-full space-y-2 sm:space-y-3 text-[#0F294A]">
                <p className="text-sm sm:text-lg italic text-[#0F294A]/90">
                  This is to certify that
                </p>

                <div className="border-b-2 border-[#C9A24B] pb-1 px-4 inline-block min-w-[260px] sm:min-w-[400px]">
                  <p className="text-2xl sm:text-4xl font-bold text-[#0F294A]">
                    {certData.name}
                  </p>
                </div>

                <p className="text-xs sm:text-base font-medium text-[#0F294A]/85">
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

                <p className="text-sm sm:text-lg leading-relaxed pt-1">
                  has successfully secured{' '}
                  <span className="font-bold text-[#8B1E24] px-2 py-0.5 border border-[#C9A24B]/60 bg-[#C9A24B]/10 rounded">
                    {certData.position}
                  </span>{' '}
                  in{' '}
                  <span className="font-bold text-[#0F294A]">
                    &ldquo;{certData.eventName}&rdquo;
                  </span>
                  {certData.group ? ` (${certData.group})` : ''}
                  {certData.date ? ` held on ${certData.date}.` : '.'}
                </p>
              </div>

              {/* ফুটার অংশ */}
              <div className="relative z-10 w-full grid grid-cols-3 items-end gap-4 pt-4">
                <div className="flex flex-col items-center">
                  <div className="h-12 sm:h-14 flex items-end justify-center mb-1">
                    {signatures?.sig1Url && (
                      <img
                        src={signatures.sig1Url}
                        alt={certData.sig1Title}
                        className="max-h-full max-w-[140px] object-contain mix-blend-multiply contrast-125"
                      />
                    )}
                  </div>
                  <div className="w-36 sm:w-48 border-t border-[#0F294A]/70 pt-1">
                    <p className="text-xs sm:text-sm font-semibold text-[#0F294A]">
                      {certData.sig1Title}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-center">
                  <div className="h-12 sm:h-14 flex items-end justify-center mb-1">
                    {signatures?.sig2Url ? (
                      <img
                        src={signatures.sig2Url}
                        alt={certData.sig2Title}
                        className="max-h-full max-w-[140px] object-contain object-contain mix-blend-multiply contrast-125"
                      />
                    ) : (
                      <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-[#F3D786] via-[#C9A24B] to-[#9B7523] border-2 border-[#8B1E24]/40 flex items-center justify-center shadow-md">
                        <span className="text-[9px] font-bold text-[#0F294A] leading-tight uppercase">
                          SRHS
                          <br />
                          Seal
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="w-36 sm:w-48 border-t border-[#0F294A]/70 pt-1">
                    <p className="text-xs sm:text-sm font-semibold text-[#0F294A]">
                      {certData.sig2Title}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col items-center">
                  <div className="h-12 sm:h-14 flex items-end justify-center mb-1">
                    {signatures?.sig3Url && (
                      <img
                        src={signatures.sig3Url}
                        alt={certData.sig3Title}
                        className="max-h-full max-w-[140px] object-contain object-contain mix-blend-multiply contrast-125"
                      />
                    )}
                  </div>
                  <div className="w-36 sm:w-48 border-t border-[#0F294A]/70 pt-1">
                    <p className="text-xs sm:text-sm font-semibold text-[#0F294A]">
                      {certData.sig3Title}
                    </p>
                    <p className="text-[10px] sm:text-xs text-[#0F294A]/70">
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
