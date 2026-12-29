import React, { useState } from 'react';
import {
  FileText,
  Printer,
  Award,
  UserCheck,
  LogOut,
  Calendar,
  Mail,
  ShieldCheck,
  FilePlus,
  DoorOpen,
  Briefcase,
  ArrowRightCircle,
  CheckSquare,
  Users,
  AlertCircle,
  Settings,
} from 'lucide-react';

const formatDate = (dateStr) => {
  if (!dateStr) return '__________';
  const parts = String(dateStr).split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
};

const FORM_TYPES = [
  // Student
  { id: 'bonafide', label: 'Bonafide', group: 'Student', icon: Award },
  { id: 'character', label: 'Character', group: 'Student', icon: UserCheck },
  { id: 'tc', label: 'Transfer (TC)', group: 'Student', icon: LogOut },
  {
    id: 'ageproof',
    label: 'Age Proof / DOB',
    group: 'Student',
    icon: Calendar,
  },
  {
    id: 'scholarship',
    label: 'Scholarship',
    group: 'Student',
    icon: ShieldCheck,
  },
  {
    id: 'duplicate',
    label: 'Dup. Marksheet',
    group: 'Student',
    icon: FilePlus,
  },
  { id: 'gatepass', label: 'Gate Pass', group: 'Student', icon: DoorOpen },
  // Staff
  { id: 'leave', label: 'Staff Leave', group: 'Staff', icon: Calendar },
  { id: 'joining', label: 'Joining Report', group: 'Staff', icon: Briefcase },
  {
    id: 'release',
    label: 'Release Order',
    group: 'Staff',
    icon: ArrowRightCircle,
  },
  { id: 'noc', label: 'NOC', group: 'Staff', icon: CheckSquare },
  { id: 'service', label: 'Service Cert.', group: 'Staff', icon: Award },
  // Admin
  { id: 'forwarding', label: 'Forwarding Letter', group: 'Admin', icon: Mail },
  { id: 'mcmeeting', label: 'MC Meeting Notice', group: 'Admin', icon: Users },
  { id: 'benchsticker', label: 'Bench Stickers', group: 'Admin', icon: Award },

  {
    id: 'showcause',
    label: 'Show Cause Notice',
    group: 'Admin',
    icon: AlertCircle,
  },
  { id: 'sitting', label: 'Exam Sitting Plan', group: 'Admin', icon: Users },
  { id: 'examduty', label: 'Exam Duty List', group: 'Admin', icon: Calendar },
];

export default function SchoolFormsHub() {
  const [formType, setFormType] = useState('bonafide');
  const today = new Date().toISOString().split('T')[0];

  // প্যাড / লেটারহেড সেটিংস (যেকোনো সময় পরিবর্তনযোগ্য)
  const [showPad, setShowPad] = useState(true);
  const [padSettings, setPadSettings] = useState({
    mobile: '9609844233',
    email: 'senpararrhighschool@gmail.com',
    schoolName: 'SENPARA RADHARANI HIGH SCHOOL (H. S.)',
    category: 'Govt. Sponsored / Co-Education',
    indexLine: 'Index No. : D1-189   ☆   H.S. Code No. – 12351',
    addressLine:
      'P.O. – Senpara   ✧   P.S. – Karimpur   ✧   Dist. – Nadia   ✧   Pin – 741152',

    padTopGap: '0', // ছাপানো প্যাডে প্রিন্ট করতে চাইলে মার্জিন (mm) বাড়িয়ে নিন
  });

  // কমন তথ্য
  const [refNo, setRefNo] = useState('');
  const [issueDate, setIssueDate] = useState(today);

  // ছাত্র-ছাত্রীর তথ্য
  const [studentName, setStudentName] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [studentClass, setStudentClass] = useState('X');
  const [section, setSection] = useState('A');
  const [rollNo, setRollNo] = useState('');
  const [session, setSession] = useState('2026');
  const [dob, setDob] = useState('');
  const [address, setAddress] = useState('');
  const [purpose, setPurpose] = useState('Scholarship / Bank Account');
  const [leavingDate, setLeavingDate] = useState(today);
  const [leavingReason, setLeavingReason] = useState(
    'Higher Studies / Family Shift'
  );
  const [gateTime, setGateTime] = useState('01:30 PM');

  // শিক্ষক/স্টাফ তথ্য
  const [staffName, setStaffName] = useState('');
  const [designation, setDesignation] = useState('Assistant Teacher');
  const [subjectName, setSubjectName] = useState('');
  const [joiningDate, setJoiningDate] = useState(today);
  const [leaveType, setLeaveType] = useState('Casual Leave (CL)');
  const [leaveFrom, setLeaveFrom] = useState(today);
  const [leaveTo, setLeaveTo] = useState(today);
  const [totalDays, setTotalDays] = useState('1');
  const [leaveReason, setLeaveReason] = useState(
    'Urgent personal / family work'
  );
  const [targetOrg, setTargetOrg] = useState('');

  // অ্যাডমিন / মিটিং / নোটিশ
  const [toOfficer, setToOfficer] = useState(
    'The District Inspector of Schools (S.E.), Nadia\nKrishnagar, Nadia, West Bengal'
  );
  const [letterSubject, setLetterSubject] = useState('');
  const [bodyText, setBodyText] = useState(
    'With reference to the subject cited above, I am forwarding herewith the necessary documents for your kind perusal and necessary action.'
  );
  const [meetingDate, setMeetingDate] = useState(today);
  const [meetingTime, setMeetingTime] = useState('02:00 PM');
  const [meetingPlace, setMeetingPlace] = useState('School Office Room');
  const [agenda, setAgenda] = useState(
    '1. Confirmation of last meeting resolution.\n2. School Development & Audit review.\n3. Miscellaneous.'
  );
  // Exam Sitting Arrangement & Duty List
  const [examTitle, setExamTitle] = useState(
    'Annual / 3rd Summative Examination 2026'
  );
  const [sittingRows, setSittingRows] = useState([
    {
      room: 'Room 01',
      cls: 'Class X (A)',
      rollRange: 'Roll 1 – 30',
      total: '30',
      benches: '15',
    },
    {
      room: 'Room 02',
      cls: 'Class X (A) & IX (B)',
      rollRange: 'X: 31–45 | IX: 1–15',
      total: '30',
      benches: '15',
    },
  ]);
  const [dutyRows, setDutyRows] = useState([
    {
      date: '2026-12-05',
      time: '11:00 AM – 02:15 PM',
      room: 'Room 01',
      invigilator1: 'Teacher Name 1',
      invigilator2: 'Teacher Name 2',
    },
    {
      date: '2026-12-05',
      time: '11:00 AM – 02:15 PM',
      room: 'Room 02',
      invigilator1: 'Teacher Name 3',
      invigilator2: 'Teacher Name 4',
    },
  ]);

  // Bench Sticker Settings
  const [stickerClass, setStickerClass] = useState('Class X (A)');
  const [stickerRoom, setStickerRoom] = useState('Room 01');
  const [rollFrom, setRollFrom] = useState('1');
  const [rollTo, setRollTo] = useState('24');
  // Madhyamik Style Bench Sticker
  const [mpRollCode, setMpRollCode] = useState('10174B');
  const [mpExamLabel, setMpExamLabel] = useState(
    'MADHYAMIK PARIKSHA (S.E.) 2026'
  );
  const [mpPadDigits, setMpPadDigits] = useState(4); // যেমন 0001, 0002 (4 ডিজিট)
  const [customNoList, setCustomNoList] = useState(''); // যেমন: 101, 105, 112, 120

  const [stickerStyle, setStickerStyle] = useState('madhyamik'); // 'general' অথবা 'madhyamik'

  const isStudentForm = [
    'bonafide',
    'character',
    'tc',
    'ageproof',
    'scholarship',
    'duplicate',
    'gatepass',
  ].includes(formType);

  const isStaffForm = [
    'leave',
    'joining',
    'release',
    'noc',
    'service',
  ].includes(formType);

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-5 pt-2 pb-10 bg-slate-50 min-h-screen print:bg-white print:p-0">
      {/* হেডার ব্যানার (প্রিন্টে লুকানো) */}
      <div className="print:hidden bg-indigo-700 text-white rounded-2xl px-4 py-2.5 mb-3 flex flex-wrap items-center justify-between gap-2 shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
            <FileText className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-base sm:text-lg leading-tight">
              School Forms &amp; Certificates Hub (15 Ready Forms)
            </h1>
            <p className="text-[11px] sm:text-xs text-indigo-100">
              কাস্টম প্যাড/লেটারহেডসহ ১৫টি অফিসিয়াল ফরম ও A4 প্রিন্ট
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center gap-1.5 px-4 py-1.5 bg-white text-indigo-800 hover:bg-indigo-50 rounded-lg text-xs font-bold shadow-sm cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          Print Form
        </button>
      </div>

      {/* ফরম বাছাইয়ের বাটন (প্রিন্টে লুকানো) */}
      <div className="print:hidden bg-white rounded-2xl border border-slate-200 p-3 mb-4 shadow-sm space-y-2">
        {['Student', 'Staff', 'Admin'].map((grp) => (
          <div key={grp} className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 w-14">
              {grp}:
            </span>
            {FORM_TYPES.filter((f) => f.group === grp).map((item) => {
              const Icon = item.icon;
              const active = formType === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFormType(item.id)}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                    active
                      ? 'bg-indigo-700 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-indigo-50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* বাম দিক: প্যাড সেটিংস ও ইনপুট ফর্ম (প্রিন্টে লুকানো) */}
        <div className="print:hidden lg:col-span-4 space-y-3">
          {/* কাস্টম প্যাড সেটিংস */}
          <div className="bg-amber-50 rounded-2xl border border-amber-200 p-3 shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                <Settings className="w-3.5 h-3.5" />
                প্যাড / লেটারহেড সেটিংস
              </h2>
              <label className="flex items-center gap-1 text-[11px] font-bold text-amber-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showPad}
                  onChange={(e) => setShowPad(e.target.checked)}
                />
                প্যাড দেখাও
              </label>
            </div>
            {showPad ? (
              <div className="space-y-1.5">
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    placeholder="Mobile No."
                    value={padSettings.mobile}
                    onChange={(e) =>
                      setPadSettings({ ...padSettings, mobile: e.target.value })
                    }
                    className="w-full border border-amber-300 bg-white rounded-lg px-2 py-1 text-[11px] font-semibold outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Email Id"
                    value={padSettings.email}
                    onChange={(e) =>
                      setPadSettings({ ...padSettings, email: e.target.value })
                    }
                    className="w-full border border-amber-300 bg-white rounded-lg px-2 py-1 text-[11px] outline-none"
                  />
                </div>
                <input
                  type="text"
                  placeholder="স্কুলের নাম"
                  value={padSettings.schoolName}
                  onChange={(e) =>
                    setPadSettings({
                      ...padSettings,
                      schoolName: e.target.value,
                    })
                  }
                  className="w-full border border-amber-300 bg-white rounded-lg px-2 py-1 text-xs font-bold outline-none"
                />
                <input
                  type="text"
                  placeholder="Govt. Sponsored / Co-Education"
                  value={padSettings.category}
                  onChange={(e) =>
                    setPadSettings({ ...padSettings, category: e.target.value })
                  }
                  className="w-full border border-amber-300 bg-white rounded-lg px-2 py-1 text-[11px] outline-none"
                />
                <input
                  type="text"
                  placeholder="Index & H.S. Code"
                  value={padSettings.indexLine}
                  onChange={(e) =>
                    setPadSettings({
                      ...padSettings,
                      indexLine: e.target.value,
                    })
                  }
                  className="w-full border border-amber-300 bg-white rounded-lg px-2 py-1 text-[11px] outline-none"
                />
                <input
                  type="text"
                  placeholder="P.O., P.S., Dist., Pin"
                  value={padSettings.addressLine}
                  onChange={(e) =>
                    setPadSettings({
                      ...padSettings,
                      addressLine: e.target.value,
                    })
                  }
                  className="w-full border border-amber-300 bg-white rounded-lg px-2 py-1 text-[11px] outline-none"
                />
              </div>
            ) : (
              <div>
                <label className="block text-[10px] font-semibold text-amber-800 mb-1">
                  ছাপানো প্যাডের ওপরের ফাঁকা জায়গা (mm)
                </label>
                <input
                  type="number"
                  value={padSettings.padTopGap}
                  onChange={(e) =>
                    setPadSettings({
                      ...padSettings,
                      padTopGap: e.target.value,
                    })
                  }
                  placeholder="যেমন: 35"
                  className="w-full border border-amber-300 bg-white rounded-lg px-2 py-1 text-xs outline-none"
                />
              </div>
            )}
          </div>

          {/* তথ্য পূরণের ফর্ম */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2.5">
            <h2 className="text-xs font-bold text-slate-800 border-b border-slate-200 pb-1.5">
              তথ্য পূরণ করুন (Fill Details)
            </h2>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                  Ref / Memo No.
                </label>
                <input
                  type="text"
                  placeholder="45/SRHS/26"
                  value={refNo}
                  onChange={(e) => setRefNo(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-2 py-1 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                  Date
                </label>
                <input
                  type="date"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-2 py-1 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            {isStudentForm && (
              <>
                <input
                  type="text"
                  placeholder="Student Name"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs outline-none"
                />
                <input
                  type="text"
                  placeholder="Father's / Guardian's Name"
                  value={guardianName}
                  onChange={(e) => setGuardianName(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs outline-none"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="Class"
                    value={studentClass}
                    onChange={(e) => setStudentClass(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2 py-1 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Sec"
                    value={section}
                    onChange={(e) => setSection(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2 py-1 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Roll"
                    value={rollNo}
                    onChange={(e) => setRollNo(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2 py-1 text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Session"
                    value={session}
                    onChange={(e) => setSession(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2 py-1 text-xs"
                  />
                  <input
                    type="date"
                    title="Date of Birth"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2 py-1 text-xs"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Village / P.O. / Address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs outline-none"
                />
                {(formType === 'bonafide' ||
                  formType === 'scholarship' ||
                  formType === 'duplicate') && (
                  <input
                    type="text"
                    placeholder="Purpose / Exam Name"
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs outline-none"
                  />
                )}
                {formType === 'tc' && (
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={leavingDate}
                      onChange={(e) => setLeavingDate(e.target.value)}
                      className="border border-slate-300 rounded-lg px-2 py-1 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Reason"
                      value={leavingReason}
                      onChange={(e) => setLeavingReason(e.target.value)}
                      className="border border-slate-300 rounded-lg px-2 py-1 text-xs"
                    />
                  </div>
                )}
                {formType === 'gatepass' && (
                  <input
                    type="text"
                    placeholder="Departure Time (e.g. 01:30 PM)"
                    value={gateTime}
                    onChange={(e) => setGateTime(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                )}
              </>
            )}

            {isStaffForm && (
              <>
                <input
                  type="text"
                  placeholder="Teacher / Staff Name"
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Designation"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2 py-1 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Subject / Group"
                    value={subjectName}
                    onChange={(e) => setSubjectName(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2 py-1 text-xs"
                  />
                </div>
                {(formType === 'joining' ||
                  formType === 'service' ||
                  formType === 'release') && (
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                      Joining / Effective Date
                    </label>
                    <input
                      type="date"
                      value={joiningDate}
                      onChange={(e) => setJoiningDate(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-2 py-1 text-xs"
                    />
                  </div>
                )}
                {formType === 'noc' && (
                  <input
                    type="text"
                    placeholder="Purpose (Higher Studies / Passport / Loan)"
                    value={targetOrg}
                    onChange={(e) => setTargetOrg(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                  />
                )}
                {formType === 'leave' && (
                  <>
                    <select
                      value={leaveType}
                      onChange={(e) => setLeaveType(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-2 py-1 text-xs"
                    >
                      <option>Casual Leave (CL)</option>
                      <option>Medical Leave</option>
                      <option>Commuted Leave</option>
                      <option>Special / Duty Leave</option>
                    </select>
                    <div className="grid grid-cols-3 gap-1.5">
                      <input
                        type="date"
                        value={leaveFrom}
                        onChange={(e) => setLeaveFrom(e.target.value)}
                        className="border border-slate-300 rounded-lg px-1 py-1 text-[11px]"
                      />
                      <input
                        type="date"
                        value={leaveTo}
                        onChange={(e) => setLeaveTo(e.target.value)}
                        className="border border-slate-300 rounded-lg px-1 py-1 text-[11px]"
                      />
                      <input
                        type="number"
                        placeholder="Days"
                        value={totalDays}
                        onChange={(e) => setTotalDays(e.target.value)}
                        className="border border-slate-300 rounded-lg px-2 py-1 text-xs"
                      />
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Leave Reason"
                      value={leaveReason}
                      onChange={(e) => setLeaveReason(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-2 py-1 text-xs"
                    />
                  </>
                )}
              </>
            )}

            {formType === 'forwarding' && (
              <>
                <textarea
                  rows={2}
                  placeholder="To Officer / Address"
                  value={toOfficer}
                  onChange={(e) => setToOfficer(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-2 py-1 text-xs"
                />
                <input
                  type="text"
                  placeholder="Subject"
                  value={letterSubject}
                  onChange={(e) => setLetterSubject(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-2 py-1 text-xs"
                />
                <textarea
                  rows={4}
                  placeholder="Letter Body"
                  value={bodyText}
                  onChange={(e) => setBodyText(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-2 py-1 text-xs"
                />
              </>
            )}

            {formType === 'mcmeeting' && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    value={meetingDate}
                    onChange={(e) => setMeetingDate(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2 py-1 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Time (e.g. 02:00 PM)"
                    value={meetingTime}
                    onChange={(e) => setMeetingTime(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2 py-1 text-xs"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Venue"
                  value={meetingPlace}
                  onChange={(e) => setMeetingPlace(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-2 py-1 text-xs"
                />
                <textarea
                  rows={4}
                  placeholder="Agenda"
                  value={agenda}
                  onChange={(e) => setAgenda(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-2 py-1 text-xs"
                />
              </>
            )}

            {formType === 'showcause' && (
              <>
                <input
                  type="text"
                  placeholder="Recipient Name (Student / Staff)"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-2 py-1 text-xs"
                />
                <textarea
                  rows={4}
                  placeholder="Reason / Explanation required"
                  value={bodyText}
                  onChange={(e) => setBodyText(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-2 py-1 text-xs"
                />
              </>
            )}
            {(formType === 'sitting' || formType === 'examduty') && (
              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Exam Name (e.g. MP / 3rd Summative)"
                  value={examTitle}
                  onChange={(e) => setExamTitle(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-semibold"
                />

                {formType === 'sitting' && (
                  <div className="space-y-2">
                    {sittingRows.map((row, idx) => (
                      <div
                        key={idx}
                        className="p-2 bg-slate-50 border border-slate-200 rounded-lg space-y-1"
                      >
                        <div className="grid grid-cols-2 gap-1">
                          <input
                            type="text"
                            placeholder="Room No."
                            value={row.room}
                            onChange={(e) => {
                              const copy = [...sittingRows];
                              copy[idx].room = e.target.value;
                              setSittingRows(copy);
                            }}
                            className="border border-slate-300 rounded px-1.5 py-0.5 text-[11px]"
                          />
                          <input
                            type="text"
                            placeholder="Class / Sec"
                            value={row.cls}
                            onChange={(e) => {
                              const copy = [...sittingRows];
                              copy[idx].cls = e.target.value;
                              setSittingRows(copy);
                            }}
                            className="border border-slate-300 rounded px-1.5 py-0.5 text-[11px]"
                          />
                        </div>
                        <div className="grid grid-cols-3 gap-1">
                          <input
                            type="text"
                            placeholder="Roll Range"
                            value={row.rollRange}
                            onChange={(e) => {
                              const copy = [...sittingRows];
                              copy[idx].rollRange = e.target.value;
                              setSittingRows(copy);
                            }}
                            className="col-span-2 border border-slate-300 rounded px-1.5 py-0.5 text-[11px]"
                          />
                          <input
                            type="text"
                            placeholder="Total"
                            value={row.total}
                            onChange={(e) => {
                              const copy = [...sittingRows];
                              copy[idx].total = e.target.value;
                              setSittingRows(copy);
                            }}
                            className="border border-slate-300 rounded px-1.5 py-0.5 text-[11px]"
                          />
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        setSittingRows([
                          ...sittingRows,
                          {
                            room: `Room 0${sittingRows.length + 1}`,
                            cls: '',
                            rollRange: '',
                            total: '',
                            benches: '',
                          },
                        ])
                      }
                      className="w-full py-1 bg-indigo-100 text-indigo-800 rounded-lg text-[11px] font-bold hover:bg-indigo-200 cursor-pointer"
                    >
                      + আরও রুম যোগ করুন
                    </button>
                  </div>
                )}

                {formType === 'examduty' && (
                  <div className="space-y-2">
                    {dutyRows.map((row, idx) => (
                      <div
                        key={idx}
                        className="p-2 bg-slate-50 border border-slate-200 rounded-lg space-y-1"
                      >
                        <div className="grid grid-cols-2 gap-1">
                          <input
                            type="date"
                            value={row.date}
                            onChange={(e) => {
                              const copy = [...dutyRows];
                              copy[idx].date = e.target.value;
                              setDutyRows(copy);
                            }}
                            className="border border-slate-300 rounded px-1 py-0.5 text-[10px]"
                          />
                          <input
                            type="text"
                            placeholder="Room No."
                            value={row.room}
                            onChange={(e) => {
                              const copy = [...dutyRows];
                              copy[idx].room = e.target.value;
                              setDutyRows(copy);
                            }}
                            className="border border-slate-300 rounded px-1.5 py-0.5 text-[11px]"
                          />
                        </div>
                        <input
                          type="text"
                          placeholder="Time (e.g. 11:00 AM – 02:15 PM)"
                          value={row.time}
                          onChange={(e) => {
                            const copy = [...dutyRows];
                            copy[idx].time = e.target.value;
                            setDutyRows(copy);
                          }}
                          className="w-full border border-slate-300 rounded px-1.5 py-0.5 text-[11px]"
                        />
                        <div className="grid grid-cols-2 gap-1">
                          <input
                            type="text"
                            placeholder="Invigilator 1"
                            value={row.invigilator1}
                            onChange={(e) => {
                              const copy = [...dutyRows];
                              copy[idx].invigilator1 = e.target.value;
                              setDutyRows(copy);
                            }}
                            className="border border-slate-300 rounded px-1.5 py-0.5 text-[11px]"
                          />
                          <input
                            type="text"
                            placeholder="Invigilator 2"
                            value={row.invigilator2}
                            onChange={(e) => {
                              const copy = [...dutyRows];
                              copy[idx].invigilator2 = e.target.value;
                              setDutyRows(copy);
                            }}
                            className="border border-slate-300 rounded px-1.5 py-0.5 text-[11px]"
                          />
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        setDutyRows([
                          ...dutyRows,
                          {
                            date: today,
                            time: '11:00 AM – 02:15 PM',
                            room: '',
                            invigilator1: '',
                            invigilator2: '',
                          },
                        ])
                      }
                      className="w-full py-1 bg-indigo-100 text-indigo-800 rounded-lg text-[11px] font-bold hover:bg-indigo-200 cursor-pointer"
                    >
                      + আরও ডিউটি রো যোগ করুন
                    </button>
                  </div>
                )}
              </div>
            )}

            {formType === 'benchsticker' && (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-1.5 mb-1">
                  <button
                    type="button"
                    onClick={() => setStickerStyle('general')}
                    className={`py-1 rounded text-[11px] font-bold border cursor-pointer ${
                      stickerStyle === 'general'
                        ? 'bg-[#002060] text-white border-[#002060]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    General Style
                  </button>
                  <button
                    type="button"
                    onClick={() => setStickerStyle('madhyamik')}
                    className={`py-1 rounded text-[11px] font-bold border cursor-pointer ${
                      stickerStyle === 'madhyamik'
                        ? 'bg-[#002060] text-white border-[#002060]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    Madhyamik Style
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="Exam Name"
                  value={examTitle}
                  onChange={(e) => setExamTitle(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-semibold"
                />
                <input
                  type="text"
                  placeholder="Roll Code (e.g. 10174B)"
                  value={mpRollCode}
                  onChange={(e) => setMpRollCode(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-2 py-1 text-xs font-bold text-[#002060]"
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    placeholder="Class & Sec"
                    value={stickerClass}
                    onChange={(e) => setStickerClass(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2 py-1 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Room No."
                    value={stickerRoom}
                    onChange={(e) => setStickerRoom(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2 py-1 text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600">
                      Roll From
                    </label>
                    <input
                      type="number"
                      value={rollFrom}
                      onChange={(e) => setRollFrom(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-2 py-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600">
                      Roll To
                    </label>

                    <input
                      type="number"
                      value={rollTo}
                      onChange={(e) => setRollTo(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-2 py-1 text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-600">
                    অথবা আলাদা নম্বর দিন (কমা দিয়ে, যেমন: 12, 15, 21)
                  </label>
                  <input
                    type="text"
                    placeholder="ফাঁকা রাখলে From–To কাজ করবে"
                    value={customNoList}
                    onChange={(e) => setCustomNoList(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-2 py-1 text-xs"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ডান দিক: প্রিন্টযোগ্য A4 প্রিভিউ */}
        <div
          className="lg:col-span-8 bg-white rounded-2xl border border-slate-300 shadow-sm p-6 sm:p-10 print:border-none print:shadow-none print:p-2 min-h-[540px] flex flex-col justify-between"
          style={{
            paddingTop: !showPad
              ? `${Number(padSettings.padTopGap || 0)}mm`
              : undefined,
          }}
        >
          <div>
            {/* কাস্টম প্যাড / লেটারহেড */}
            {/* কাস্টম প্যাড / লেটারহেড (হুবহু Navy Blue ডিজাইন) */}
            {showPad && (
              <div className="border-b-4 border-double border-[#002060] pb-2.5 mb-4 text-[#002060]">
                <div className="flex flex-wrap justify-between items-center text-[11px] font-bold mb-1">
                  <span>Mob. – {padSettings.mobile}</span>
                  <span>
                    Email Id –{' '}
                    <span className="underline">{padSettings.email}</span>
                  </span>
                </div>
                <div className="text-center">
                  <h2
                    className="text-xl sm:text-2xl font-black tracking-wide uppercase text-[#002060]"
                    style={{
                      fontFamily: "'Georgia', 'Times New Roman', serif",
                      textShadow: '1.5px 1.5px 0px #cbd5e1',
                    }}
                  >
                    {padSettings.schoolName}
                  </h2>

                  <div className="inline-block bg-[#002060] text-white px-4 py-0.5 text-xs font-bold mt-1 mb-1">
                    {padSettings.category}
                  </div>
                  <p className="text-xs font-bold whitespace-pre-wrap">
                    {padSettings.indexLine}
                  </p>
                  <p className="text-xs font-bold whitespace-pre-wrap">
                    {padSettings.addressLine}
                  </p>
                </div>
              </div>
            )}

            {/* Memo & Date */}
            <div className="flex justify-between text-xs font-bold text-slate-800 mb-7">
              <div>Memo / Ref No.: {refNo || '_________________'}</div>
              <div>Date: {formatDate(issueDate)}</div>
            </div>

            {/* ১. Bonafide */}
            {formType === 'bonafide' && (
              <div className="space-y-4 text-sm leading-8 text-justify">
                <h3 className="text-center text-lg font-extrabold underline uppercase mb-5">
                  To Whom It May Concern
                </h3>
                <p>
                  This is to certify that{' '}
                  <strong>{studentName || '____________________'}</strong>, S/O
                  or D/O{' '}
                  <strong>{guardianName || '____________________'}</strong>,
                  residing at{' '}
                  <strong>{address || '____________________'}</strong>, is a
                  bonafide student of this institution reading in{' '}
                  <strong>Class {studentClass}</strong>, Section{' '}
                  <strong>{section}</strong>, Roll No.{' '}
                  <strong>{rollNo || '____'}</strong> during the session{' '}
                  <strong>{session}</strong>. His/Her Date of Birth as per
                  Admission Register is <strong>{formatDate(dob)}</strong>.
                </p>
                <p>
                  This certificate is issued for the purpose of{' '}
                  <strong>{purpose || 'official use'}</strong>.
                </p>
              </div>
            )}

            {/* ২. Character */}
            {formType === 'character' && (
              <div className="space-y-4 text-sm leading-8 text-justify">
                <h3 className="text-center text-lg font-extrabold underline uppercase mb-5">
                  Character Certificate
                </h3>
                <p>
                  This is to certify that{' '}
                  <strong>{studentName || '____________________'}</strong>, S/O
                  or D/O{' '}
                  <strong>{guardianName || '____________________'}</strong>,
                  Class <strong>{studentClass}</strong>, Sec{' '}
                  <strong>{section}</strong>, Roll{' '}
                  <strong>{rollNo || '____'}</strong> (Session{' '}
                  <strong>{session}</strong>), bears a{' '}
                  <strong>good moral character</strong>. During his/her stay in
                  this school, nothing adverse was found against him/her.
                </p>
                <p>I wish him/her every success in life.</p>
              </div>
            )}

            {/* ৩. TC */}
            {formType === 'tc' && (
              <div className="space-y-4">
                <h3 className="text-center text-lg font-extrabold underline uppercase mb-4">
                  Transfer / School Leaving Certificate
                </h3>
                <table className="w-full text-sm border-collapse border border-slate-500">
                  <tbody>
                    {[
                      ['1. Name of the Student', studentName || '-'],
                      ["2. Father's / Guardian's Name", guardianName || '-'],
                      ['3. Date of Birth', formatDate(dob)],
                      [
                        '4. Class & Session',
                        `Class ${studentClass} (${section}), Roll ${
                          rollNo || '-'
                        } — ${session}`,
                      ],
                      ['5. Date of Leaving', formatDate(leavingDate)],
                      ['6. Reason for Leaving', leavingReason || '-'],
                      ['7. Conduct & Character', 'Good'],
                    ].map(([k, v]) => (
                      <tr key={k} className="border-b border-slate-400">
                        <td className="p-2 font-bold border-r border-slate-400 w-1/2">
                          {k}
                        </td>
                        <td className="p-2">{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* ৪. Age Proof */}
            {formType === 'ageproof' && (
              <div className="space-y-4 text-sm leading-8 text-justify">
                <h3 className="text-center text-lg font-extrabold underline uppercase mb-5">
                  Age Proof / Date of Birth Certificate
                </h3>
                <p>
                  This is to certify that according to the School Admission
                  Register, the Date of Birth of{' '}
                  <strong>{studentName || '____________________'}</strong>, S/O
                  or D/O{' '}
                  <strong>{guardianName || '____________________'}</strong>,
                  reading in Class <strong>{studentClass}</strong> (Session{' '}
                  <strong>{session}</strong>), residing at{' '}
                  <strong>{address || '____________________'}</strong>, is{' '}
                  <strong>{formatDate(dob)}</strong>.
                </p>
              </div>
            )}

            {/* ৫. Scholarship */}
            {formType === 'scholarship' && (
              <div className="space-y-4 text-sm leading-8 text-justify">
                <h3 className="text-center text-lg font-extrabold underline uppercase mb-5">
                  Scholarship Recommendation Certificate
                </h3>
                <p>
                  Certified that{' '}
                  <strong>{studentName || '____________________'}</strong>, S/O
                  or D/O{' '}
                  <strong>{guardianName || '____________________'}</strong>, is
                  a regular bonafide student of Class{' '}
                  <strong>{studentClass}</strong>, Sec{' '}
                  <strong>{section}</strong>, Roll{' '}
                  <strong>{rollNo || '____'}</strong> during session{' '}
                  <strong>{session}</strong>. He/She is strongly recommended for{' '}
                  <strong>{purpose || 'Government Scholarship'}</strong>.
                </p>
              </div>
            )}

            {/* ৬. Duplicate Marksheet App */}
            {formType === 'duplicate' && (
              <div className="space-y-4 text-sm leading-7">
                <h3 className="text-center text-base font-extrabold underline uppercase mb-4">
                  Application for Duplicate Marksheet / Admit Card
                </h3>
                <p>To The Headmaster / Teacher-In-Charge,</p>
                <p className="text-justify">
                  Sir/Madam, I,{' '}
                  <strong>{studentName || '____________________'}</strong>, S/O
                  or D/O{' '}
                  <strong>{guardianName || '____________________'}</strong>,
                  student of Class <strong>{studentClass}</strong> (Session{' '}
                  <strong>{session}</strong>), earnestly request you to issue a
                  duplicate copy / forward my application for{' '}
                  <strong>{purpose || 'Marksheet / Admit Card'}</strong> as the
                  original has been lost/damaged.
                </p>
              </div>
            )}

            {/* ৭. Gate Pass */}
            {formType === 'gatepass' && (
              <div className="border-2 border-dashed border-slate-700 p-5 space-y-3 text-sm">
                <h3 className="text-center text-base font-extrabold uppercase underline">
                  Student Gate Pass / Early Leave Slip
                </h3>
                <p>
                  Student Name:{' '}
                  <strong>{studentName || '____________________'}</strong> |
                  Class:{' '}
                  <strong>
                    {studentClass} ({section})
                  </strong>{' '}
                  | Roll: <strong>{rollNo || '____'}</strong>
                </p>
                <p>
                  Guardian Name:{' '}
                  <strong>{guardianName || '____________________'}</strong>
                </p>
                <p>
                  Departure Time: <strong>{gateTime}</strong> | Date:{' '}
                  <strong>{formatDate(issueDate)}</strong>
                </p>
                <p>Permitted to leave school premises on guardian request.</p>
              </div>
            )}

            {/* ৮. Staff Leave */}
            {formType === 'leave' && (
              <div className="space-y-4 text-sm leading-7">
                <h3 className="text-center text-base font-extrabold underline uppercase mb-3">
                  Application for {leaveType}
                </h3>
                <p>
                  To The Headmaster / TIC,
                  <br />
                  Most respectfully, I,{' '}
                  <strong>{staffName || '____________________'}</strong>,{' '}
                  <strong>{designation}</strong> ({subjectName || 'General'}),
                  request you to grant me <strong>{totalDays} day(s)</strong>{' '}
                  {leaveType} from <strong>{formatDate(leaveFrom)}</strong> to{' '}
                  <strong>{formatDate(leaveTo)}</strong> due to{' '}
                  <strong>{leaveReason}</strong>.
                </p>
              </div>
            )}

            {/* ৯. Joining Report */}
            {formType === 'joining' && (
              <div className="space-y-4 text-sm leading-7">
                <h3 className="text-center text-base font-extrabold underline uppercase mb-3">
                  Joining Report
                </h3>
                <p className="text-justify">
                  Sir/Madam, I,{' '}
                  <strong>{staffName || '____________________'}</strong>,{' '}
                  <strong>{designation}</strong> ({subjectName || '-'}), do
                  hereby join my duty at this institution on{' '}
                  <strong>{formatDate(joiningDate)}</strong> (Forenoon /
                  Afternoon). Kindly accept my joining report.
                </p>
              </div>
            )}

            {/* ১০. Release Order */}
            {formType === 'release' && (
              <div className="space-y-4 text-sm leading-7">
                <h3 className="text-center text-base font-extrabold underline uppercase mb-3">
                  Release Order
                </h3>
                <p className="text-justify">
                  In pursuance of competent authority order,{' '}
                  <strong>{staffName || '____________________'}</strong>,{' '}
                  <strong>{designation}</strong> ({subjectName || '-'}), is
                  hereby released from this institution w.e.f.{' '}
                  <strong>{formatDate(joiningDate)}</strong> (Afternoon).
                </p>
              </div>
            )}

            {/* ১১. NOC */}
            {formType === 'noc' && (
              <div className="space-y-4 text-sm leading-8">
                <h3 className="text-center text-lg font-extrabold underline uppercase mb-4">
                  No Objection Certificate (NOC)
                </h3>
                <p className="text-justify">
                  This is to certify that this institution has{' '}
                  <strong>no objection</strong> if{' '}
                  <strong>{staffName || '____________________'}</strong>,{' '}
                  <strong>{designation}</strong>, proceeds for{' '}
                  <strong>
                    {targetOrg || 'Higher Studies / Passport / Loan'}
                  </strong>
                  , subject to prevailing government/school rules.
                </p>
              </div>
            )}

            {/* ১২. Service Certificate */}
            {formType === 'service' && (
              <div className="space-y-4 text-sm leading-8">
                <h3 className="text-center text-lg font-extrabold underline uppercase mb-4">
                  Service Certificate
                </h3>
                <p className="text-justify">
                  This is to certify that{' '}
                  <strong>{staffName || '____________________'}</strong> has
                  been serving as <strong>{designation}</strong> (
                  {subjectName || '-'}) in this school since{' '}
                  <strong>{formatDate(joiningDate)}</strong>. His/Her service is
                  satisfactory.
                </p>
              </div>
            )}

            {/* ১৩. Forwarding Letter */}
            {formType === 'forwarding' && (
              <div className="space-y-4 text-sm leading-7">
                <div className="whitespace-pre-line font-semibold">
                  To,
                  {'\n'}
                  {toOfficer}
                </div>
                <p>
                  <strong>Sub:</strong>{' '}
                  <span className="underline">
                    {letterSubject || '__________'}
                  </span>
                </p>
                <p className="whitespace-pre-line text-justify">
                  Sir / Madam,{'\n\n'}
                  {bodyText}
                </p>
              </div>
            )}

            {/* ১৪. MC Meeting Notice */}
            {formType === 'mcmeeting' && (
              <div className="space-y-4 text-sm leading-7">
                <h3 className="text-center text-lg font-extrabold underline uppercase mb-4">
                  Managing Committee Meeting Notice
                </h3>
                <p className="text-justify">
                  All respected members of the Managing Committee are requested
                  to attend the meeting scheduled on{' '}
                  <strong>{formatDate(meetingDate)}</strong> at{' '}
                  <strong>{meetingTime}</strong> at{' '}
                  <strong>{meetingPlace}</strong>.
                </p>
                <div className="pt-2">
                  <strong>Agenda:</strong>
                  <p className="whitespace-pre-line mt-1 pl-3">{agenda}</p>
                </div>
              </div>
            )}

            {/* ১৫. Show Cause Notice */}
            {formType === 'showcause' && (
              <div className="space-y-4 text-sm leading-7">
                <h3 className="text-center text-lg font-extrabold underline uppercase mb-4">
                  Show Cause / Explanation Notice
                </h3>
                <p>
                  To: <strong>{studentName || '____________________'}</strong>
                </p>
                <p className="whitespace-pre-line text-justify">{bodyText}</p>
                <p>
                  You are hereby directed to submit a written explanation within
                  3 (three) days from the receipt of this notice.
                </p>
              </div>
            )}
          </div>
          {/* ১৬. Exam Sitting Arrangement */}
          {formType === 'sitting' && (
            <div className="space-y-3">
              <div className="text-center">
                <h3 className="text-base font-extrabold underline uppercase text-[#002060]">
                  Examination Sitting Arrangement
                </h3>
                <p className="text-xs font-bold text-slate-800 mt-0.5">
                  {examTitle}
                </p>
              </div>
              <table className="w-full text-xs border-collapse border border-slate-700 mt-3">
                <thead>
                  <tr className="bg-[#002060] text-white">
                    <th className="p-2 border border-slate-600 text-left">
                      Room No.
                    </th>
                    <th className="p-2 border border-slate-600 text-left">
                      Class &amp; Sec
                    </th>
                    <th className="p-2 border border-slate-600 text-left">
                      Roll No. Range
                    </th>
                    <th className="p-2 border border-slate-600 text-center">
                      Total Candidates
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sittingRows.map((row, i) => (
                    <tr key={i} className="border-b border-slate-500">
                      <td className="p-2 border-r border-slate-500 font-bold">
                        {row.room}
                      </td>
                      <td className="p-2 border-r border-slate-500">
                        {row.cls}
                      </td>
                      <td className="p-2 border-r border-slate-500">
                        {row.rollRange}
                      </td>
                      <td className="p-2 text-center font-bold">{row.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ১৭. Exam Duty / Invigilation List */}
          {formType === 'examduty' && (
            <div className="space-y-3">
              <div className="text-center">
                <h3 className="text-base font-extrabold underline uppercase text-[#002060]">
                  Examination Invigilation / Duty Chart
                </h3>
                <p className="text-xs font-bold text-slate-800 mt-0.5">
                  {examTitle}
                </p>
              </div>
              <table className="w-full text-xs border-collapse border border-slate-700 mt-3">
                <thead>
                  <tr className="bg-[#002060] text-white">
                    <th className="p-2 border border-slate-600 text-left">
                      Date
                    </th>
                    <th className="p-2 border border-slate-600 text-left">
                      Time
                    </th>
                    <th className="p-2 border border-slate-600 text-left">
                      Room
                    </th>
                    <th className="p-2 border border-slate-600 text-left">
                      Invigilator 1
                    </th>
                    <th className="p-2 border border-slate-600 text-left">
                      Invigilator 2 / Sign
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {dutyRows.map((row, i) => (
                    <tr key={i} className="border-b border-slate-500">
                      <td className="p-2 border-r border-slate-500 font-semibold">
                        {formatDate(row.date)}
                      </td>
                      <td className="p-2 border-r border-slate-500">
                        {row.time}
                      </td>
                      <td className="p-2 border-r border-slate-500 font-bold">
                        {row.room}
                      </td>
                      <td className="p-2 border-r border-slate-500">
                        {row.invigilator1}
                      </td>
                      <td className="p-2">{row.invigilator2}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {formType === 'benchsticker' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-2">
              {(customNoList.trim()
                ? customNoList
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean)
                : Array.from(
                    {
                      length: Math.max(
                        0,
                        Number(rollTo) - Number(rollFrom) + 1
                      ),
                    },
                    (_, i) => Number(rollFrom) + i
                  )
              ).map((num) => {
                const formattedNo = String(num).padStart(mpPadDigits, '0');

                // মাধ্যমিক স্টাইল
                if (stickerStyle === 'madhyamik') {
                  return (
                    <div
                      key={num}
                      className="border-2 border-dashed border-[#002060] rounded-lg p-2.5 text-center bg-white break-inside-avoid"
                    >
                      <p className="text-[8px] font-bold text-slate-600 uppercase">
                        {mpExamLabel}
                      </p>
                      <p className="text-[10px] font-extrabold text-[#002060] uppercase border-b border-slate-300 pb-1 mb-1">
                        Senpara Radharani H.S.
                      </p>
                      <div className="grid grid-cols-2 gap-1 text-[11px] font-black text-[#002060] bg-slate-50 border border-[#002060] rounded p-1 my-1">
                        <div className="border-r border-[#002060]">
                          <span className="block text-[8px] font-semibold text-slate-500">
                            ROLL
                          </span>
                          {mpRollCode}
                        </div>
                        <div>
                          <span className="block text-[8px] font-semibold text-slate-500">
                            NO.
                          </span>
                          {formattedNo}
                        </div>
                      </div>
                      <div className="flex justify-between text-[10px] font-bold text-slate-800 mt-1">
                        <span>{stickerClass}</span>
                        <span className="text-[#002060]">{stickerRoom}</span>
                      </div>
                    </div>
                  );
                }

                // সাধারণ স্কুল স্টাইল
                return (
                  <div
                    key={num}
                    className="border-2 border-dashed border-[#002060] rounded-lg p-2.5 text-center bg-white break-inside-avoid"
                  >
                    <p className="text-[9px] font-bold text-[#002060] uppercase leading-tight">
                      SRHS (H.S.)
                    </p>
                    <p className="text-[9px] font-semibold text-slate-700 truncate">
                      {examTitle}
                    </p>
                    <div className="text-lg font-black text-[#002060] my-1 border-y border-slate-300 py-0.5">
                      Roll: {num}
                    </div>
                    <div className="flex justify-between text-[10px] font-bold text-slate-800">
                      <span>{stickerClass}</span>
                      <span>{stickerRoom}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* স্বাক্ষর */}
          <div className="mt-14 pt-4 flex justify-end text-center text-xs font-bold text-slate-900">
            <div className="w-60">
              <div className="border-t border-slate-700 pt-1">
                Headmaster / Teacher-In-Charge
                <div className="font-normal text-[10px]">
                  (With Official Seal &amp; Date)
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
