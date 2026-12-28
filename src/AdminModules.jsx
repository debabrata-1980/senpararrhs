import React, { useState, useEffect } from 'react';
import {
  collection,
  doc,
  addDoc,
  setDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  Users,
  Printer,
  Download,
  Trash2,
  Edit2,
  Camera,
  FileUp,
  FileDown,
  Award,
  Plus,
  X,
  Image as ImageIcon,
  BookOpen,
  Calendar,
  Sparkles,
  Clock,
  RefreshCw,
  Database,
  CheckCircle2,
  History,
  Search,
  Settings,
} from 'lucide-react';
import ExStudentsSection from './ExStudentsSection.jsx';
import {
  downloadNewStudentTemplate,
  getField,
  normYear,
  parseCSVText,
} from './csvTemplates.js';

export const DEFAULT_FEE_HEADS = [
  { id: 'fh_1', label: 'Admission / Development Fee', amount: 240 },
  { id: 'fh_2', label: 'Library & Laboratory Fee', amount: 150 },
  { id: 'fh_3', label: 'Games, Sports & Cultural Fee', amount: 110 },
  { id: 'fh_4', label: 'Examination & Magazine Fee', amount: 200 },
];

export const DEFAULT_BANNER_SLIDES = [
  'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=1400&q=80',
  'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1400&q=80',
  'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1400&q=80',
];

export const CLASSES = ['V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
export const GENDERS = ['Male', 'Female', 'Other'];
export const CASTES = ['GENERAL', 'SC', 'ST', 'OBC-A', 'OBC-B'];
export const BLOOD_GROUPS = [
  '',
  'A+',
  'A-',
  'B+',
  'B-',
  'O+',
  'O-',
  'AB+',
  'AB-',
];
export const EXAM_TERMS = [
  '1st Summative Evaluation',
  '2nd Summative Evaluation',
  'Annual / Final Evaluation',
];
export const NOTICE_CATEGORIES = [
  'General Notice',
  'Exam Routine',
  'Holiday Notice',
  'Admission / Form',
  'Urgent',
];
export const DEFAULT_SUBJECTS = [
  { key: 'bengali', label: 'Bengali (1st Lang)' },
  { key: 'english', label: 'English (2nd Lang)' },
  { key: 'math', label: 'Mathematics' },
  { key: 'science', label: 'Physical & Life Sc.' },
  { key: 'social', label: 'History & Geography' },
];

export const ROUTINE_DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];
export const ROUTINE_PERIODS = [1, 2, 3, 4, 5, 6, 7, 8];

export function formatSessionForClass(cls, sessionStr) {
  const raw = String(sessionStr || '2026').trim();
  if (['XI', 'XII'].includes(cls)) {
    if (raw.includes('-')) return raw;
    const yr = parseInt(raw, 10);
    if (!isNaN(yr)) return `${yr}-${yr + 1}`;
  }
  return raw;
}

export function getSectionsForClass(cls) {
  if (cls === 'X') return ['A', 'A-OLD'];
  return ['V', 'VI', 'VII', 'VIII', 'IX'].includes(cls) ? ['A', 'B'] : ['A'];
}

export function getNextClass(cls) {
  const idx = CLASSES.indexOf(cls);
  if (idx === -1 || idx === CLASSES.length - 1) return 'PASSED OUT';
  return CLASSES[idx + 1];
}

export function getCardValidity(cls, sessionStr) {
  const yr = parseInt(String(sessionStr).split('-')[0], 10) || 2026;
  if (['XI', 'XII'].includes(cls)) {
    return `Session ${yr}-${yr + 1}`;
  }
  return cls === 'X' ? `31st April ${yr + 1}` : `Session ${yr}`;
}

export function compressImageToBase64(file, maxWidth = 800, maxHeight = 600) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = reject;
      img.src = event.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ============================================================================
// 1. PUBLIC DASHBOARD CONTENT MANAGER
// ============================================================================
export function PublicPortalManagerModule({
  db,
  appId,
  schoolInfo,
  galleryItems,
  teachersList,
  subjectsList,
  formsList = [],
  holidaysList = [],
  showToast,
  setConfirmModal,
}) {
  const [bannerSlides, setBannerSlides] = useState(() => {
    const arr = [
      ...(schoolInfo.heroBanners && schoolInfo.heroBanners.length > 0
        ? schoolInfo.heroBanners
        : DEFAULT_BANNER_SLIDES),
    ];
    while (arr.length < 4) arr.push('');
    return arr.slice(0, 4);
  });

  const [gTitle, setGTitle] = useState('');
  const [gDate, setGDate] = useState(new Date().toISOString().split('T')[0]);
  const [gImage, setGImage] = useState('');

  const [editingTeacherId, setEditingTeacherId] = useState(null);
  const [tName, setTName] = useState('');
  const [tDesig, setTDesig] = useState('Assistant Teacher');
  const [tSubject, setTSubject] = useState('');
  const [tPhoto, setTPhoto] = useState('');
  const [tCategory, setTCategory] = useState('Regular');
  const [tPin, setTPin] = useState('');
  const [tClTotal, setTClTotal] = useState(14);
  const [tMlOpening, setTMlOpening] = useState(0);
  const [tMlYearly, setTMlYearly] = useState(10);

  const [editingSubId, setEditingSubId] = useState(null);
  const [sName, setSName] = useState('');
  const [sTargetClass, setSTargetClass] = useState('V');
  const [sStream, setSStream] = useState('Core');

  const [fContent, setFContent] = useState('');
  const [fDate, setFDate] = useState(new Date().toISOString().split('T')[0]);
  const [fUrl, setFUrl] = useState('');
  const [fFileName, setFFileName] = useState('');

  const [hDate, setHDate] = useState('');
  const [hDay, setHDay] = useState('');
  const [hOccasion, setHOccasion] = useState('');
  const [hDaysCount, setHDaysCount] = useState('1');

  const baseCol = (colName) =>
    collection(db, 'artifacts', appId, 'public', 'data', colName);

  const handleSlideUpload = async (idx, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const base64 = await compressImageToBase64(file, 1200, 550);
    setBannerSlides((prev) => {
      const updated = [...prev];
      updated[idx] = base64;
      return updated;
    });
    showToast(`Slide #${idx + 1} photo ready!`);
  };

  const saveAllBannerSlides = async () => {
    const cleaned = bannerSlides.map((u) => (u || '').trim());
    await setDoc(
      doc(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        'settings',
        'schoolProfile'
      ),
      { heroBanners: cleaned, heroBannerUrl: cleaned.find((u) => u) || '' },
      { merge: true }
    );
    showToast('Front Slideshow Photos updated!');
  };

  const addGalleryPhoto = async (e) => {
    e.preventDefault();
    if (!gTitle || !gImage)
      return showToast('Title and JPEG photo required', 'error');
    await addDoc(baseCol('gallery'), {
      title: gTitle.trim(),
      eventDate: gDate,
      imageUrl: gImage,
      createdAt: serverTimestamp(),
    });
    setGTitle('');
    setGImage('');
    showToast('Campus/Event photo uploaded!');
  };

  const saveTeacher = async (e) => {
    e.preventDefault();
    if (!tName) return;
    const payload = {
      name: tName.trim(),
      designation: tDesig.trim(),
      subject: tSubject.trim(),
      photoUrl: tPhoto,
      category: tCategory || 'Regular',
      pin: tPin.trim(),
      clTotal: Number(tClTotal) || 0,
      mlOpening: Number(tMlOpening) || 0,
      mlYearly: Number(tMlYearly) || 0,
    };
    if (editingTeacherId) {
      await updateDoc(doc(baseCol('teachers'), editingTeacherId), payload);
      setEditingTeacherId(null);
    } else {
      await addDoc(baseCol('teachers'), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    setTName('');
    setTDesig('Assistant Teacher');
    setTSubject('');
    setTPhoto('');
    setTCategory('Regular');
    setTPin('');
    setTClTotal(14);
    setTMlOpening(0);
    setTMlYearly(10);

    showToast('Teacher saved!');
  };

  const saveSubject = async (e) => {
    e.preventDefault();
    if (!sName) return;
    const payload = {
      name: sName.trim(),
      targetClass: sTargetClass,
      classes: `Class ${sTargetClass}`,
      stream: sStream,
    };
    if (editingSubId) {
      await updateDoc(doc(baseCol('schoolSubjects'), editingSubId), payload);
      setEditingSubId(null);
    } else {
      await addDoc(baseCol('schoolSubjects'), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    setSName('');
    setSStream('Core');
    showToast('Class Subject saved!');
  };

  const handleFormFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 750 * 1024)
      return showToast(
        'Max 750 KB allowed, or paste Google Drive Link',
        'error'
      );
    const r = new FileReader();
    r.onload = (ev) => {
      setFUrl(ev.target.result);
      setFFileName(file.name);
    };
    r.readAsDataURL(file);
  };

  const addDownloadForm = async (e) => {
    e.preventDefault();
    if (!fContent || !fUrl)
      return showToast('Content title and file/link required', 'error');
    await addDoc(baseCol('downloadForms'), {
      content: fContent.trim(),
      date: fDate,
      fileUrl: fUrl.trim(),
      fileName: fFileName.trim() || 'Download_Form.pdf',
      createdAt: serverTimestamp(),
    });
    setFContent('');
    setFUrl('');
    setFFileName('');
    showToast('Downloadable Form added!');
  };

  const addHoliday = async (e) => {
    e.preventDefault();
    if (!hDate || !hOccasion) return;
    await addDoc(baseCol('holidays'), {
      date: hDate,
      day: hDay.trim(),
      occasion: hOccasion.trim(),
      daysCount: hDaysCount.trim() || '1',
      createdAt: serverTimestamp(),
    });
    setHDate('');
    setHDay('');
    setHOccasion('');
    setHDaysCount('1');
    showToast('Holiday added to list!');
  };

  return (
    <div className="space-y-8">
      <div className="bg-white p-6 rounded-2xl border space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-base flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-indigo-600" /> 1. Homepage Front
            Banner Slideshow (No Old Photo Flash)
          </h3>
          <button
            onClick={saveAllBannerSlides}
            className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl"
          >
            Save All Slideshow Photos
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="p-3 rounded-xl border bg-slate-50 space-y-2"
            >
              <div className="flex justify-between text-xs font-bold">
                <span>Slide #{idx + 1}</span>
                {bannerSlides[idx] && (
                  <button
                    type="button"
                    onClick={() =>
                      setBannerSlides((p) => {
                        const u = [...p];
                        u[idx] = '';
                        return u;
                      })
                    }
                    className="text-red-600"
                  >
                    Remove
                  </button>
                )}
              </div>
              {bannerSlides[idx] ? (
                <img
                  src={bannerSlides[idx]}
                  alt=""
                  className="h-24 w-full object-cover rounded border"
                />
              ) : (
                <div className="h-24 border border-dashed rounded bg-white flex items-center justify-center text-xs text-slate-400">
                  Empty
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleSlideUpload(idx, e)}
                className="text-[11px] w-full"
              />
              <input
                type="text"
                value={
                  bannerSlides[idx]?.startsWith('data:')
                    ? 'Uploaded ✓'
                    : bannerSlides[idx] || ''
                }
                onChange={(e) =>
                  setBannerSlides((p) => {
                    const u = [...p];
                    u[idx] = e.target.value;
                    return u;
                  })
                }
                placeholder="Or image URL"
                className="w-full px-2 py-1 border rounded text-[11px] bg-white"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl border space-y-4">
        <h3 className="font-bold text-base flex items-center gap-2">
          <Camera className="w-5 h-5 text-amber-600" /> 2. School Campus &
          Events (Sl No, Title, Date, JPEG Upload)
        </h3>
        <form
          onSubmit={addGalleryPhoto}
          className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end bg-amber-50/50 p-3.5 rounded-xl border border-amber-200"
        >
          <input
            type="text"
            required
            value={gTitle}
            onChange={(e) => setGTitle(e.target.value)}
            placeholder="Event / Campus Title *"
            className="px-3 py-2 border rounded-lg text-xs bg-white"
          />
          <input
            type="date"
            required
            value={gDate}
            onChange={(e) => setGDate(e.target.value)}
            className="px-3 py-2 border rounded-lg text-xs bg-white"
          />
          <input
            type="file"
            accept="image/jpeg,image/jpg,image/png"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) setGImage(await compressImageToBase64(f, 850, 600));
            }}
            className="text-xs bg-white p-1.5 rounded-lg border"
          />
          <button
            type="submit"
            className="py-2 bg-amber-500 hover:bg-amber-600 text-indigo-950 font-bold rounded-lg text-xs"
          >
            + Add New Photo
          </button>
        </form>
        <div className="overflow-x-auto border rounded-xl">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 font-bold">
              <tr>
                <th className="p-2.5 w-14">Sl No</th>
                <th className="p-2.5 w-24">Photo</th>
                <th className="p-2.5">Title</th>
                <th className="p-2.5 w-28">Date</th>
                <th className="p-2.5 w-20 text-center">Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {galleryItems.map((g, idx) => (
                <tr key={g.id}>
                  <td className="p-2.5 font-bold">{idx + 1}</td>
                  <td className="p-2.5">
                    <img
                      src={g.imageUrl}
                      alt=""
                      className="h-12 w-16 object-cover rounded border"
                    />
                  </td>
                  <td className="p-2.5 font-bold">{g.title}</td>
                  <td className="p-2.5 text-slate-600">{g.eventDate}</td>
                  <td className="p-2.5 text-center">
                    <button
                      onClick={() =>
                        setConfirmModal({
                          title: 'Delete Campus/Event Photo?',
                          message: `Remove "${g.title}"?`,
                          onConfirm: () =>
                            deleteDoc(doc(baseCol('gallery'), g.id)),
                        })
                      }
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl border space-y-4">
        <h3 className="font-bold text-base flex items-center gap-2">
          <Users className="w-5 h-5 text-emerald-600" /> 3. Teachers Directory
          (Sl No ও ছবি সহ)
        </h3>
        <form
          onSubmit={saveTeacher}
          className="grid grid-cols-1 sm:grid-cols-5 gap-3 bg-emerald-50/50 p-3.5 rounded-xl border border-emerald-200"
        >
          <input
            type="text"
            required
            value={tName}
            onChange={(e) => setTName(e.target.value)}
            placeholder="Teacher Name *"
            className="px-3 py-2 border rounded-lg text-xs bg-white"
          />
          <input
            type="text"
            value={tDesig}
            onChange={(e) => setTDesig(e.target.value)}
            placeholder="Designation"
            className="px-3 py-2 border rounded-lg text-xs bg-white"
          />
          <input
            type="text"
            value={tSubject}
            onChange={(e) => setTSubject(e.target.value)}
            placeholder="Subject(s) e.g. Bengali, History"
            className="px-3 py-2 border rounded-lg text-xs bg-white"
          />
          <div className="flex items-center gap-2">
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setTPhoto(await compressImageToBase64(f, 250, 250));
              }}
              className="text-xs bg-white p-1.5 rounded-lg border w-full"
            />
            {tPhoto && (
              <img
                src={tPhoto}
                alt=""
                className="w-8 h-8 rounded-full object-cover border shrink-0"
              />
            )}
          </div>
          <div>
            <label className="block text-[10px] font-bold text-emerald-900 mb-0.5">
              Category
            </label>
            <select
              value={tCategory}
              onChange={(e) => {
                const cat = e.target.value;
                setTCategory(cat);
                if (cat === 'Para-Teacher') {
                  setTClTotal(12);
                  setTMlOpening(0);
                  setTMlYearly(0);
                } else {
                  setTClTotal(14);
                  setTMlYearly(10);
                }
              }}
              className="w-full border border-emerald-200 rounded-lg px-2.5 py-2 text-xs bg-white"
            >
              <option value="Regular">Regular Teacher</option>
              <option value="Para-Teacher">Para-Teacher</option>
              <option value="Non-Teaching">Non-Teaching</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-emerald-900 mb-0.5">
              PIN / DOB (DD-MM-YYYY)
            </label>
            <input
              type="text"
              placeholder="e.g. 1234 বা 03-08-1980"
              value={tPin}
              onChange={(e) => setTPin(e.target.value)}
              className="w-full border border-emerald-200 rounded-lg px-2.5 py-2 text-xs bg-white"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-emerald-900 mb-0.5">
              CL Total (Yearly)
            </label>
            <input
              type="number"
              placeholder="e.g. 14"
              value={tClTotal}
              onChange={(e) => setTClTotal(e.target.value)}
              className="w-full border border-emerald-200 rounded-lg px-2.5 py-2 text-xs bg-white"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-emerald-900 mb-0.5">
              ML Opening
            </label>
            <input
              type="number"
              placeholder="e.g. 0"
              value={tMlOpening}
              onChange={(e) => setTMlOpening(e.target.value)}
              className="w-full border border-emerald-200 rounded-lg px-2.5 py-2 text-xs bg-white"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-emerald-900 mb-0.5">
              ML Yearly
            </label>
            <input
              type="number"
              placeholder="e.g. 10"
              value={tMlYearly}
              onChange={(e) => setTMlYearly(e.target.value)}
              className="w-full border border-emerald-200 rounded-lg px-2.5 py-2 text-xs bg-white"
            />
          </div>

          <button
            type="submit"
            className="py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs"
          >
            {editingTeacherId ? 'Update Teacher' : '+ Add New Teacher'}
          </button>
        </form>
        <div className="overflow-x-auto border rounded-xl">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 font-bold">
              <tr>
                <th className="p-2.5 w-14">Sl No</th>
                <th className="p-2.5 w-16">Photo</th>
                <th className="p-2.5">Teacher Name</th>
                <th className="p-2.5">Designation</th>
                <th className="p-2.5">Subject(s)</th>
                <th className="p-2.5 w-24 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {teachersList.map((t, idx) => (
                <tr key={t.id}>
                  <td className="p-2.5 font-bold">{idx + 1}</td>
                  <td className="p-2.5">
                    {t.photoUrl ? (
                      <img
                        src={t.photoUrl}
                        alt={t.name}
                        className="w-9 h-9 rounded-full object-cover border"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-800 font-bold flex items-center justify-center">
                        {t.name?.charAt(0) || 'T'}
                      </div>
                    )}
                  </td>
                  <td className="p-2.5 font-bold text-slate-900">{t.name}</td>
                  <td className="p-2.5 text-indigo-700 font-semibold">
                    {t.designation}
                  </td>
                  <td className="p-2.5">{t.subject || '-'}</td>
                  <td className="p-2.5 text-center flex justify-center gap-2">
                    <button
                      onClick={() => {
                        setEditingTeacherId(t.id);
                        setTName(t.name);
                        setTDesig(t.designation);
                        setTSubject(t.subject || '');
                        setTPhoto(t.photoUrl || '');
                        setTCategory(t.category || 'Regular');
                        setTPin(t.pin || '');
                        setTClTotal(
                          t.clTotal !== undefined
                            ? t.clTotal
                            : t.category === 'Para-Teacher'
                            ? 12
                            : 14
                        );
                        setTMlOpening(
                          t.mlOpening !== undefined ? t.mlOpening : 0
                        );
                        setTMlYearly(
                          t.mlYearly !== undefined
                            ? t.mlYearly
                            : t.category === 'Para-Teacher'
                            ? 0
                            : 10
                        );
                      }}
                      className="p-1 text-indigo-600 hover:bg-indigo-50 rounded"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() =>
                        setConfirmModal({
                          title: 'Remove Teacher?',
                          message: `Delete ${t.name}?`,
                          onConfirm: () =>
                            deleteDoc(doc(baseCol('teachers'), t.id)),
                        })
                      }
                      className="p-1 text-red-600 hover:bg-red-50 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl border space-y-4">
        <h3 className="font-bold text-base flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-purple-600" /> 4. Subject &
          Curriculum (ক্লাস অনুযায়ী বিষয়সমূহ)
        </h3>
        <form
          onSubmit={saveSubject}
          className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-purple-50/50 p-3.5 rounded-xl border border-purple-200"
        >
          <select
            value={sTargetClass}
            onChange={(e) => setSTargetClass(e.target.value)}
            className="px-3 py-2 border rounded-lg text-xs font-bold bg-white"
          >
            {CLASSES.map((c) => (
              <option key={c} value={c}>
                Class {c}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            value={sName}
            onChange={(e) => setSName(e.target.value)}
            placeholder="Subject Name (e.g. Bengali, Physics) *"
            className="px-3 py-2 border rounded-lg text-xs bg-white"
          />
          <input
            type="text"
            value={sStream}
            onChange={(e) => setSStream(e.target.value)}
            placeholder="Stream / Type (Core / Science / Arts)"
            className="px-3 py-2 border rounded-lg text-xs bg-white"
          />
          <button
            type="submit"
            className="py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg text-xs"
          >
            {editingSubId ? 'Update Subject' : '+ Add Class Subject'}
          </button>
        </form>
        <div className="divide-y border rounded-xl">
          {subjectsList.map((s, idx) => (
            <div
              key={s.id}
              className="p-2.5 flex justify-between items-center text-xs"
            >
              <span>
                <strong>{idx + 1}.</strong>{' '}
                <span className="px-2 py-0.5 rounded bg-purple-100 text-purple-900 font-bold mr-1.5">
                  Class {s.targetClass || s.classes}
                </span>
                <strong>{s.name}</strong> ({s.stream || 'Core'})
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setEditingSubId(s.id);
                    setSName(s.name);
                    setSTargetClass(s.targetClass || 'V');
                    setSStream(s.stream || 'Core');
                  }}
                  className="text-indigo-600"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() =>
                    deleteDoc(doc(baseCol('schoolSubjects'), s.id))
                  }
                  className="text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl border space-y-4">
        <h3 className="font-bold text-base flex items-center gap-2">
          <FileDown className="w-5 h-5 text-blue-600" /> 5. Form Download
          Manager (Sl No, Content, Date, File)
        </h3>
        <form
          onSubmit={addDownloadForm}
          className="grid grid-cols-1 sm:grid-cols-5 gap-3 bg-blue-50/50 p-3.5 rounded-xl border border-blue-200 items-center"
        >
          <input
            type="text"
            required
            value={fContent}
            onChange={(e) => setFContent(e.target.value)}
            placeholder="Form Content / Title *"
            className="sm:col-span-2 px-3 py-2 border rounded-lg text-xs bg-white"
          />
          <input
            type="date"
            required
            value={fDate}
            onChange={(e) => setFDate(e.target.value)}
            className="px-3 py-2 border rounded-lg text-xs bg-white"
          />
          <div className="space-y-1">
            <input
              type="file"
              accept=".pdf,.doc,.docx,image/*"
              onChange={handleFormFile}
              className="text-[11px] w-full bg-white p-1 rounded border"
            />
            <input
              type="text"
              value={fUrl.startsWith('data:') ? fFileName : fUrl}
              onChange={(e) => setFUrl(e.target.value)}
              placeholder="Or Google Drive Link"
              className="w-full px-2 py-1 border rounded text-[11px] bg-white"
            />
          </div>
          <button
            type="submit"
            className="py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs"
          >
            + Add New Form
          </button>
        </form>
        <div className="overflow-x-auto border rounded-xl">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 font-bold">
              <tr>
                <th className="p-2.5 w-14">Sl No</th>
                <th className="p-2.5">Content</th>
                <th className="p-2.5 w-28">Date</th>
                <th className="p-2.5 w-24 text-center">Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {formsList.map((f, idx) => (
                <tr key={f.id}>
                  <td className="p-2.5 font-bold">{idx + 1}</td>
                  <td className="p-2.5 font-bold">{f.content}</td>
                  <td className="p-2.5">{f.date}</td>
                  <td className="p-2.5 text-center">
                    <button
                      onClick={() =>
                        deleteDoc(doc(baseCol('downloadForms'), f.id))
                      }
                      className="text-red-600"
                    >
                      <Trash2 className="w-4 h-4 mx-auto" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl border space-y-4">
        <h3 className="font-bold text-base flex items-center gap-2">
          <Calendar className="w-5 h-5 text-rose-600" /> 6. Holiday List Manager
        </h3>
        <form
          onSubmit={addHoliday}
          className="grid grid-cols-1 sm:grid-cols-5 gap-3 bg-rose-50/50 p-3.5 rounded-xl border border-rose-200"
        >
          <input
            type="date"
            required
            value={hDate}
            onChange={(e) => setHDate(e.target.value)}
            className="px-3 py-2 border rounded-lg text-xs bg-white"
          />
          <input
            type="text"
            value={hDay}
            onChange={(e) => setHDay(e.target.value)}
            placeholder="Day (e.g. Monday)"
            className="px-3 py-2 border rounded-lg text-xs bg-white"
          />
          <input
            type="text"
            required
            value={hOccasion}
            onChange={(e) => setHOccasion(e.target.value)}
            placeholder="Holiday Occasion *"
            className="px-3 py-2 border rounded-lg text-xs bg-white"
          />
          <input
            type="number"
            min="1"
            value={hDaysCount}
            onChange={(e) => setHDaysCount(e.target.value)}
            placeholder="No. of Days"
            className="px-3 py-2 border rounded-lg text-xs bg-white"
          />
          <button
            type="submit"
            className="py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg text-xs"
          >
            + Add Holiday
          </button>
        </form>
        <div className="overflow-x-auto border rounded-xl">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 font-bold">
              <tr>
                <th className="p-2.5 w-14">Sl No</th>
                <th className="p-2.5 w-28">Date</th>
                <th className="p-2.5 w-28">Day</th>
                <th className="p-2.5">Occasion</th>
                <th className="p-2.5 w-20 text-center">Days</th>
                <th className="p-2.5 w-20 text-center">Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {holidaysList.map((h, idx) => (
                <tr key={h.id}>
                  <td className="p-2.5 font-bold">{idx + 1}</td>
                  <td className="p-2.5 font-bold text-rose-700">{h.date}</td>
                  <td className="p-2.5">{h.day}</td>
                  <td className="p-2.5 font-bold">{h.occasion}</td>
                  <td className="p-2.5 text-center">{h.daysCount}</td>
                  <td className="p-2.5 text-center">
                    <button
                      onClick={() => deleteDoc(doc(baseCol('holidays'), h.id))}
                      className="text-red-600"
                    >
                      <Trash2 className="w-4 h-4 mx-auto" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 2. NOTICE BOARD MODULE
// ============================================================================
export function NoticeBoardModule({
  db,
  appId,
  notices,
  staffSession,
  showToast,
  setConfirmModal,
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('General Notice');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [description, setDescription] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [pinned, setPinned] = useState(false);
  const colRef = collection(
    db,
    'artifacts',
    appId,
    'public',
    'data',
    'notices'
  );

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 750 * 1024)
      return showToast('Max 750 KB allowed, use Drive link', 'error');
    if (file.type.startsWith('image/')) {
      setFileUrl(await compressImageToBase64(file, 1000, 1400));
      setFileName(file.name);
    } else {
      const r = new FileReader();
      r.onload = (ev) => {
        setFileUrl(ev.target.result);
        setFileName(file.name);
      };
      r.readAsDataURL(file);
    }
  };

  const handlePublish = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    await addDoc(colRef, {
      title: title.trim(),
      category,
      date,
      description: description.trim(),
      fileUrl: fileUrl.trim(),
      fileName: fileName.trim() || 'Download Notice',
      pinned,
      postedBy: staffSession.name,
      createdAt: serverTimestamp(),
    });
    setTitle('');
    setDescription('');
    setFileUrl('');
    setFileName('');
    setPinned(false);
    showToast('New Notice published!');
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handlePublish}
        className="bg-white p-6 rounded-2xl border space-y-4"
      >
        <h3 className="font-bold text-base">Add New Notice</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Notice Title *"
            className="px-3 py-2 border rounded-lg text-xs"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 border rounded-lg text-xs"
          >
            {NOTICE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="px-3 py-2 border rounded-lg text-xs"
          />
        </div>
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Notice details (also displayed on the large daily notice board)..."
          className="w-full px-3 py-2 border rounded-lg text-xs"
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center bg-indigo-50 p-3 rounded-xl">
          <input
            type="file"
            accept=".pdf,image/*"
            onChange={handleFile}
            className="text-xs"
          />
          <input
            type="text"
            value={fileUrl.startsWith('data:') ? fileName : fileUrl}
            onChange={(e) => setFileUrl(e.target.value)}
            placeholder="Or Google Drive Link"
            className="px-3 py-1.5 border rounded text-xs bg-white"
          />
          <input
            type="text"
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
            placeholder="Button Label"
            className="px-3 py-1.5 border rounded text-xs bg-white"
          />
        </div>
        <div className="flex justify-between items-center">
          <label className="text-xs font-semibold flex items-center gap-2">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
            />
            Pin to Top
          </label>
          <button
            type="submit"
            className="px-5 py-2 bg-emerald-600 text-white font-bold rounded-xl text-xs"
          >
            + Add New Notice
          </button>
        </div>
      </form>
      <div className="bg-white rounded-2xl border overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-100 font-bold">
            <tr>
              <th className="p-3 w-14">Sl No</th>
              <th className="p-3 w-28">Date</th>
              <th className="p-3">Title</th>
              <th className="p-3 w-32 text-center">File</th>
              <th className="p-3 w-20 text-center">Delete</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {notices.map((n, idx) => (
              <tr key={n.id}>
                <td className="p-3 font-bold">{idx + 1}</td>
                <td className="p-3 font-semibold text-indigo-700">{n.date}</td>
                <td className="p-3 font-bold">{n.title}</td>
                <td className="p-3 text-center">
                  {n.fileUrl ? (
                    <a
                      href={n.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-700 font-bold underline"
                    >
                      Download
                    </a>
                  ) : (
                    '-'
                  )}
                </td>
                <td className="p-3 text-center">
                  <button
                    onClick={() =>
                      setConfirmModal({
                        title: 'Delete Notice?',
                        message: `Delete "${n.title}"?`,
                        onConfirm: () => deleteDoc(doc(colRef, n.id)),
                      })
                    }
                    className="p-1.5 text-red-600"
                  >
                    <Trash2 className="w-4 h-4 mx-auto" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ============================================================================
// 3. STUDENTS & EXCEL IMPORT MODULE
// ============================================================================
export function StudentsModule({
  db,
  appId,
  students,
  showToast,
  setConfirmModal,
  activeSession,
}) {
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [stateId, setStateId] = useState('');
  const [penNumber, setPenNumber] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [motherName, setMotherName] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [studentClass, setStudentClass] = useState('V');
  const [section, setSection] = useState('A');
  const [rollNo, setRollNo] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [gender, setGender] = useState('Male');
  const [caste, setCaste] = useState('GENERAL');
  const [village, setVillage] = useState('');
  const [postOffice, setPostOffice] = useState('');
  const [district, setDistrict] = useState('Nadia');
  const [aadhaar, setAadhaar] = useState('');
  const [cwsn, setCwsn] = useState('No');
  const [search, setSearch] = useState('');
  const [filterClass, setFilterClass] = useState('ALL');
  const [filterSection, setFilterSection] = useState('ALL');

  const [deleteSearchQuery, setDeleteSearchQuery] = useState('');
  const [localDeleteTarget, setLocalDeleteTarget] = useState(null);

  const colRef = collection(
    db,
    'artifacts',
    appId,
    'public',
    'data',
    'students'
  );

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setStateId('');
    setPenNumber('');
    setGuardianName('');
    setMotherName('');
    setPhone('');
    setDob('');
    setRollNo('');
    setPhotoUrl('');
    setBloodGroup('');
    setCaste('GENERAL');
    setVillage('');
    setPostOffice('');
    setDistrict('Nadia');
    setAadhaar('');
    setCwsn('No');
  };

  const handleSaveStudent = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const validSec = getSectionsForClass(studentClass).includes(section)
      ? section
      : 'A';
    const formattedSess = formatSessionForClass(studentClass, activeSession);
    const payload = {
      name: name.trim().toUpperCase(),
      stateId: stateId.trim(),
      penNumber: penNumber.trim(),
      guardianName: guardianName.trim().toUpperCase(),
      motherName: motherName.trim().toUpperCase(),
      phone: phone.trim(),
      dob: dob.trim(),
      studentClass,
      section: validSec,
      rollNo: Number(rollNo) || 1,
      photoUrl,
      bloodGroup,
      gender,
      caste,
      village: village.trim(),
      postOffice: postOffice.trim(),
      district: district.trim() || 'Nadia',
      aadhaar: aadhaar.trim(),
      cwsn,
      session: formattedSess,
    };
    if (editingId) {
      await updateDoc(doc(colRef, editingId), payload);
      showToast('Student updated!');
    } else {
      await addDoc(colRef, { ...payload, createdAt: serverTimestamp() });
      showToast('Student added!');
    }
    resetForm();
  };
  const handleBulkPhotoUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const validSec = getSectionsForClass(studentClass).includes(section)
      ? section
      : 'A';
    let matchedCount = 0;

    for (const file of files) {
      const nameWithoutExt = file.name.replace(/\.[^.]+$/, '');
      const match = nameWithoutExt.match(/(\d+)\s*$/);
      if (!match) continue;

      const fileRoll = Number(match[1]);
      const st = students.find(
        (s) =>
          s.studentClass === studentClass &&
          (s.section || 'A') === validSec &&
          Number(s.rollNo) === fileRoll
      );
      if (!st) continue;

      const dataUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (ev) => resolve(ev.target.result);
        reader.readAsDataURL(file);
      });

      await updateDoc(doc(colRef, st.id), { photoUrl: dataUrl });
      matchedCount += 1;
    }

    showToast(`${matchedCount} জন ছাত্রের ছবি আপলোড হয়েছে।`);
    e.target.value = '';
  };

  const handleCSVUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const rows = parseCSVText(ev.target.result);
      let addedCount = 0;
      let updatedCount = 0;

      for (const r of rows) {
        const sName = getField(r, ['name', 'studentname']);
        if (!sName || sName.toUpperCase().startsWith('EXAMPLE:')) continue;
        const cls = (getField(r, ['class', 'studentclass']) || 'V')
          .toUpperCase()
          .trim();
        const rawSec = (getField(r, ['section']) || 'A').toUpperCase().trim();
        const validSec = getSectionsForClass(cls).includes(rawSec)
          ? rawSec
          : 'A';
        const rNo = Number(getField(r, ['rollno', 'roll'])) || 0;
        const rowSess = getField(r, ['session']) || activeSession;
        const formattedSess = formatSessionForClass(cls, rowSess);
        const fName = getField(r, [
          "father's name",
          'fathersname',
          'guardianname',
          'fathername',
        ]).toUpperCase();

        const existing =
          rNo > 0
            ? students.find(
                (st) =>
                  st.studentClass === cls &&
                  (st.section || 'A') === validSec &&
                  Number(st.rollNo) === rNo
              )
            : students.find(
                (st) =>
                  st.studentClass === cls &&
                  (st.section || 'A') === validSec &&
                  st.name?.toUpperCase() === sName.toUpperCase()
              );

        if (existing) {
          const mergedPayload = {
            name: sName.toUpperCase() || existing.name,
            stateId: getField(r, ['stateid', 'id']) || existing.stateId || '',
            penNumber:
              getField(r, ['pen', 'pennumber']) || existing.penNumber || '',
            guardianName: fName || existing.guardianName || '',
            motherName:
              getField(r, ['mothername']).toUpperCase() ||
              existing.motherName ||
              '',
            phone: getField(r, ['phone', 'mobile']) || existing.phone || '',
            dob: getField(r, ['dob']) || existing.dob || '',
            gender: getField(r, ['gender']) || existing.gender || 'Male',
            caste:
              getField(r, ['caste']).toUpperCase() ||
              existing.caste ||
              'GENERAL',
            bloodGroup:
              getField(r, ['bloodgroup']) || existing.bloodGroup || '',
            village: getField(r, ['village']) || existing.village || '',
            postOffice:
              getField(r, ['postoffice']) || existing.postOffice || '',
            district: getField(r, ['district']) || existing.district || 'Nadia',
            aadhaar: getField(r, ['aadhaar']) || existing.aadhaar || '',
            cwsn: getField(r, ['cwsn']) || existing.cwsn || 'No',
            session: formattedSess,
          };
          await updateDoc(doc(colRef, existing.id), mergedPayload);
          updatedCount++;
        } else {
          await addDoc(colRef, {
            name: sName.toUpperCase(),
            stateId: getField(r, ['stateid', 'id']),
            penNumber: getField(r, ['pen', 'pennumber']),
            guardianName: fName,
            motherName: getField(r, ['mothername']).toUpperCase(),
            phone: getField(r, ['phone', 'mobile']),
            dob: getField(r, ['dob']),
            studentClass: cls,
            section: validSec,
            rollNo: rNo || addedCount + 1,
            gender: getField(r, ['gender']) || 'Male',
            caste: getField(r, ['caste']).toUpperCase() || 'GENERAL',
            bloodGroup: getField(r, ['bloodgroup']),
            village: getField(r, ['village']),
            postOffice: getField(r, ['postoffice']),
            district: getField(r, ['district']) || 'Nadia',
            aadhaar: getField(r, ['aadhaar']),
            cwsn: getField(r, ['cwsn']) || 'No',
            session: formattedSess,
            createdAt: serverTimestamp(),
          });
          addedCount++;
        }
      }
      showToast(
        `CSV সম্পন্ন: ${updatedCount} জন পুরনো স্টুডেন্ট আপডেট এবং ${addedCount} জন নতুন যুক্ত হয়েছে!`
      );
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  const filtered = students.filter((s) => {
    const mc = filterClass === 'ALL' || s.studentClass === filterClass;
    const ms = filterSection === 'ALL' || (s.section || 'A') === filterSection;
    const mq =
      !search ||
      s.name?.toLowerCase().includes(search.toLowerCase()) ||
      String(s.penNumber || '').includes(search) ||
      String(s.stateId || '').includes(search);
    return mc && ms && mq;
  });

  const deleteMatches = deleteSearchQuery.trim()
    ? students
        .filter((s) => {
          const q = deleteSearchQuery.toLowerCase().trim();
          return (
            s.name?.toLowerCase().includes(q) ||
            s.guardianName?.toLowerCase().includes(q) ||
            String(s.penNumber || '')
              .toLowerCase()
              .includes(q) ||
            String(s.stateId || '')
              .toLowerCase()
              .includes(q) ||
            String(s.rollNo || '') === q
          );
        })
        .slice(0, 15)
    : [];

  const triggerStudentDelete = (st) => {
    if (setConfirmModal) {
      setConfirmModal({
        title: 'Delete Student Record?',
        message: `আপনি কি নিশ্চিতভাবে ${st.name} (Class ${st.studentClass}-${
          st.section || 'A'
        }, Roll ${st.rollNo})-এর তথ্য ডিলিট করতে চান?`,
        onConfirm: async () => {
          await deleteDoc(doc(colRef, st.id));
          showToast(`${st.name}-এর রেকর্ড ডিলিট করা হয়েছে!`);
        },
      });
    } else {
      setLocalDeleteTarget(st);
    }
  };

  return (
    <div className="space-y-6">
      {localDeleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-xl border-2 border-red-200">
            <h4 className="font-extrabold text-base text-red-700">
              Confirm Delete Student?
            </h4>
            <p className="text-xs text-slate-700 leading-relaxed">
              আপনি কি সত্যিই <strong>{localDeleteTarget.name}</strong> (Class{' '}
              {localDeleteTarget.studentClass}-
              {localDeleteTarget.section || 'A'}, Roll{' '}
              {localDeleteTarget.rollNo})-এর সমস্ত তথ্য স্থায়ীভাবে ডিলিট করতে
              চান?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setLocalDeleteTarget(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 rounded-xl text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await deleteDoc(doc(colRef, localDeleteTarget.id));
                  showToast(`${localDeleteTarget.name}-এর রেকর্ড ডিলিট হয়েছে!`);
                  setLocalDeleteTarget(null);
                }}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white p-5 rounded-2xl border space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-2">
          <div>
            <h3 className="font-bold text-base">
              {editingId ? 'Edit Student' : 'Add Current Student'} (Session:{' '}
              {formatSessionForClass(studentClass, activeSession)})
            </h3>
            <p className="text-[11px] text-emerald-700 font-semibold">
              * নতুন CSV আপলোড করলে একই Class-Sec-Roll থাকলে ডাবল এন্ট্রি না হয়ে
              বাকি তথ্য আপডেট হবে
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={downloadNewStudentTemplate}
              className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <FileDown className="w-4 h-4" /> New Student Model CSV
            </button>
            <label className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer flex items-center gap-1.5">
              <FileUp className="w-4 h-4" /> Import / Update CSV
              <input
                type="file"
                accept=".csv"
                onChange={handleCSVUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <form
          onSubmit={handleSaveStudent}
          className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs"
        >
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Student Name *"
            className="px-3 py-2 border rounded-lg"
          />
          <input
            type="text"
            value={stateId}
            onChange={(e) => setStateId(e.target.value)}
            placeholder="State ID Code"
            className="px-3 py-2 border rounded-lg"
          />
          <input
            type="text"
            value={penNumber}
            onChange={(e) => setPenNumber(e.target.value)}
            placeholder="PEN No"
            className="px-3 py-2 border rounded-lg"
          />
          <input
            type="date"
            value={dob}
            onChange={(e) => setDob(e.target.value)}
            className="px-3 py-2 border rounded-lg"
          />
          <input
            type="text"
            value={guardianName}
            onChange={(e) => setGuardianName(e.target.value)}
            placeholder="Father Name *"
            className="px-3 py-2 border rounded-lg"
          />
          <input
            type="text"
            value={motherName}
            onChange={(e) => setMotherName(e.target.value)}
            placeholder="Mother Name"
            className="px-3 py-2 border rounded-lg"
          />
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Mobile No"
            className="px-3 py-2 border rounded-lg"
          />
          <select
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            className="px-3 py-2 border rounded-lg"
          >
            {GENDERS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <select
            value={studentClass}
            onChange={(e) => {
              setStudentClass(e.target.value);
              const secs = getSectionsForClass(e.target.value);
              if (!secs.includes(section)) setSection(secs[0]);
            }}
            className="px-3 py-2 border rounded-lg font-bold"
          >
            {CLASSES.map((c) => (
              <option key={c} value={c}>
                Class {c}
              </option>
            ))}
          </select>
          <select
            value={section}
            onChange={(e) => setSection(e.target.value)}
            className="px-3 py-2 border rounded-lg font-bold"
          >
            {getSectionsForClass(studentClass).map((s) => (
              <option key={s} value={s}>
                Section {s}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="1"
            required
            value={rollNo}
            onChange={(e) => setRollNo(e.target.value)}
            placeholder="Roll No *"
            className="px-3 py-2 border rounded-lg font-bold"
          />
          <select
            value={caste}
            onChange={(e) => setCaste(e.target.value)}
            className="px-3 py-2 border rounded-lg"
          >
            {CASTES.map((ct) => (
              <option key={ct} value={ct}>
                {ct}
              </option>
            ))}
          </select>
          <select
            value={bloodGroup}
            onChange={(e) => setBloodGroup(e.target.value)}
            className="px-3 py-2 border rounded-lg"
          >
            {BLOOD_GROUPS.map((bg) => (
              <option key={bg} value={bg}>
                {bg || 'Blood Group (Opt)'}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={village}
            onChange={(e) => setVillage(e.target.value)}
            placeholder="Village (Opt)"
            className="px-3 py-2 border rounded-lg"
          />
          <input
            type="text"
            value={postOffice}
            onChange={(e) => setPostOffice(e.target.value)}
            placeholder="P.O. (Opt)"
            className="px-3 py-2 border rounded-lg"
          />
          <input
            type="text"
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            placeholder="District (Opt)"
            className="px-3 py-2 border rounded-lg"
          />
          <input
            type="text"
            value={aadhaar}
            onChange={(e) => setAadhaar(e.target.value)}
            placeholder="Aadhaar (Opt)"
            className="px-3 py-2 border rounded-lg"
          />
          <select
            value={cwsn}
            onChange={(e) => setCwsn(e.target.value)}
            className="px-3 py-2 border rounded-lg"
          >
            <option value="No">CWSN: No</option>
            <option value="Yes">CWSN: Yes</option>
          </select>
          <div className="sm:col-span-2 flex items-center gap-2">
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setPhotoUrl(await compressImageToBase64(f, 260, 320));
              }}
              className="text-xs border rounded p-1.5 w-full"
            />
            {photoUrl && (
              <img
                src={photoUrl}
                alt=""
                className="w-9 h-11 object-cover rounded border"
              />
            )}
          </div>
          <div className="sm:col-span-4 flex gap-2">
            <button
              type="submit"
              className="flex-1 py-2.5 bg-indigo-600 text-white font-bold rounded-xl"
            >
              {editingId ? 'Update Student' : '+ Save Student'}
            </button>
            <label className="cursor-pointer py-2.5 px-4 bg-emerald-600 text-white font-bold rounded-xl text-xs flex items-center">
              Bulk Upload Photos ({studentClass}-{section})
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleBulkPhotoUpload}
                className="hidden"
              />
            </label>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 bg-slate-200 rounded-xl font-bold"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="bg-white rounded-2xl border overflow-hidden">
        <div className="p-4 border-b flex flex-wrap gap-3 justify-between">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Name / PEN / ID..."
            className="px-3 py-1.5 border rounded-lg text-xs w-60"
          />
          <div className="flex gap-2">
            <select
              value={filterClass}
              onChange={(e) => setFilterClass(e.target.value)}
              className="px-3 py-1.5 border rounded-lg text-xs font-bold"
            >
              <option value="ALL">All Classes</option>
              {CLASSES.map((c) => (
                <option key={c} value={c}>
                  Class {c}
                </option>
              ))}
            </select>
            <select
              value={filterSection}
              onChange={(e) => setFilterSection(e.target.value)}
              className="px-3 py-1.5 border rounded-lg text-xs font-bold"
            >
              <option value="ALL">All Sec</option>
              <option value="A">Sec A</option>
              <option value="B">Sec B</option>
              <option value="A-OLD">Sec A-OLD</option>
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 font-bold">
              <tr>
                <th className="p-2.5 w-14">Sl No</th>
                <th className="p-2.5">Photo</th>
                <th className="p-2.5">Class/Sec/Roll</th>
                <th className="p-2.5">Session</th>
                <th className="p-2.5">Name &amp; DOB</th>
                <th className="p-2.5">Father</th>
                <th className="p-2.5">ID / PEN</th>
                <th className="p-2.5 text-center">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((s, idx) => (
                <tr key={s.id}>
                  <td className="p-2.5 font-extrabold text-indigo-900">
                    {idx + 1}
                  </td>
                  <td className="p-2">
                    {s.photoUrl ? (
                      <img
                        src={s.photoUrl}
                        alt=""
                        className="w-8 h-10 object-cover rounded"
                      />
                    ) : (
                      '-'
                    )}
                  </td>
                  <td className="p-2 font-bold">
                    {s.studentClass}-{s.section || 'A'} • Roll {s.rollNo}
                  </td>
                  <td className="p-2 font-semibold text-emerald-800">
                    {formatSessionForClass(
                      s.studentClass,
                      s.session || activeSession
                    )}
                  </td>
                  <td className="p-2">
                    <strong>{s.name}</strong>
                    <div className="text-[11px] text-slate-500">{s.dob}</div>
                  </td>
                  <td className="p-2">{s.guardianName}</td>
                  <td className="p-2 text-[11px]">
                    ID: {s.stateId}
                    <br />
                    PEN: {s.penNumber}
                  </td>
                  <td className="p-2 text-center">
                    <button
                      onClick={() => {
                        setEditingId(s.id);
                        setName(s.name || '');
                        setStateId(s.stateId || '');
                        setPenNumber(s.penNumber || '');
                        setGuardianName(s.guardianName || '');
                        setMotherName(s.motherName || '');
                        setPhone(s.phone || '');
                        setDob(s.dob || '');
                        setStudentClass(s.studentClass || 'V');
                        setSection(s.section || 'A');
                        setRollNo(s.rollNo || '');
                        setPhotoUrl(s.photoUrl || '');
                        setBloodGroup(s.bloodGroup || '');
                        setGender(s.gender || 'Male');
                        setCaste(s.caste || 'GENERAL');
                        setVillage(s.village || '');
                        setPostOffice(s.postOffice || '');
                        setDistrict(s.district || 'Nadia');
                        setAadhaar(s.aadhaar || '');
                        setCwsn(s.cwsn || 'No');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded font-bold inline-flex items-center gap-1"
                    >
                      <Edit2 className="w-3 h-3" /> Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-red-50/60 p-5 rounded-2xl border-2 border-red-200 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-extrabold text-sm text-red-800 flex items-center gap-1.5">
              <Trash2 className="w-4 h-4" /> Delete Current Student Record
              (Search &amp; Delete)
            </h4>
            <p className="text-[11px] text-slate-600">
              ভুলবশত ডিলিট এড়াতে মূল তালিকা থেকে Delete বাটন সরানো হয়েছে। কোনো
              ছাত্রের রেকর্ড মুছতে নিচে নাম, বাবার নাম, PEN বা ID লিখে সার্চ
              করুন:
            </p>
          </div>
          {deleteSearchQuery && (
            <button
              type="button"
              onClick={() => setDeleteSearchQuery('')}
              className="text-xs font-bold text-slate-600 underline"
            >
              Clear
            </button>
          )}
        </div>

        <input
          type="text"
          value={deleteSearchQuery}
          onChange={(e) => setDeleteSearchQuery(e.target.value)}
          placeholder="ডিলিট করার জন্য ছাত্রের নাম, বাবার নাম, PEN বা State ID লিখুন..."
          className="w-full px-3.5 py-2 border border-red-300 rounded-xl text-xs bg-white font-semibold"
        />

        {deleteSearchQuery.trim() !== '' && (
          <div className="bg-white rounded-xl border overflow-x-auto">
            {deleteMatches.length === 0 ? (
              <p className="p-3 text-xs text-center text-slate-500">
                কোনো ছাত্র খুঁজে পাওয়া যায়নি।
              </p>
            ) : (
              <table className="w-full text-xs text-left">
                <thead className="bg-red-100 text-red-950 font-bold">
                  <tr>
                    <th className="p-2">Class/Sec/Roll</th>
                    <th className="p-2">Student Name</th>
                    <th className="p-2">Father&apos;s Name</th>
                    <th className="p-2">DOB</th>
                    <th className="p-2">ID / PEN</th>
                    <th className="p-2 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {deleteMatches.map((st) => (
                    <tr key={st.id} className="hover:bg-red-50/50">
                      <td className="p-2 font-bold">
                        {st.studentClass}-{st.section || 'A'} • Roll {st.rollNo}
                      </td>
                      <td className="p-2 font-black">{st.name}</td>
                      <td className="p-2">{st.guardianName || '-'}</td>
                      <td className="p-2">{st.dob || '-'}</td>
                      <td className="p-2 text-[11px]">
                        {st.stateId || st.penNumber || '-'}
                      </td>
                      <td className="p-2 text-center">
                        <button
                          type="button"
                          onClick={() => triggerStudentDelete(st)}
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

// ============================================================================
// 4. STUDENT PROMOTION MODULE
// ============================================================================
export function StudentPromotionModule({
  db,
  appId,
  students,
  showToast,
  currentSession,
}) {
  const [fromClass, setFromClass] = useState('V');
  const [fromSection, setFromSection] = useState('A');
  const [toSession, setToSession] = useState(
    String((parseInt(String(currentSession).split('-')[0], 10) || 2026) + 1)
  );
  const [newRolls, setNewRolls] = useState({});
  const [newSections, setNewSections] = useState({});
  const [selectedIds, setSelectedIds] = useState({});

  const sourceStudents = students.filter(
    (s) => s.studentClass === fromClass && (s.section || 'A') === fromSection
  );
  const targetClass = getNextClass(fromClass);
  const targetSections =
    targetClass === 'PASSED OUT' ? ['A'] : getSectionsForClass(targetClass);

  const handlePromote = async () => {
    const list = sourceStudents.filter((s) => selectedIds[s.id] !== false);
    if (!list.length) return showToast('Select students first', 'error');
    const colRef = collection(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'students'
    );
    const formattedTargetSess = formatSessionForClass(targetClass, toSession);
    for (const st of list) {
      await updateDoc(doc(colRef, st.id), {
        studentClass: targetClass,
        section: newSections[st.id] || targetSections[0],
        rollNo:
          Number(newRolls[st.id]) > 0 ? Number(newRolls[st.id]) : st.rollNo,
        session: formattedTargetSess,
      });
    }
    showToast(
      `${list.length} students promoted to Class ${targetClass} (${formattedTargetSess})!`
    );
  };
  const handleMoveXToOld = async () => {
    const list = sourceStudents.filter((s) => selectedIds[s.id] !== false);
    if (!list.length) return showToast('Select students first', 'error');

    const confirmMove = window.confirm(
      `মোট ${list.length} জন ছাত্রকে Sec A-OLD-এ সরানো হবে। আপনি কি নিশ্চিত?`
    );
    if (!confirmMove) return;

    try {
      const colRef = collection(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        'students'
      );
      for (const st of list) {
        await updateDoc(doc(colRef, st.id), {
          section: 'A-OLD',
          session: toSession,
        });
      }
      showToast(`${list.length} জন ছাত্রকে Sec A-OLD-এ সরানো হয়েছে!`);
    } catch (err) {
      console.error(err);
      showToast('আপডেট করতে সমস্যা হয়েছে', 'error');
    }
  };

  return (
    <div className="bg-white p-6 rounded-2xl border space-y-4">
      <div className="flex flex-wrap justify-between gap-2 items-center">
        <h3 className="font-bold text-base">
          Student Promotion ({currentSession} →{' '}
          {formatSessionForClass(targetClass, toSession)})
        </h3>
        <div className="flex gap-2">
          <select
            value={fromClass}
            onChange={(e) => setFromClass(e.target.value)}
            className="px-3 py-1.5 border rounded text-xs font-bold"
          >
            {CLASSES.map((c) => (
              <option key={c} value={c}>
                Class {c}
              </option>
            ))}
          </select>
          <select
            value={fromSection}
            onChange={(e) => setFromSection(e.target.value)}
            className="px-3 py-1.5 border rounded text-xs font-bold"
          >
            {getSectionsForClass(fromClass).map((s) => (
              <option key={s} value={s}>
                Sec {s}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={toSession}
            onChange={(e) => setToSession(e.target.value)}
            placeholder="Next Session"
            className="w-24 px-2 py-1.5 border rounded text-xs font-bold"
          />
          {fromClass === 'X' && fromSection === 'A' && (
            <button
              type="button"
              onClick={handleMoveXToOld}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg shadow-sm transition"
            >
              Move X-A → X-A-OLD
            </button>
          )}
        </div>
      </div>
      <table className="w-full text-xs text-left border">
        <thead className="bg-slate-100">
          <tr>
            <th className="p-2">Select</th>
            <th className="p-2">Old Roll</th>
            <th className="p-2">Name</th>
            <th className="p-2">New Sec</th>
            <th className="p-2">New Roll</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {sourceStudents.map((s) => (
            <tr key={s.id}>
              <td className="p-2">
                <input
                  type="checkbox"
                  checked={selectedIds[s.id] !== false}
                  onChange={(e) =>
                    setSelectedIds((p) => ({ ...p, [s.id]: e.target.checked }))
                  }
                />
              </td>
              <td className="p-2">{s.rollNo}</td>
              <td className="p-2 font-bold">{s.name}</td>
              <td className="p-2">
                <select
                  value={newSections[s.id] || targetSections[0]}
                  onChange={(e) =>
                    setNewSections((p) => ({ ...p, [s.id]: e.target.value }))
                  }
                  className="border rounded px-2 py-1"
                >
                  {targetSections.map((ts) => (
                    <option key={ts} value={ts}>
                      {ts}
                    </option>
                  ))}
                </select>
              </td>
              <td className="p-2">
                <input
                  type="number"
                  value={newRolls[s.id] ?? s.rollNo}
                  onChange={(e) =>
                    setNewRolls((p) => ({ ...p, [s.id]: e.target.value }))
                  }
                  className="w-20 border rounded px-2 py-1 font-bold"
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button
        onClick={handlePromote}
        className="px-5 py-2 bg-emerald-600 text-white font-bold rounded-xl text-xs"
      >
        Promote Selected to Class {targetClass}
      </button>
    </div>
  );
}

// ============================================================================
// 5. AUTO ID CARD GENERATOR
// ============================================================================
export function IDCardModule({ students, schoolInfo, activeSession }) {
  const [selectedClass, setSelectedClass] = useState('V');
  const [selectedSection, setSelectedSection] = useState('A');
  const filtered = students.filter(
    (s) =>
      s.studentClass === selectedClass && (s.section || 'A') === selectedSection
  );
  const pages = [];
  for (let i = 0; i < filtered.length; i += 9)
    pages.push(filtered.slice(i, i + 9));
  const validUptoText = getCardValidity(selectedClass, activeSession);

  return (
    <div className="space-y-4">
      <div className="no-print bg-white p-4 rounded-2xl border flex justify-between items-center">
        <div className="flex gap-2">
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="px-3 py-1.5 border rounded text-xs font-bold"
          >
            {CLASSES.map((c) => (
              <option key={c} value={c}>
                Class {c}
              </option>
            ))}
          </select>
          <select
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value)}
            className="px-3 py-1.5 border rounded text-xs font-bold"
          >
            {getSectionsForClass(selectedClass).map((s) => (
              <option key={s} value={s}>
                Sec {s}
              </option>
            ))}
          </select>
        </div>
        <button
          onClick={() => window.print()}
          className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl flex items-center gap-2"
        >
          <Printer className="w-4 h-4" /> Print A4 (9 Cards/Page)
        </button>
      </div>
      {pages.map((pageCards, idx) => (
        <div
          key={idx}
          className="id-card-sheet grid grid-cols-3 gap-0 bg-white border border-slate-900 mx-auto box-border"
          style={{ width: '159mm' }}
        >
          {pageCards.map((s) => (
            <div
              key={s.id}
              className="relative overflow-hidden border-r border-b border-slate-400 flex flex-col justify-between bg-white box-border"
              style={{ width: '53mm', height: '85mm' }}
            >
              {/* পুরো সাদা জায়গা জুড়ে হালকা আড়াআড়ি স্কুলের নামের ওয়াটারমার্ক */}
              <div
                aria-hidden="true"
                className="pointer-events-none select-none absolute -inset-10 flex flex-col justify-center gap-1.5 -rotate-[28deg] z-0 overflow-hidden"
              >
                {Array.from({ length: 18 }).map((_, i) => (
                  <div
                    key={i}
                    className="text-center text-[7px] font-extrabold tracking-widest uppercase text-[#0f294a] opacity-[0.06] whitespace-nowrap leading-none"
                  >
                    {schoolInfo?.name || 'SENPARA RADHARANI HIGH SCHOOL (H.S.)'}{' '}
                    •{' '}
                    {schoolInfo?.name || 'SENPARA RADHARANI HIGH SCHOOL (H.S.)'}
                  </div>
                ))}
              </div>

              {/* ১. উপরের হেডার: Sample 3-এর মতো ছবির পেছনে কমলা ও নেভি-ব্লু শেপ */}
              <div className="relative z-10 h-[31mm] w-full shrink-0">
                <svg
                  viewBox="0 0 200 120"
                  className="absolute inset-0 w-full h-full"
                  preserveAspectRatio="none"
                >
                  {/* ১. বামপাশ থেকে নিচে যাওয়া মসৃণ কমলা (Saffron) বেস শেপ */}
                  <path
                    d="M0,0 L200,0 L200,66 Q105,112 0,92 Z"
                    fill="#f97316"
                  />
                  {/* ২. তার ওপর মূল নেভি-ব্লু হেডার (মসৃণ ওয়েভ, নিচে চিকন কমলা বর্ডার দেখা যাবে) */}
                  <path
                    d="M0,0 L200,0 L200,56 Q105,102 0,80 Z"
                    fill="#0f294a"
                  />
                  {/* ৩. বামপাশে লোগোর ঠিক পেছনে হালকা বাঁকানো কমলা অ্যাকসেন্ট */}
                  <path d="M0,0 L48,0 Q42,46 0,68 Z" fill="#f97316" />
                </svg>

                {/* হেডারের ভেতরের লোগো ও স্কুলের নাম */}
                <div className="relative z-10 px-1.5 pt-2 flex items-start gap-1.5">
                  <div className="w-9 h-9 rounded-full bg-white p-0.5 shadow-sm ring-1 ring-orange-200 flex items-center justify-center shrink-0 overflow-hidden mt-0.5">
                    {schoolInfo?.logoUrl && (
                      <img
                        src={schoolInfo.logoUrl}
                        alt="Logo"
                        className="w-full h-full object-contain rounded-full"
                      />
                    )}
                  </div>
                  <div className="flex-1 text-center leading-tight min-w-0 pr-0.5">
                    <div className="text-[8.5px] font-extrabold text-white tracking-wide uppercase leading-tight">
                      {schoolInfo?.name ||
                        'SENPARA RADHARANI HIGH SCHOOL (H.S.)'}
                    </div>
                    <div className="text-[7px] text-slate-200 font-medium mt-0.5 leading-none">
                      {schoolInfo?.address || 'Senpara, Karimpur, Nadia'}
                    </div>
                    <div className="text-[6.8px] text-[#fdba74] font-bold tracking-wide mt-0.5 leading-none">
                      UDISE: {schoolInfo?.udise || '19101000605'}
                    </div>
                  </div>
                </div>
              </div>

              {/* মাঝখানে বড় ছবি (কমলা শেপের ওপর সুন্দরভাবে বসা) */}
              <div className="relative z-20 flex justify-center -mt-[14.5mm]">
                <div className="w-[19mm] h-[22.5mm] rounded-lg border-2 border-white shadow-md bg-slate-100 ring-1 ring-slate-200 overflow-hidden flex items-center justify-center">
                  {s.photoUrl ? (
                    <img
                      src={s.photoUrl}
                      alt={s.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-[8px] font-bold text-slate-400">
                      PHOTO
                    </span>
                  )}
                </div>
              </div>

              {/* ২. ছাত্র/ছাত্রীর নাম ও আরও বড় Class | Sec | Roll ব্যাজ */}
              <div className="relative z-10 text-center px-3 mt-1">
                <div className="text-[11.5px] font-extrabold text-[#0f294a] leading-tight uppercase truncate">
                  {s.name}
                </div>
                <div className="mx-auto mt-0.5 w-[88%] bg-[#f97316] text-white rounded-md py-[2.5px] px-2 text-[9.5px] font-extrabold tracking-wide shadow-sm flex items-center justify-between">
                  <span>Class: {s.studentClass || s.className}</span>
                  <span className="opacity-70">|</span>
                  <span>Sec: {s.section || 'A'}</span>
                  <span className="opacity-70">|</span>
                  <span>Roll: {s.rollNo}</span>
                </div>
              </div>

              {/* নিচের ঝরঝরে তথ্যের তালিকা */}
              <div className="relative z-10 mx-2.5 mt-1 text-[8.3px] leading-tight">
                <div className="grid grid-cols-[13.5mm_1fr] items-center py-[2px] border-b border-slate-300/80">
                  <span className="text-[#0f294a] font-bold">FATHER:</span>
                  <span className="font-extrabold text-slate-950 truncate uppercase">
                    {s.fatherName || s.father || s.guardianName || ''}
                  </span>
                </div>
                <div className="grid grid-cols-[13.5mm_1fr] items-center py-[2px] border-b border-slate-300/80">
                  <span className="text-[#0f294a] font-bold">D.O.B.:</span>
                  <span className="font-extrabold text-slate-950">{s.dob}</span>
                </div>
                <div className="grid grid-cols-[13.5mm_1fr] items-center py-[2px] border-b border-slate-300/80">
                  <span className="text-[#0f294a] font-bold">Mob:</span>
                  <span className="font-extrabold text-slate-950">
                    {s.phone || s.mobile || ''}
                  </span>
                </div>
                <div className="grid grid-cols-[13.5mm_1fr] items-center py-[2px] border-b border-slate-300/80">
                  <span className="text-[#0f294a] font-bold">State ID:</span>
                  <span className="font-extrabold text-[#fdba74] text-[9.5px] tracking-wide tabular-nums">
                    {s.stateId}
                  </span>
                </div>
                <div className="grid grid-cols-[13.5mm_1fr] items-center py-[2px]">
                  <span className="text-[#0f294a] font-bold">PEN No:</span>
                  <span className="font-extrabold text-[#fdba74] text-[9.5px] tracking-wide tabular-nums">
                    {s.penNo || s.pen || s.penNumber || ''}
                  </span>
                </div>
              </div>

              {/* ৩. নিচের ফুটার: উচ্চতা কমিয়ে নিচু ও Sample 3-এর মতো পরিপাটি */}
              <div className="relative z-10 h-[11mm] w-full shrink-0 mt-auto flex items-end justify-between overflow-hidden">
                <svg
                  viewBox="0 0 200 44"
                  className="absolute inset-0 w-full h-full"
                  preserveAspectRatio="none"
                >
                  {/* নেভি ব্লু বাঁকানো শেপ */}
                  <path d="M0,4 L54,4 Q78,4 94,44 L0,44 Z" fill="#0f294a" />
                  {/* তার ওপর চিকন কমলা বর্ডার */}
                  <path
                    d="M0,0 L56,0 Q82,0 100,44 L94,44 Q78,4 54,4 L0,4 Z"
                    fill="#f97316"
                  />
                </svg>

                {/* বামপাশে Valid Upto */}
                <div className="relative z-10 pl-1.5 pb-3.5 leading-tight text-white">
                  <div className="text-[5.2px] font-semibold uppercase tracking-wider text-orange-200 leading-none">
                    VALID UPTO:
                  </div>
                  <div className="text-[6.8px] font-extrabold tracking-tight mt-0.5 leading-none">
                    SESSION {activeSession || schoolInfo?.session || '2026'}
                  </div>
                </div>

                {/* ডানপাশে সিগনেচার */}
                <div className="relative z-10 pr-4 pb-1.5 text-center leading-none flex flex-col items-center">
                  {schoolInfo?.signatureUrl && (
                    <img
                      src={schoolInfo.signatureUrl}
                      alt="Sign"
                      className="h-3.5 object-contain mb-0.5"
                    />
                  )}
                  <div className="text-[7px] font-extrabold text-black border-t border-slate-700 pt-0.5 px-1.5 whitespace-nowrap">
                    Signature of T.I.C.
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

// ============================================================================
// 6. OFFICIAL CHARACTER CERTIFICATE GENERATOR + EX-STUDENTS ARCHIVE (1970+)
// ============================================================================
export function CharacterCertificateModule({
  db,
  appId,
  students,
  schoolInfo,
  activeSession,
  certLogs = [],
  showToast,
  setConfirmModal,
}) {
  const [subTab, setSubTab] = useState('certificate');

  const [exStudents, setExStudents] = useState([]);
  const [editingExId, setEditingExId] = useState(null);
  const [exAdmYear, setExAdmYear] = useState('');
  const [exAdmSlNo, setExAdmSlNo] = useState('');
  const [exAdmDate, setExAdmDate] = useState('');
  const [exName, setExName] = useState('');
  const [exFatherName, setExFatherName] = useState('');
  const [exDob, setExDob] = useState('');
  const [exAdmClass, setExAdmClass] = useState('V');
  const [exRegBookNo, setExRegBookNo] = useState('');
  const [exRegPageNo, setExRegPageNo] = useState('');
  const [exVillage, setExVillage] = useState('');
  const [exPostOffice, setExPostOffice] = useState('Senpara');
  const [exDistrict, setExDistrict] = useState('Nadia');
  const [exLeavingClass, setExLeavingClass] = useState('X');
  const [exLastSession, setExLastSession] = useState('');

  const [filterExYear, setFilterExYear] = useState('ALL');
  const [searchExQuery, setSearchExQuery] = useState('');
  const [certExSearch, setCertExSearch] = useState('');
  const [verifiedExRecord, setVerifiedExRecord] = useState(null);

  const [exDeleteSearch, setExDeleteSearch] = useState('');
  const [localExDeleteTarget, setLocalExDeleteTarget] = useState(null);

  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [studentName, setStudentName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [village, setVillage] = useState('');
  const [postOffice, setPostOffice] = useState('Senpara');
  const [district, setDistrict] = useState('Nadia');
  const [studentStatus, setStudentStatus] = useState('current');
  const [studentClass, setStudentClass] = useState('X');
  const [section, setSection] = useState('A');
  const [rollNo, setRollNo] = useState('');
  const [sessionYear, setSessionYear] = useState(activeSession);
  const [dob, setDob] = useState('');
  const [regRefText, setRegRefText] = useState('');
  const [issueDate, setIssueDate] = useState(
    new Date().toLocaleDateString('en-GB')
  );

  const exColRef = collection(
    db,
    'artifacts',
    appId,
    'public',
    'data',
    'exStudents'
  );

  useEffect(() => {
    if (!db || !appId) return;
    const unsub = onSnapshot(exColRef, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => {
        const yA =
          parseInt(String(a.admissionYear || '0').split('-')[0], 10) || 0;
        const yB =
          parseInt(String(b.admissionYear || '0').split('-')[0], 10) || 0;
        if (yB !== yA) return yB - yA;
        return (Number(a.admissionSlNo) || 0) - (Number(b.admissionSlNo) || 0);
      });
      setExStudents(list);
    });
    return () => unsub();
  }, [db, appId]);

  const resetExForm = () => {
    setEditingExId(null);
    setExAdmYear('');
    setExAdmSlNo('');
    setExAdmDate('');
    setExName('');
    setExFatherName('');
    setExDob('');
    setExAdmClass('V');
    setExRegBookNo('');
    setExRegPageNo('');
    setExVillage('');
    setExPostOffice('Senpara');
    setExDistrict('Nadia');
    setExLeavingClass('X');
    setExLastSession('');
  };

  const handleSaveExStudent = async (e) => {
    e.preventDefault();
    if (!exName.trim() || !exAdmYear.trim()) {
      return showToast('Admission Year এবং Student Name আবশ্যক!', 'error');
    }
    const cleanYear = normYear(exAdmYear);
    const payload = {
      admissionYear: cleanYear,
      admissionSlNo: exAdmSlNo.trim(),
      admissionDate: exAdmDate.trim(),
      name: exName.trim().toUpperCase(),
      fatherName: exFatherName.trim().toUpperCase(),
      dob: exDob.trim(),
      admissionClass: exAdmClass.trim().toUpperCase(),
      regBookNo: exRegBookNo.trim(),
      regPageNo: exRegPageNo.trim(),
      village: exVillage.trim(),
      postOffice: exPostOffice.trim() || 'Senpara',
      district: exDistrict.trim() || 'Nadia',
      leavingClass: exLeavingClass.trim().toUpperCase() || 'X',
      lastSession: exLastSession.trim() ? normYear(exLastSession) : cleanYear,
    };
    if (editingExId) {
      await updateDoc(doc(exColRef, editingExId), payload);
      showToast('Ex-Student রেকর্ড আপডেট হয়েছে!');
    } else {
      await addDoc(exColRef, { ...payload, createdAt: serverTimestamp() });
      showToast('Ex-Student আর্কাইভে সেভ হয়েছে!');
    }
    resetExForm();
  };

  const handleExCSVUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const rows = parseCSVText(ev.target.result);
        if (!rows || rows.length === 0) {
          showToast('CSV ফাইলে কোনো সঠিক তথ্য পাওয়া যায়নি!');
          return;
        }

        showToast(
          `মোট ${rows.length}টি রেকর্ড প্রসেস হচ্ছে, অনুগ্রহ করে অপেক্ষা করুন...`
        );

        const bySlNoMap = new Map();
        const byNameMap = new Map();

        exStudents.forEach((ex) => {
          const yr = normYear(ex.admissionYear || '').trim();
          const sl = String(ex.admissionSlNo || '').trim();
          const nm = (ex.name || '').trim().toUpperCase();
          const fn = (ex.fatherName || '').trim().toUpperCase();

          if (yr && sl) bySlNoMap.set(`${yr}__${sl}`, ex);
          if (yr && nm) byNameMap.set(`${yr}__${nm}__${fn}`, ex);
        });

        let addedCount = 0;
        let updatedCount = 0;
        const operations = [];

        for (const r of rows) {
          const sName = getField(r, ['name', 'studentname']);
          const aYear = normYear(
            getField(r, ['admissionyear', 'year', 'session'])
          );
          if (!sName || !aYear || sName.toUpperCase().startsWith('EXAMPLE:')) {
            continue;
          }

          const aSlNo = getField(r, ['admissionslno', 'slno', 'serialno']);
          const aDate = getField(r, [
            'dateofadmission',
            'admissiondate',
            'admdate',
          ]);
          const fName = getField(r, [
            "father's name",
            'fathersname',
            'fathername',
            'guardianname',
          ]).toUpperCase();

          let existing = null;
          if (aSlNo && bySlNoMap.has(`${aYear}__${aSlNo}`)) {
            existing = bySlNoMap.get(`${aYear}__${aSlNo}`);
          } else if (
            byNameMap.has(`${aYear}__${sName.toUpperCase()}__${fName}`)
          ) {
            existing = byNameMap.get(
              `${aYear}__${sName.toUpperCase()}__${fName}`
            );
          }

          const rawLastSession = getField(r, ['lastsession']);
          const payload = {
            admissionYear: aYear,
            admissionSlNo: aSlNo || existing?.admissionSlNo || '',
            admissionDate:
              aDate ||
              existing?.admissionDate ||
              existing?.dateOfAdmission ||
              '',
            name: sName.toUpperCase(),
            fatherName: fName || existing?.fatherName || '',
            dob: getField(r, ['dob', 'dateofbirth']) || existing?.dob || '',
            admissionClass:
              getField(r, ['admissionclass', 'class']).toUpperCase() ||
              existing?.admissionClass ||
              'V',
            regBookNo:
              getField(r, ['registerbookno', 'regbookno', 'bookno', 'khata']) ||
              existing?.regBookNo ||
              '',
            regPageNo:
              getField(r, ['registerpageno', 'regpageno', 'pageno', 'page']) ||
              existing?.regPageNo ||
              '',
            village: getField(r, ['village']) || existing?.village || '',
            postOffice:
              getField(r, ['postoffice', 'po']) ||
              existing?.postOffice ||
              'Senpara',
            district:
              getField(r, ['district']) || existing?.district || 'Nadia',
            leavingClass:
              getField(r, ['leavingclass', 'lastclass']).toUpperCase() ||
              existing?.leavingClass ||
              'X',
            lastSession: rawLastSession
              ? normYear(rawLastSession)
              : existing?.lastSession || aYear,
          };

          if (existing) {
            operations.push({ type: 'update', id: existing.id, payload });
            updatedCount++;
          } else {
            const newRecord = { ...payload, createdAt: serverTimestamp() };
            operations.push({ type: 'add', payload: newRecord });
            addedCount++;
            if (aSlNo)
              bySlNoMap.set(`${aYear}__${aSlNo}`, { ...newRecord, id: 'temp' });
            byNameMap.set(`${aYear}__${sName.toUpperCase()}__${fName}`, {
              ...newRecord,
              id: 'temp',
            });
          }
        }

        const BATCH_SIZE = 450;
        const firestoreDb = exColRef.firestore;

        for (let i = 0; i < operations.length; i += BATCH_SIZE) {
          const chunk = operations.slice(i, i + BATCH_SIZE);
          const batch = writeBatch(firestoreDb);

          chunk.forEach((op) => {
            if (op.type === 'update') {
              batch.update(doc(exColRef, op.id), op.payload);
            } else {
              const newDocRef = doc(exColRef);
              batch.set(newDocRef, op.payload);
            }
          });

          await batch.commit();
        }

        showToast(
          `দ্রুত CSV সম্পন্ন: ${addedCount} জন নতুন যুক্ত হয়েছে এবং ${updatedCount} জন পুরনো রেকর্ড আপডেট হয়েছে!`
        );
      } catch (err) {
        console.error('Bulk CSV Upload Error:', err);
        showToast('CSV আপলোডে সমস্যা হয়েছে! কনসোল বা ইন্টারনেট চেক করুন।');
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  const loadExStudentToCertificate = (ex) => {
    setSelectedStudentId(`ex_${ex.id}`);
    setVerifiedExRecord(ex);
    setStudentStatus('ex');
    setStudentName(ex.name || '');
    setFatherName(ex.fatherName || '');
    setVillage(ex.village || '');
    setPostOffice(ex.postOffice || 'Senpara');
    setDistrict(ex.district || 'Nadia');
    setStudentClass(ex.leavingClass || ex.admissionClass || 'X');
    setSection('A');
    setRollNo(ex.admissionSlNo || '');
    setSessionYear(ex.lastSession || ex.admissionYear || '');
    setDob(ex.dob || '');
    setRegRefText(
      `Adm. Year: ${ex.admissionYear || '-'}, Adm. Sl: ${
        ex.admissionSlNo || '-'
      }, Reg. Book: ${ex.regBookNo || '-'}, Page: ${ex.regPageNo || '-'}`
    );
    setSubTab('certificate');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`${ex.name}-এর তথ্য রেজিস্টার অনুযায়ী লোড হয়েছে!`);
  };

  const certSearchMatches = certExSearch.trim()
    ? exStudents
        .filter((ex) => {
          const q = certExSearch.toLowerCase().trim();
          return (
            ex.name?.toLowerCase().includes(q) ||
            ex.fatherName?.toLowerCase().includes(q) ||
            String(ex.admissionYear || '').includes(q) ||
            String(ex.admissionSlNo || '')
              .toLowerCase()
              .includes(q)
          );
        })
        .slice(0, 12)
    : [];

  const exDeleteMatches = exDeleteSearch.trim()
    ? exStudents
        .filter((ex) => {
          const q = exDeleteSearch.toLowerCase().trim();
          return (
            ex.name?.toLowerCase().includes(q) ||
            ex.fatherName?.toLowerCase().includes(q) ||
            String(ex.admissionYear || '').includes(q) ||
            String(ex.admissionSlNo || '')
              .toLowerCase()
              .includes(q)
          );
        })
        .slice(0, 15)
    : [];

  const triggerExStudentDelete = (ex) => {
    if (setConfirmModal) {
      setConfirmModal({
        title: 'Delete Ex-Student Record?',
        message: `আপনি কি নিশ্চিতভাবে ${ex.name} (Adm. Year: ${
          ex.admissionYear
        }, Sl No: ${ex.admissionSlNo || '-'})-এর রেকর্ড ডিলিট করতে চান?`,
        onConfirm: async () => {
          await deleteDoc(doc(exColRef, ex.id));
          showToast(`${ex.name}-এর রেকর্ড ডিলিট হয়েছে!`);
        },
      });
    } else {
      setLocalExDeleteTarget(ex);
    }
  };

  const handlePrintAndLog = async () => {
    if (studentName.trim() && db && appId) {
      try {
        await addDoc(
          collection(
            db,
            'artifacts',
            appId,
            'public',
            'data',
            'certificateLogs'
          ),
          {
            studentName: studentName.trim().toUpperCase(),
            fatherName: fatherName.trim().toUpperCase(),
            studentStatus,
            studentClass,
            rollNo,
            sessionYear,
            regRefText,
            issueDate,
            createdAt: serverTimestamp(),
          }
        );
        if (showToast) showToast('Certificate saved in Issue Register!');
      } catch (e) {}
    }
    window.print();
  };

  return (
    <div className="space-y-6">
      {localExDeleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-xl border-2 border-red-200">
            <h4 className="font-extrabold text-base text-red-700">
              Confirm Delete Ex-Student?
            </h4>
            <p className="text-xs text-slate-700 leading-relaxed">
              আপনি কি সত্যিই <strong>{localExDeleteTarget.name}</strong> (Adm.
              Year: {localExDeleteTarget.admissionYear}, Sl No:{' '}
              {localExDeleteTarget.admissionSlNo || '-'})-এর রেকর্ড আর্কাইভ থেকে
              স্থায়ীভাবে ডিলিট করতে চান?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setLocalExDeleteTarget(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 rounded-xl text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await deleteDoc(doc(exColRef, localExDeleteTarget.id));
                  showToast(
                    `${localExDeleteTarget.name}-এর রেকর্ড ডিলিট হয়েছে!`
                  );
                  setLocalExDeleteTarget(null);
                }}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="no-print bg-white p-3 rounded-2xl border flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('certificate')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition ${
              subTab === 'certificate'
                ? 'bg-indigo-950 text-amber-300 shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Printer className="w-4 h-4" /> 1. Character Certificate Generator
          </button>
          <button
            type="button"
            onClick={() => setSubTab('exArchive')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition ${
              subTab === 'exArchive'
                ? 'bg-amber-500 text-indigo-950 shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <History className="w-4 h-4" /> 2. Admission Register (1970+) [
            {exStudents.length}]
          </button>
        </div>
      </div>

      {subTab === 'exArchive' && (
        <ExStudentsSection
          exColRef={exColRef}
          exStudents={exStudents}
          students={students}
          editingExId={editingExId}
          setEditingExId={setEditingExId}
          exAdmYear={exAdmYear}
          setExAdmYear={setExAdmYear}
          exAdmSlNo={exAdmSlNo}
          setExAdmSlNo={setExAdmSlNo}
          exAdmDate={exAdmDate}
          setExAdmDate={setExAdmDate}
          exName={exName}
          setExName={setExName}
          exFatherName={exFatherName}
          setExFatherName={setExFatherName}
          exDob={exDob}
          setExDob={setExDob}
          exAdmClass={exAdmClass}
          setExAdmClass={setExAdmClass}
          exRegBookNo={exRegBookNo}
          setExRegBookNo={setExRegBookNo}
          exRegPageNo={exRegPageNo}
          setExRegPageNo={setExRegPageNo}
          exVillage={exVillage}
          setExVillage={setExVillage}
          exPostOffice={exPostOffice}
          setExPostOffice={setExPostOffice}
          exDistrict={exDistrict}
          setExDistrict={setExDistrict}
          exLeavingClass={exLeavingClass}
          setExLeavingClass={setExLeavingClass}
          exLastSession={exLastSession}
          setExLastSession={setExLastSession}
          filterExYear={filterExYear}
          setFilterExYear={setFilterExYear}
          searchExQuery={searchExQuery}
          setSearchExQuery={setSearchExQuery}
          exDeleteSearch={exDeleteSearch}
          setExDeleteSearch={setExDeleteSearch}
          exDeleteMatches={exDeleteMatches}
          resetExForm={resetExForm}
          handleSaveExStudent={handleSaveExStudent}
          handleExCSVUpload={handleExCSVUpload}
          loadExStudentToCertificate={loadExStudentToCertificate}
          triggerExStudentDelete={triggerExStudentDelete}
          showToast={showToast}
        />
      )}

      {subTab === 'certificate' && (
        <>
          <div className="no-print bg-white p-5 rounded-2xl border space-y-3">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <h3 className="font-bold text-base">
                Character Certificate Generator (Current &amp; Ex-Students
                1970+)
              </h3>
              <button
                onClick={handlePrintAndLog}
                className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl flex items-center gap-2"
              >
                <Printer className="w-4 h-4" /> Save Log &amp; Print Certificate
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-300 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="font-extrabold text-amber-950 flex items-center gap-1.5">
                  <Search className="w-4 h-4 text-amber-700" /> Search
                  Ex-Student by Name / Father&apos;s Name (রেজিস্টার মিলিয়ে
                  সার্চ করুন):
                </label>
                {certExSearch && (
                  <button
                    type="button"
                    onClick={() => setCertExSearch('')}
                    className="text-[11px] font-bold text-red-600 underline"
                  >
                    Clear Search
                  </button>
                )}
              </div>

              <input
                type="text"
                value={certExSearch}
                onChange={(e) => setCertExSearch(e.target.value)}
                placeholder="প্রাক্তন ছাত্রের নাম বা বাবার নাম লিখুন (e.g. Subrata / Bimal / 1970)..."
                className="w-full px-3.5 py-2 border-2 border-amber-400 rounded-xl bg-white font-bold text-xs focus:outline-none"
              />

              {certExSearch.trim() !== '' && (
                <div className="bg-white border rounded-xl overflow-x-auto max-h-56 overflow-y-auto shadow-xs">
                  {certSearchMatches.length === 0 ? (
                    <div className="p-3 text-center text-slate-500 font-semibold">
                      এই নামে কোনো প্রাক্তন ছাত্র পাওয়া যায়নি।
                    </div>
                  ) : (
                    <table className="w-full text-[11px] text-left">
                      <thead className="bg-amber-100 text-amber-950 font-bold sticky top-0">
                        <tr>
                          <th className="p-2">Year</th>
                          <th className="p-2">Adm Sl</th>
                          <th className="p-2">Student Name</th>
                          <th className="p-2">Father&apos;s Name</th>
                          <th className="p-2">DOB</th>
                          <th className="p-2">Book &amp; Page</th>
                          <th className="p-2 text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {certSearchMatches.map((ex) => (
                          <tr key={ex.id} className="hover:bg-emerald-50">
                            <td className="p-2 font-extrabold text-indigo-900">
                              {ex.admissionYear}
                            </td>
                            <td className="p-2 font-bold">
                              {ex.admissionSlNo || '-'}
                            </td>
                            <td className="p-2 font-black">{ex.name}</td>
                            <td className="p-2">{ex.fatherName || '-'}</td>
                            <td className="p-2 font-semibold">
                              {ex.dob || '-'}
                            </td>
                            <td className="p-2 font-bold text-slate-700">
                              Book: {ex.regBookNo || '-'}, Pg:{' '}
                              {ex.regPageNo || '-'}
                            </td>
                            <td className="p-2 text-center">
                              <button
                                type="button"
                                onClick={() => {
                                  loadExStudentToCertificate(ex);
                                  setCertExSearch('');
                                }}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded text-[11px]"
                              >
                                Select &amp; Fill
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {verifiedExRecord && studentStatus === 'ex' && (
                <div className="p-2.5 rounded-lg bg-emerald-100/80 border border-emerald-300 flex flex-wrap items-center justify-between gap-2 text-[11px] text-emerald-950">
                  <div>
                    <strong>Register Match Verified:</strong> Adm. Year:{' '}
                    <span className="font-extrabold">
                      {verifiedExRecord.admissionYear}
                    </span>{' '}
                    | Adm. Sl No:{' '}
                    <span className="font-extrabold">
                      {verifiedExRecord.admissionSlNo || '-'}
                    </span>{' '}
                    | Adm. Class:{' '}
                    <span className="font-extrabold">
                      {verifiedExRecord.admissionClass || '-'}
                    </span>{' '}
                    | Register Book:{' '}
                    <span className="font-extrabold">
                      {verifiedExRecord.regBookNo || '-'}
                    </span>{' '}
                    | Page No:{' '}
                    <span className="font-extrabold">
                      {verifiedExRecord.regPageNo || '-'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setVerifiedExRecord(null)}
                    className="text-slate-600 hover:text-red-600 font-bold"
                  >
                    ✕
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <select
                value={
                  !selectedStudentId.startsWith('ex_') ? selectedStudentId : ''
                }
                onChange={(e) => {
                  setSelectedStudentId(e.target.value);
                  setVerifiedExRecord(null);
                  const st = students.find((s) => s.id === e.target.value);
                  if (st) {
                    setStudentStatus('current');
                    setStudentName(st.name || '');
                    setFatherName(st.guardianName || '');
                    setVillage(st.village || '');
                    setPostOffice(st.postOffice || 'Senpara');
                    setDistrict(st.district || 'Nadia');
                    setStudentClass(st.studentClass || 'X');
                    setSection(st.section || 'A');
                    setRollNo(String(st.rollNo || ''));
                    setSessionYear(st.session || activeSession);
                    setDob(st.dob || '');
                    setRegRefText('');
                  }
                }}
                className="sm:col-span-2 px-3 py-2 border rounded-lg font-semibold"
              >
                <option value="">
                  -- Or Choose Current Student (Or Type Manually Below) --
                </option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.studentClass}-{s.section || 'A'}, Roll{' '}
                    {s.rollNo})
                  </option>
                ))}
              </select>
              <select
                value={studentStatus}
                onChange={(e) => setStudentStatus(e.target.value)}
                className="px-3 py-2 border rounded-lg font-bold"
              >
                <option value="current">Current Student</option>
                <option value="ex">Ex-Student (Manual Year)</option>
              </select>
              <input
                type="text"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                placeholder="Issue Date"
                className="px-3 py-2 border rounded-lg"
              />
              <input
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="Student Name"
                className="px-3 py-2 border rounded-lg font-bold"
              />
              <input
                type="text"
                value={fatherName}
                onChange={(e) => setFatherName(e.target.value)}
                placeholder="Father Name"
                className="px-3 py-2 border rounded-lg"
              />
              <input
                type="text"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                placeholder="Village"
                className="px-3 py-2 border rounded-lg"
              />
              <input
                type="text"
                value={postOffice}
                onChange={(e) => setPostOffice(e.target.value)}
                placeholder="P.O."
                className="px-3 py-2 border rounded-lg"
              />
              <input
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="District"
                className="px-3 py-2 border rounded-lg"
              />
              <input
                type="text"
                value={studentClass}
                onChange={(e) => setStudentClass(e.target.value)}
                placeholder="Class"
                className="px-3 py-2 border rounded-lg"
              />
              <input
                type="text"
                value={rollNo}
                onChange={(e) => setRollNo(e.target.value)}
                placeholder="Roll No"
                className="px-3 py-2 border rounded-lg"
              />
              <input
                type="text"
                value={sessionYear}
                onChange={(e) => setSessionYear(e.target.value)}
                placeholder="Ex-Student Session Year (e.g. 1970 or 2024-2025)"
                className="px-3 py-2 border-2 border-amber-400 bg-amber-50/40 rounded-lg font-bold"
              />
              <input
                type="text"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                placeholder="DOB (DD/MM/YYYY)"
                className="px-3 py-2 border rounded-lg"
              />
            </div>
          </div>

          <div className="cert-print-box bg-white p-10 rounded-xl border max-w-4xl mx-auto text-slate-900">
            <div className="flex justify-between text-xs font-bold mb-1">
              <span>Mob : {schoolInfo.phone || '9609844233'}</span>
              <span>Index No.- {schoolInfo.indexNo || 'D1189'}</span>
            </div>
            <div className="text-center">
              <h1 className="text-3xl font-extrabold">{schoolInfo.name}</h1>
              <div className="inline-block bg-indigo-950 text-white text-xs font-bold px-3 py-0.5 mt-1">
                Govt. Sponsored / Co - Educational
              </div>
              <p className="text-xs font-semibold mt-1">{schoolInfo.address}</p>
            </div>
            <div className="flex justify-between mt-6 mb-4 text-sm italic font-semibold">
              <span>From : {schoolInfo.principalTitle || 'Headmaster'}</span>
              <span>
                Date :{' '}
                <span className="border-b border-dotted border-slate-700 px-4 not-italic font-bold">
                  {issueDate}
                </span>
              </span>
            </div>
            <div className="relative border-4 border-double border-blue-800 p-8 mt-6">
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-white border-2 border-blue-800 px-6 py-1">
                <span className="text-base font-bold">
                  To whom it may concern
                </span>
              </div>
              <div className="mt-4 space-y-5 text-[15px] leading-loose">
                <p>
                  This is to certify that{' '}
                  <span className="inline-block min-w-[320px] border-b border-dotted border-slate-800 font-bold uppercase px-2 text-center">
                    {studentName}
                  </span>
                </p>
                <p>
                  S / D of{' '}
                  <span className="inline-block min-w-[380px] border-b border-dotted border-slate-800 font-bold uppercase px-2 text-center">
                    {fatherName}
                  </span>
                </p>
                <p>
                  of Village{' '}
                  <span className="inline-block min-w-[210px] border-b border-dotted border-slate-800 font-bold px-2 text-center">
                    {village}
                  </span>{' '}
                  P.O.{' '}
                  <span className="inline-block min-w-[170px] border-b border-dotted border-slate-800 font-bold px-2 text-center">
                    {postOffice}
                  </span>
                </p>
                <p>
                  Dist.{' '}
                  <span className="inline-block min-w-[150px] border-b border-dotted border-slate-800 font-bold px-2 text-center">
                    {district}
                  </span>{' '}
                  <span
                    className={
                      studentStatus === 'ex'
                        ? 'line-through text-slate-400'
                        : ''
                    }
                  >
                    is a student of Class{' '}
                    <span className="inline-block min-w-[65px] border-b border-dotted border-slate-800 font-bold px-2 text-center">
                      {studentStatus === 'current' ? studentClass : ''}
                    </span>{' '}
                    Sec{' '}
                    <span className="inline-block min-w-[55px] border-b border-dotted border-slate-800 font-bold px-2 text-center">
                      {studentStatus === 'current' ? section : ''}
                    </span>
                  </span>
                </p>
                <p>
                  Roll No.{' '}
                  <span className="inline-block min-w-[85px] border-b border-dotted border-slate-800 font-bold px-2 text-center">
                    {rollNo}
                  </span>{' '}
                  /{' '}
                  <span
                    className={
                      studentStatus === 'current'
                        ? 'line-through text-slate-400'
                        : ''
                    }
                  >
                    was a student of Class{' '}
                    <span className="inline-block min-w-[70px] border-b border-dotted border-slate-800 font-bold px-2 text-center">
                      {studentStatus === 'ex' ? studentClass : ''}
                    </span>{' '}
                    of this school in the Session{' '}
                    <span className="inline-block min-w-[110px] border-b border-dotted border-slate-800 font-bold px-2 text-center">
                      {studentStatus === 'ex' ? sessionYear : ''}
                    </span>
                  </span>
                </p>
                <p className="pl-8">
                  His / Her date of birth according to the Admission Register is{' '}
                  <span className="inline-block min-w-[160px] border-b border-dotted border-slate-800 font-bold px-2 text-center">
                    {dob}
                  </span>
                </p>
                <p className="pl-8 pt-2">
                  As a student he / she is known to me and So far as I know he /
                  She bears a good moral character.
                </p>
                <p className="pl-8">I wish him / her succeed in life.</p>
              </div>
              <div className="mt-14 flex justify-end pr-6 text-center">
                <div className="flex flex-col items-center">
                  {schoolInfo.signatureUrl && (
                    <img
                      src={schoolInfo.signatureUrl}
                      alt="Signature"
                      className="h-12 object-contain mix-blend-multiply mb-1"
                    />
                  )}
                  <div className="text-sm font-bold">
                    Signature of the {schoolInfo.principalTitle || 'Headmaster'}
                  </div>
                  <div className="text-xs text-slate-600">
                    ({schoolInfo.principalName})
                  </div>
                </div>
              </div>
            </div>
          </div>

          {certLogs.length > 0 && (
            <div className="no-print bg-white p-5 rounded-2xl border space-y-3">
              <h4 className="font-bold text-sm">
                Issued Character Certificate Register ({certLogs.length})
              </h4>
              <div className="overflow-x-auto border rounded-xl">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-100 font-bold">
                    <tr>
                      <th className="p-2">Sl No</th>
                      <th className="p-2">Issue Date</th>
                      <th className="p-2">Student Name</th>
                      <th className="p-2">Status</th>
                      <th className="p-2">Class &amp; Session</th>
                      <th className="p-2">Register Ref</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {certLogs.slice(0, 20).map((log, i) => (
                      <tr key={log.id}>
                        <td className="p-2 font-bold">{i + 1}</td>
                        <td className="p-2">{log.issueDate}</td>
                        <td className="p-2 font-bold">{log.studentName}</td>
                        <td className="p-2 uppercase">{log.studentStatus}</td>
                        <td className="p-2">
                          Class {log.studentClass} ({log.sessionYear})
                        </td>
                        <td className="p-2 text-[11px] text-slate-600">
                          {log.regRefText || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ============================================================================
// 7. MARKSHEET UPLOAD & PUBLIC DOWNLOAD
// ============================================================================
export function UploadMarksheetModule({
  db,
  appId,
  uploadedMarksheets,
  students,
  showToast,
  setConfirmModal,
  activeSession,
}) {
  const [term, setTerm] = useState(EXAM_TERMS[0]);
  const [studentClass, setStudentClass] = useState('V');
  const [section, setSection] = useState('A');
  const [rollNo, setRollNo] = useState('');
  const [dob, setDob] = useState('');
  const [studentName, setStudentName] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const colRef = collection(
    db,
    'artifacts',
    appId,
    'public',
    'data',
    'uploadedMarksheets'
  );

  const handleBulkDeleteClass = () => {
    const targets = uploadedMarksheets.filter(
      (m) =>
        m.term === term &&
        m.studentClass === studentClass &&
        (m.section || 'A') === section
    );
    if (targets.length === 0) {
      return showToast(
        `Class ${studentClass}-${section} (${term})-এর কোনো মার্কশিট পাওয়া যায়নি।`,
        'error'
      );
    }
    setConfirmModal({
      title: `Delete All Class ${studentClass}-${section} Results?`,
      message: `${term}-এর Class ${studentClass} (Sec ${section})-এর মোট ${targets.length}টি মার্কশিট একসাথে ডিলিট হয়ে যাবে।`,
      onConfirm: async () => {
        for (const item of targets) {
          await deleteDoc(doc(colRef, item.id));
        }
        showToast(
          `Class ${studentClass}-${section}-এর ${targets.length}টি মার্কশিট ডিলিট হয়েছে!`
        );
      },
    });
  };

  const handleBulkCsv = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const lines = ev.target.result.split(/\r?\n/).filter((l) => l.trim());
      let count = 0;
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i]
          .split(',')
          .map((c) => c.trim().replace(/^"|"$/g, ''));
        const rNo = Number(cols[0]);
        const link = cols[1];
        if (!rNo || !link) continue;
        const st = students.find(
          (s) =>
            s.studentClass === studentClass &&
            (s.section || 'A') === section &&
            Number(s.rollNo) === rNo
        );
        const fDob = (cols[2] || st?.dob || '').trim();
        if (!fDob) continue;
        const docId =
          `${activeSession}_${term}_${studentClass}_${section}_${rNo}`.replace(
            /[^a-zA-Z0-9_]/g,
            '_'
          );
        await setDoc(doc(colRef, docId), {
          session: formatSessionForClass(studentClass, activeSession),
          term,
          studentClass,
          section,
          rollNo: rNo,
          dob: fDob,
          studentName: (st?.name || `Roll ${rNo}`).toUpperCase(),
          fileUrl: link,
          fileName: `Marksheet_${studentClass}_${section}_${rNo}.pdf`,
          updatedAt: serverTimestamp(),
        });
        count++;
      }
      showToast(`Uploaded ${count} marksheets!`);
    };
    reader.readAsText(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!rollNo || !dob || !fileUrl) return;
    const docId = `${activeSession}_${term}_${studentClass}_${section}_${Number(
      rollNo
    )}`.replace(/[^a-zA-Z0-9_]/g, '_');
    await setDoc(doc(colRef, docId), {
      session: formatSessionForClass(studentClass, activeSession),
      term,
      studentClass,
      section,
      rollNo: Number(rollNo),
      dob,
      studentName: studentName.toUpperCase() || `Roll ${rollNo}`,
      fileUrl,
      fileName: fileName || 'Marksheet.pdf',
      updatedAt: serverTimestamp(),
    });
    setRollNo('');
    setDob('');
    setStudentName('');
    setFileUrl('');
    showToast('Marksheet published!');
  };

  return (
    <div className="space-y-6">
      <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-200 flex flex-wrap justify-between items-center gap-3">
        <span className="text-xs font-bold text-emerald-950">
          Bulk CSV Upload (Roll_No, PDF_Link) for Class {studentClass}-{section}{' '}
          ({term}):
        </span>
        <div className="flex items-center gap-2">
          <label className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl cursor-pointer">
            Upload CSV{' '}
            <input
              type="file"
              accept=".csv"
              onChange={handleBulkCsv}
              className="hidden"
            />
          </label>
          <button
            type="button"
            onClick={handleBulkDeleteClass}
            className="px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl flex items-center gap-1"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete Class Results
          </button>
        </div>
      </div>
      <form
        onSubmit={handleSave}
        className="bg-white p-5 rounded-2xl border space-y-3"
      >
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs">
          <select
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            className="px-2 py-2 border rounded"
          >
            {EXAM_TERMS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select
            value={studentClass}
            onChange={(e) => setStudentClass(e.target.value)}
            className="px-2 py-2 border rounded"
          >
            {CLASSES.map((c) => (
              <option key={c} value={c}>
                Class {c}
              </option>
            ))}
          </select>
          <select
            value={section}
            onChange={(e) => setSection(e.target.value)}
            className="px-2 py-2 border rounded"
          >
            {getSectionsForClass(studentClass).map((s) => (
              <option key={s} value={s}>
                Sec {s}
              </option>
            ))}
          </select>
          <input
            type="number"
            required
            value={rollNo}
            onChange={(e) => {
              setRollNo(e.target.value);
              const st = students.find(
                (s) =>
                  s.studentClass === studentClass &&
                  (s.section || 'A') === section &&
                  Number(s.rollNo) === Number(e.target.value)
              );
              if (st) {
                setStudentName(st.name || '');
                if (st.dob) setDob(normalizeMarksheetDob(st.dob));
              }
            }}
            placeholder="Roll *"
            className="px-2 py-2 border rounded font-bold"
          />
          <input
            type="date"
            required
            value={toDateInputValue(dob)}
            onChange={(e) => setDob(normalizeMarksheetDob(e.target.value))}
            className="px-2 py-2 border rounded font-bold"
          />
          <input
            type="text"
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            placeholder="Name"
            className="px-2 py-2 border rounded"
          />
        </div>
        <div className="flex gap-2">
          <input
            type="file"
            accept=".pdf,image/*"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f && f.size <= 750 * 1024) {
                const r = new FileReader();
                r.onload = (ev) => {
                  setFileUrl(ev.target.result);
                  setFileName(f.name);
                };
                r.readAsDataURL(f);
              } else if (f) {
                alert(
                  'PDF ফাইলটি 750 KB এর বেশি ! ফাইলটি ছোট করুন  অথবা Google Drive লিংক দিন ।'
                );
                e.target.value = '';
              }
            }}
            className="text-xs"
          />
          <input
            type="text"
            required={!fileUrl.startsWith('data:')}
            value={fileUrl.startsWith('data:') ? fileName : fileUrl}
            onChange={(e) => setFileUrl(e.target.value)}
            placeholder="Or Google Drive PDF Link"
            className="flex-1 px-3 py-1.5 border rounded text-xs"
          />
          <button
            type="submit"
            className="px-4 py-1.5 bg-indigo-600 text-white font-bold rounded-lg text-xs"
          >
            Save
          </button>
        </div>
      </form>
      <div className="space-y-2">
        {Object.entries(
          uploadedMarksheets.reduce((acc, m) => {
            const key = `${m.studentClass}-${m.section || 'A'}`;
            if (!acc[key]) acc[key] = [];
            acc[key].push(m);
            return acc;
          }, {})
        ).map(([clsKey, items]) => (
          <details
            key={clsKey}
            className="bg-white rounded-2xl border overflow-hidden"
          >
            <summary className="cursor-pointer px-4 py-2.5 text-xs font-extrabold text-slate-800 bg-slate-50">
              Class {clsKey} ({items.length})
            </summary>
            <div className="divide-y">
              {items.map((m) => (
                <div
                  key={m.id}
                  className="p-3 flex justify-between items-center text-xs"
                >
                  <span>
                    <strong>
                      {m.studentClass}-{m.section} Roll {m.rollNo}
                    </strong>{' '}
                    ({m.studentName}) • {m.term} • DOB:{' '}
                    {normalizeMarksheetDob(m.dob)}
                  </span>
                  <button
                    onClick={() =>
                      setConfirmModal({
                        title: 'Delete?',
                        message: 'Delete marksheet?',
                        onConfirm: () => deleteDoc(doc(colRef, m.id)),
                      })
                    }
                    className="text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}

function normalizeMarksheetDob(val) {
  const s = String(val || '')
    .trim()
    .replace(/[/.]/g, '-');
  const p = s.split('-');
  if (p.length !== 3) return s;
  if (p[0].length === 4) {
    return `${p[2].padStart(2, '0')}-${p[1].padStart(2, '0')}-${p[0]}`;
  }
  return `${p[0].padStart(2, '0')}-${p[1].padStart(2, '0')}-${p[2]}`;
}

function toDateInputValue(val) {
  const norm = normalizeMarksheetDob(val);
  const p = norm.split('-');
  if (p.length === 3 && p[2].length === 4) {
    return `${p[2]}-${p[1]}-${p[0]}`;
  }
  return '';
}

export function PublicMarksheetDownload({ uploadedMarksheets, activeSession }) {
  const [resTerm, setResTerm] = useState(EXAM_TERMS[0]);
  const [resClass, setResClass] = useState('V');
  const [resSection, setResSection] = useState('A');
  const [resRoll, setResRoll] = useState('');
  const [resDob, setResDob] = useState('');
  const [searched, setSearched] = useState(false);
  const [matchedSheet, setMatchedSheet] = useState(null);

  return (
    <section
      id="marksheet-section"
      className="bg-white rounded-2xl border overflow-hidden"
    >
      <div className="bg-emerald-700 text-white px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-2 font-extrabold">
          <Award className="w-5 h-5 text-amber-300" /> Online Marksheet Download
          ({formatSessionForClass(resClass, activeSession)})
        </div>
        <span className="text-xs bg-emerald-800 px-3 py-1 rounded-full text-amber-200 font-bold">
          DOB Protected
        </span>
      </div>
      <div className="p-6 space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSearched(true);
            setMatchedSheet(
              uploadedMarksheets.find(
                (m) =>
                  m.term === resTerm &&
                  m.studentClass === resClass &&
                  (m.section || 'A') === resSection &&
                  Number(m.rollNo) === Number(resRoll) &&
                  normalizeMarksheetDob(m.dob) === normalizeMarksheetDob(resDob)
              ) || null
            );
          }}
          className="grid grid-cols-1 sm:grid-cols-6 gap-3 bg-slate-50 p-4 rounded-xl border"
        >
          <select
            value={resTerm}
            onChange={(e) => setResTerm(e.target.value)}
            className="px-3 py-2 border rounded text-xs font-semibold"
          >
            {EXAM_TERMS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select
            value={resClass}
            onChange={(e) => setResClass(e.target.value)}
            className="px-3 py-2 border rounded text-xs font-semibold"
          >
            {CLASSES.map((c) => (
              <option key={c} value={c}>
                Class {c}
              </option>
            ))}
          </select>
          <select
            value={resSection}
            onChange={(e) => setResSection(e.target.value)}
            className="px-3 py-2 border rounded text-xs font-semibold"
          >
            {getSectionsForClass(resClass).map((s) => (
              <option key={s} value={s}>
                Sec {s}
              </option>
            ))}
          </select>
          <input
            type="number"
            required
            value={resRoll}
            onChange={(e) => setResRoll(e.target.value)}
            placeholder="Roll No"
            className="px-3 py-2 border rounded text-xs font-bold"
          />
          <input
            type="date"
            required
            value={resDob}
            onChange={(e) => setResDob(e.target.value)}
            className="px-3 py-2 border rounded text-xs font-bold"
          />
          <button
            type="submit"
            className="py-2 bg-emerald-600 text-white font-bold rounded text-xs"
          >
            Verify &amp; Download
          </button>
        </form>
        {searched && !matchedSheet && (
          <p className="text-xs text-amber-800 text-center font-semibold">
            তথ্য মেলেনি। সঠিক Roll No এবং জন্মতারিখ (DOB) দিন।
          </p>
        )}
        {matchedSheet && (
          <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 flex justify-between items-center">
            <div>
              <div className="font-black text-sm">
                {matchedSheet.studentName}
              </div>
              <div className="text-xs">
                Class {matchedSheet.studentClass}-{matchedSheet.section} • Roll{' '}
                {matchedSheet.rollNo}
              </div>
            </div>
            <a
              href={matchedSheet.fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              download={matchedSheet.fileName}
              className="px-4 py-2 bg-indigo-600 text-white font-bold rounded-xl text-xs flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" /> Download PDF
            </a>
          </div>
        )}
      </div>
    </section>
  );
}

// ============================================================================
// 8. SMART AUTO CLASS ROUTINE MODULE
// ============================================================================
export function SmartRoutineModule({
  db,
  appId,
  teachersList,
  subjectsList,
  routineData,
  schoolInfo,
  showToast,
}) {
  const [selectedClass, setSelectedClass] = useState('V');
  const [classTeachers, setClassTeachers] = useState(
    routineData?.classTeachers || {}
  );
  const [allocations, setAllocations] = useState(
    routineData?.allocations || {}
  );
  const [timetable, setTimetable] = useState(routineData?.timetable || {});

  const [allocTeacherId, setAllocTeacherId] = useState('');
  const [allocSubject, setAllocSubject] = useState('');
  const [allocPeriods, setAllocPeriods] = useState(5);
  const [allocPriority, setAllocPriority] = useState('high');
  const [viewMode, setViewMode] = useState('class');
  const [selectedTeacherFilter, setSelectedTeacherFilter] = useState('');

  useEffect(() => {
    if (routineData) {
      setClassTeachers(routineData.classTeachers || {});
      setAllocations(routineData.allocations || {});
      setTimetable(routineData.timetable || {});
    }
  }, [routineData]);

  const classAllocs = allocations[selectedClass] || [];

  const handleAddAllocation = (e) => {
    e.preventDefault();
    const teacher = teachersList.find((t) => t.id === allocTeacherId);
    if (!teacher || !allocSubject.trim()) {
      return showToast('শিক্ষক এবং বিষয় নির্বাচন করুন', 'error');
    }
    const newItem = {
      id: `alloc_${Date.now()}`,
      teacherId: teacher.id,
      teacherName: teacher.name,
      subject: allocSubject.trim(),
      periodsPerWeek: Number(allocPeriods) || 1,
      priority: allocPriority,
    };
    setAllocations((prev) => ({
      ...prev,
      [selectedClass]: [...(prev[selectedClass] || []), newItem],
    }));
    setAllocSubject('');
    showToast(`${selectedClass} ক্লাসে ${newItem.subject} যুক্ত হয়েছে!`);
  };

  const handleRemoveAllocation = (id) => {
    setAllocations((prev) => ({
      ...prev,
      [selectedClass]: (prev[selectedClass] || []).filter((a) => a.id !== id),
    }));
  };

  const generateSmartRoutine = () => {
    const newGrid = {};
    CLASSES.forEach((cls) => {
      newGrid[cls] = {};
      ROUTINE_DAYS.forEach((day) => {
        newGrid[cls][day] = {};
        ROUTINE_PERIODS.forEach((p) => {
          newGrid[cls][day][p] = null;
        });
      });
    });

    const teacherBusy = {};
    ROUTINE_DAYS.forEach((d) => {
      teacherBusy[d] = {};
      ROUTINE_PERIODS.forEach((p) => {
        teacherBusy[d][p] = {};
      });
    });

    const validTeacherIds = new Set(teachersList.map((t) => t.id));
    const priorityRank = { high: 1, medium: 2, low: 3 };

    CLASSES.forEach((cls) => {
      const list = [...(allocations[cls] || [])]
        .filter((a) => validTeacherIds.has(a.teacherId))
        .map((a) => ({ ...a, _assigned: 0 }))
        .sort(
          (a, b) =>
            (priorityRank[a.priority] || 2) - (priorityRank[b.priority] || 2)
        );

      const ctId = classTeachers[cls];
      if (ctId) {
        const ctAlloc = list.find((a) => a.teacherId === ctId);
        if (ctAlloc && ctAlloc.periodsPerWeek > 0) {
          newGrid[cls]['Monday'][1] = {
            teacherId: ctAlloc.teacherId,
            teacherName: ctAlloc.teacherName,
            subject: ctAlloc.subject,
            priority: ctAlloc.priority,
          };
          teacherBusy['Monday'][1][ctAlloc.teacherId] = cls;
          ctAlloc._assigned = 1;
        }
      }

      list.forEach((item) => {
        let remaining = item.periodsPerWeek - (item._assigned || 0);
        let preferredPeriods = [1, 2, 3, 4, 5, 6, 7, 8];
        if (item.priority === 'high') {
          preferredPeriods = [1, 2, 3, 4, 5, 6, 7, 8];
        } else if (item.priority === 'medium') {
          preferredPeriods = [3, 4, 5, 6, 2, 1, 7, 8];
        } else {
          preferredPeriods = [7, 8, 6, 5, 4, 3, 2, 1];
        }

        for (let pass = 0; pass < 3 && remaining > 0; pass++) {
          for (const day of ROUTINE_DAYS) {
            if (remaining <= 0) break;
            const alreadyToday = ROUTINE_PERIODS.some(
              (p) =>
                newGrid[cls][day][p]?.subject === item.subject &&
                newGrid[cls][day][p]?.teacherId === item.teacherId
            );
            if (pass === 0 && alreadyToday) continue;

            for (const p of preferredPeriods) {
              if (newGrid[cls][day][p] !== null) continue;
              if (teacherBusy[day][p][item.teacherId]) continue;

              const prevSameTeacher =
                p > 1 && newGrid[cls][day][p - 1]?.teacherId === item.teacherId;
              const nextSameTeacher =
                p < 8 && newGrid[cls][day][p + 1]?.teacherId === item.teacherId;
              if (pass < 2 && (prevSameTeacher || nextSameTeacher)) continue;

              newGrid[cls][day][p] = {
                teacherId: item.teacherId,
                teacherName: item.teacherName,
                subject: item.subject,
                priority: item.priority,
              };
              teacherBusy[day][p][item.teacherId] = cls;
              remaining--;
              break;
            }
          }
        }
      });
    });

    setTimetable(newGrid);
    showToast('Smart Routine Auto-Generated (Priority & Zero-Clash Verified)!');
  };

  const handleManualCellChange = (day, period, teacherId) => {
    const teacher = teachersList.find((t) => t.id === teacherId);
    setTimetable((prev) => {
      const copy = { ...prev };
      if (!copy[selectedClass]) copy[selectedClass] = {};
      if (!copy[selectedClass][day]) copy[selectedClass][day] = {};
      if (!teacher) {
        copy[selectedClass][day][period] = null;
      } else {
        const clashClass = CLASSES.find(
          (c) =>
            c !== selectedClass &&
            copy[c]?.[day]?.[period]?.teacherId === teacher.id
        );
        if (clashClass) {
          showToast(
            `সতর্কতা: ${teacher.name} ওই সময়ে Class ${clashClass}-এ আছেন!`,
            'error'
          );
        }
        const matchedAlloc = (allocations[selectedClass] || []).find(
          (a) => a.teacherId === teacher.id
        );
        copy[selectedClass][day][period] = {
          teacherId: teacher.id,
          teacherName: teacher.name,
          subject:
            matchedAlloc?.subject ||
            (teacher.subject ? teacher.subject.split(',')[0].trim() : 'Class'),
          priority: matchedAlloc?.priority || 'medium',
        };
      }
      return copy;
    });
  };

  const saveRoutineToCloud = async () => {
    await setDoc(
      doc(db, 'artifacts', appId, 'public', 'data', 'settings', 'classRoutine'),
      {
        classTeachers,
        allocations,
        timetable,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    showToast(
      'Smart Class Routine Cloud-এ সেভ এবং পাবলিক পোর্টালে লাইভ হয়েছে!'
    );
  };

  const activeGrid = timetable[selectedClass] || {};

  return (
    <div className="space-y-6">
      <div className="no-print bg-white p-5 rounded-2xl border flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-extrabold text-base flex items-center gap-2 text-indigo-950">
            <Sparkles className="w-5 h-5 text-amber-500" /> Smart Auto Class
            Routine Engine (Class V – XII)
          </h3>
          <p className="text-xs text-slate-500">
            গুরুত্বের স্তর (High: ১–৪, Medium: ৬-এর মধ্যে, Low: ৭–৮) ও
            জিরো-ক্ল্যাশ লজিক অনুযায়ী অটো-রুটিন
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={generateSmartRoutine}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-indigo-950 font-extrabold rounded-xl text-xs flex items-center gap-1.5 shadow-xs"
          >
            <RefreshCw className="w-4 h-4" /> Auto-Generate All Classes
          </button>
          <button
            type="button"
            onClick={saveRoutineToCloud}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-xs"
          >
            <CheckCircle2 className="w-4 h-4" /> Save &amp; Publish Routine
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" /> Print Routine
          </button>
        </div>
      </div>

      <div className="no-print bg-white p-5 rounded-2xl border space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold">Select Class:</span>
            <div className="flex flex-wrap gap-1">
              {CLASSES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setSelectedClass(c)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
                    selectedClass === c
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Class {c}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-indigo-950">
              Class Teacher (Class {selectedClass}):
            </span>
            <select
              value={classTeachers[selectedClass] || ''}
              onChange={(e) =>
                setClassTeachers((prev) => ({
                  ...prev,
                  [selectedClass]: e.target.value,
                }))
              }
              className="px-3 py-1.5 border rounded-lg text-xs font-bold bg-amber-50 border-amber-300"
            >
              <option value="">-- Select Class Teacher --</option>
              {teachersList.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <form
          onSubmit={handleAddAllocation}
          className="grid grid-cols-1 sm:grid-cols-5 gap-3 bg-slate-50 p-3.5 rounded-xl border items-end"
        >
          <div>
            <label className="block text-[11px] font-bold mb-1">
              Teacher (From Website List)
            </label>
            <select
              required
              value={allocTeacherId}
              onChange={(e) => {
                setAllocTeacherId(e.target.value);
                const t = teachersList.find((x) => x.id === e.target.value);
                if (t?.subject && !allocSubject) {
                  setAllocSubject(t.subject.split(',')[0].trim());
                }
              }}
              className="w-full px-2.5 py-2 border rounded-lg text-xs bg-white font-semibold"
            >
              <option value="">-- Select Teacher --</option>
              {teachersList.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.subject || 'Teacher'})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">
              Subject for Class {selectedClass}
            </label>
            <input
              type="text"
              required
              list="class-subjects-datalist"
              value={allocSubject}
              onChange={(e) => setAllocSubject(e.target.value)}
              placeholder="e.g. Bengali / Math"
              className="w-full px-2.5 py-2 border rounded-lg text-xs bg-white"
            />
            <datalist id="class-subjects-datalist">
              {subjectsList
                .filter((s) => s.targetClass === selectedClass)
                .map((s) => (
                  <option key={s.id} value={s.name} />
                ))}
            </datalist>
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">
              Weekly Periods (সপ্তাহে কয়টি)
            </label>
            <input
              type="number"
              min="1"
              max="18"
              required
              value={allocPeriods}
              onChange={(e) => setAllocPeriods(e.target.value)}
              className="w-full px-2.5 py-2 border rounded-lg text-xs bg-white font-bold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1">
              Importance / Priority
            </label>
            <select
              value={allocPriority}
              onChange={(e) => setAllocPriority(e.target.value)}
              className="w-full px-2.5 py-2 border rounded-lg text-xs bg-white font-bold"
            >
              <option value="high">অধিক গুরুত্ব (1st–4th Period)</option>
              <option value="medium">মোটামুটি গুরুত্ব (Within 6th)</option>
              <option value="low">কম গুরুত্ব (After 6th Period)</option>
            </select>
          </div>
          <button
            type="submit"
            className="py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs"
          >
            + Assign Subject
          </button>
        </form>

        {classAllocs.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {classAllocs.map((a) => (
              <span
                key={a.id}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-2 ${
                  a.priority === 'high'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    : a.priority === 'medium'
                    ? 'bg-amber-50 border-amber-300 text-amber-950'
                    : 'bg-slate-100 border-slate-300 text-slate-800'
                }`}
              >
                <span>
                  {a.subject} — <strong>{a.teacherName}</strong> (
                  {a.periodsPerWeek}p • {a.priority.toUpperCase()})
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveAllocation(a.id)}
                  className="text-red-600 hover:text-red-800"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="no-print flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-2xl border">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setViewMode('class')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold ${
              viewMode === 'class'
                ? 'bg-indigo-950 text-amber-300'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            Class {selectedClass} Routine (Editable)
          </button>
          <button
            type="button"
            onClick={() => setViewMode('teacher')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold ${
              viewMode === 'teacher'
                ? 'bg-indigo-950 text-amber-300'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            Teacher-wise Schedule &amp; Load
          </button>
        </div>
        {viewMode === 'teacher' && (
          <select
            value={selectedTeacherFilter}
            onChange={(e) => setSelectedTeacherFilter(e.target.value)}
            className="px-3 py-1.5 border rounded-lg text-xs font-bold"
          >
            <option value="">-- Select Teacher --</option>
            {teachersList.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {viewMode === 'class' ? (
        <div className="bg-white p-5 rounded-2xl border overflow-x-auto space-y-3">
          <div className="flex justify-between items-center border-b pb-2">
            <div>
              <h4 className="font-black text-base text-indigo-950">
                {schoolInfo.name} — Class {selectedClass} Routine
              </h4>
              <p className="text-xs font-bold text-emerald-700">
                Class Teacher:{' '}
                {teachersList.find((t) => t.id === classTeachers[selectedClass])
                  ?.name || 'Not Assigned'}
              </p>
            </div>
            <span className="no-print text-[11px] text-slate-500">
              * যেকোনো ঘরে ড্রপডাউন থেকে শিক্ষক/বিষয় বদলাতে পারবেন
            </span>
          </div>
          <table className="w-full text-xs border-collapse border border-slate-400">
            <thead>
              <tr className="bg-indigo-950 text-white">
                <th className="p-2.5 border border-slate-400 w-28">Day</th>
                {ROUTINE_PERIODS.map((p) => (
                  <th
                    key={p}
                    className="p-2 border border-slate-400 text-center"
                  >
                    Period {p}
                    <div className="text-[9px] font-normal text-amber-300">
                      {p <= 4 ? 'High Zone' : p <= 6 ? 'Mid Zone' : 'Late Zone'}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROUTINE_DAYS.map((day) => (
                <tr key={day}>
                  <td className="p-2.5 border border-slate-400 font-extrabold bg-slate-100">
                    {day}
                  </td>
                  {ROUTINE_PERIODS.map((p) => {
                    const cell = activeGrid[day]?.[p] || null;
                    return (
                      <td
                        key={p}
                        className="p-1.5 border border-slate-400 align-top min-w-[115px]"
                      >
                        {cell && (
                          <div className="mb-1">
                            <div className="font-extrabold text-indigo-950 leading-tight">
                              {cell.subject}
                            </div>
                            <div className="text-[11px] font-semibold text-slate-700">
                              {cell.teacherName}
                            </div>
                          </div>
                        )}
                        <select
                          value={cell?.teacherId || ''}
                          onChange={(e) =>
                            handleManualCellChange(day, p, e.target.value)
                          }
                          className="no-print w-full text-[10px] border rounded px-1 py-0.5 bg-slate-50 text-slate-600"
                        >
                          <option value="">-- Free / Change --</option>
                          {teachersList.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name}
                            </option>
                          ))}
                        </select>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white p-5 rounded-2xl border overflow-x-auto space-y-3">
          {(() => {
            const teacherObj = teachersList.find(
              (t) => t.id === selectedTeacherFilter
            );
            let totalPeriods = 0;
            ROUTINE_DAYS.forEach((d) =>
              ROUTINE_PERIODS.forEach((p) =>
                CLASSES.forEach((c) => {
                  if (
                    timetable[c]?.[d]?.[p]?.teacherId === selectedTeacherFilter
                  )
                    totalPeriods++;
                })
              )
            );
            return (
              <>
                <div className="flex justify-between items-center border-b pb-2">
                  <h4 className="font-black text-base text-indigo-950">
                    Teacher Routine:{' '}
                    {teacherObj ? teacherObj.name : 'Select a Teacher Above'}
                  </h4>
                  {teacherObj && (
                    <span className="px-3 py-1 rounded-full bg-indigo-100 text-indigo-900 text-xs font-extrabold">
                      Total Weekly Periods: {totalPeriods}
                    </span>
                  )}
                </div>
                <table className="w-full text-xs border-collapse border border-slate-400">
                  <thead>
                    <tr className="bg-slate-900 text-white">
                      <th className="p-2.5 border border-slate-400 w-28">
                        Day
                      </th>
                      {ROUTINE_PERIODS.map((p) => (
                        <th
                          key={p}
                          className="p-2 border border-slate-400 text-center"
                        >
                          Period {p}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {ROUTINE_DAYS.map((day) => (
                      <tr key={day}>
                        <td className="p-2.5 border border-slate-400 font-extrabold bg-slate-100">
                          {day}
                        </td>
                        {ROUTINE_PERIODS.map((p) => {
                          let foundClass = null;
                          let foundSub = null;
                          CLASSES.forEach((c) => {
                            const slot = timetable[c]?.[day]?.[p];
                            if (
                              slot &&
                              slot.teacherId === selectedTeacherFilter
                            ) {
                              foundClass = c;
                              foundSub = slot.subject;
                            }
                          });
                          return (
                            <td
                              key={p}
                              className={`p-2 border border-slate-400 text-center ${
                                foundClass
                                  ? 'bg-emerald-50 font-bold'
                                  : 'text-slate-400'
                              }`}
                            >
                              {foundClass ? (
                                <>
                                  <div className="text-indigo-950 font-black">
                                    Class {foundClass}
                                  </div>
                                  <div className="text-[11px] text-emerald-800">
                                    {foundSub}
                                  </div>
                                </>
                              ) : (
                                'Free'
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 9. PUBLIC CLASS ROUTINE VIEWER
// ============================================================================
export function PublicRoutineViewer({ routineData, teachersList, schoolInfo }) {
  const [mode, setMode] = useState('class');
  const [selectedClass, setSelectedClass] = useState('V');
  const [selectedTeacherId, setSelectedTeacherId] = useState('');

  const timetable = routineData?.timetable || {};
  const classTeachers = routineData?.classTeachers || {};
  const activeGrid = timetable[selectedClass] || {};
  const ctName =
    teachersList.find((t) => t.id === classTeachers[selectedClass])?.name ||
    'Not Assigned';

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b pb-3">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-indigo-600" />
          <h3 className="font-extrabold text-lg text-slate-900">
            School Class Routine ({schoolInfo.session})
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setMode('class')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
              mode === 'class'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            Class-wise Routine
          </button>
          <button
            onClick={() => setMode('teacher')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
              mode === 'teacher'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            Teacher-wise Routine
          </button>
          <button
            onClick={() => window.print()}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold flex items-center gap-1"
          >
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
        </div>
      </div>

      {mode === 'class' ? (
        <div className="space-y-3">
          <div className="no-print flex flex-wrap items-center gap-1.5">
            {CLASSES.map((c) => (
              <button
                key={c}
                onClick={() => setSelectedClass(c)}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold ${
                  selectedClass === c
                    ? 'bg-amber-400 text-indigo-950 shadow-xs'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                Class {c}
              </button>
            ))}
          </div>
          <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 flex flex-wrap justify-between text-xs font-bold text-indigo-950">
            <span>Class {selectedClass} Weekly Routine</span>
            <span>Class Teacher: {ctName}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse border border-slate-300">
              <thead>
                <tr className="bg-indigo-950 text-white">
                  <th className="p-2.5 border border-slate-300 w-24">Day</th>
                  {ROUTINE_PERIODS.map((p) => (
                    <th
                      key={p}
                      className="p-2 border border-slate-300 text-center"
                    >
                      Period {p}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ROUTINE_DAYS.map((day) => (
                  <tr key={day}>
                    <td className="p-2.5 border border-slate-300 font-extrabold bg-slate-100">
                      {day}
                    </td>
                    {ROUTINE_PERIODS.map((p) => {
                      const slot = activeGrid[day]?.[p];
                      return (
                        <td
                          key={p}
                          className="p-2 border border-slate-300 text-center"
                        >
                          {slot ? (
                            <>
                              <div className="font-extrabold text-indigo-950">
                                {slot.subject}
                              </div>
                              <div className="text-[11px] text-slate-600">
                                {slot.teacherName}
                              </div>
                            </>
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="no-print">
            <select
              value={selectedTeacherId}
              onChange={(e) => setSelectedTeacherId(e.target.value)}
              className="px-3 py-2 border rounded-xl text-xs font-bold w-full sm:w-72"
            >
              <option value="">-- Select Teacher Name --</option>
              {teachersList.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.designation})
                </option>
              ))}
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse border border-slate-300">
              <thead>
                <tr className="bg-slate-900 text-white">
                  <th className="p-2.5 border border-slate-300 w-24">Day</th>
                  {ROUTINE_PERIODS.map((p) => (
                    <th
                      key={p}
                      className="p-2 border border-slate-300 text-center"
                    >
                      Period {p}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ROUTINE_DAYS.map((day) => (
                  <tr key={day}>
                    <td className="p-2.5 border border-slate-300 font-extrabold bg-slate-100">
                      {day}
                    </td>
                    {ROUTINE_PERIODS.map((p) => {
                      let found = null;
                      CLASSES.forEach((c) => {
                        const s = timetable[c]?.[day]?.[p];
                        if (s && s.teacherId === selectedTeacherId) {
                          found = { cls: c, sub: s.subject };
                        }
                      });
                      return (
                        <td
                          key={p}
                          className={`p-2 border border-slate-300 text-center ${
                            found ? 'bg-emerald-50 font-bold' : 'text-slate-400'
                          }`}
                        >
                          {found ? `Class ${found.cls} (${found.sub})` : 'Free'}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 10. ATTENDANCE, EDITABLE FEES, EXPORT/BACKUP HUB & FULL EDITABLE SETTINGS
// ============================================================================
export function AttendanceModule({
  db,
  appId,
  students,
  staffSession,
  showToast,
}) {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedClass, setSelectedClass] = useState('V');
  const [selectedSection, setSelectedSection] = useState('A');
  const [presentIds, setPresentIds] = useState({});
  const classStudents = students.filter(
    (s) =>
      s.studentClass === selectedClass && (s.section || 'A') === selectedSection
  );
  const totalCount = classStudents.length;
  const presentCount = classStudents.filter(
    (s) => presentIds[s.id] !== false
  ).length;
  const absentCount = totalCount - presentCount;
  // মাসিক রিপোর্টের জন্য স্টেট
  const [showMonthlyReport, setShowMonthlyReport] = useState(false);
  const [reportMonth, setReportMonth] = useState(date.slice(0, 7)); // যেমন: '2026-12'
  const [monthlyReportData, setMonthlyReportData] = useState({});
  const [loadingReport, setLoadingReport] = useState(false);

  // Firebase থেকে পুরো মাসের হাজিরা লোড করা
  const handleLoadMonthlyReport = async () => {
    if (!db || !appId || !reportMonth) return;
    setLoadingReport(true);
    try {
      const attCol = collection(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        'attendance'
      );
      const snap = await getDocs(attCol);

      // প্রতিটি ছাত্রের উপস্থিত দিন গোনা
      const counts = {}; // { studentId: presentDays }
      let totalDaysCount = 0;

      snap.forEach((docSnap) => {
        const d = docSnap.data();
        if (
          d.date &&
          d.date.startsWith(reportMonth) &&
          d.studentClass === selectedClass &&
          (d.section || 'A') === selectedSection
        ) {
          totalDaysCount += 1;
          if (d.presentIds) {
            classStudents.forEach((s) => {
              // আপনার সিস্টেম অনুযায়ী !== false মানে Present
              if (d.presentIds[s.id] !== false) {
                counts[s.id] = (counts[s.id] || 0) + 1;
              }
            });
          }
        }
      });

      setMonthlyReportData({ counts, totalDays: totalDaysCount });
      setShowMonthlyReport(true);
    } catch (err) {
      console.error(err);
      alert('মাসিক রিপোর্ট লোড করতে সমস্যা হয়েছে।');
    } finally {
      setLoadingReport(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-2xl border space-y-4 print:border-none print:0">
      <div className="flex justify-between items-center print:hidden">
        <div className="flex gap-2">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="px-3 py-1.5 border rounded text-xs"
          />
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="px-3 py-1.5 border rounded text-xs font-bold"
          >
            {CLASSES.map((c) => (
              <option key={c} value={c}>
                Class {c}
              </option>
            ))}
          </select>
          <select
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value)}
            className="px-3 py-1.5 border rounded text-xs font-bold"
          >
            {getSectionsForClass(selectedClass).map((s) => (
              <option key={s} value={s}>
                Sec {s}
              </option>
            ))}
          </select>
        </div>
        <button
          onClick={async () => {
            await setDoc(
              doc(
                db,
                'artifacts',
                appId,
                'public',
                'data',
                'attendance',
                `${date}_${selectedClass}_${selectedSection}`
              ),
              {
                date,
                studentClass: selectedClass,
                section: selectedSection,
                presentIds,
                markedBy: staffSession.name,
                updatedAt: serverTimestamp(),
              }
            );
            showToast('Attendance saved!');
          }}
          className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl"
        >
          Save Attendance
        </button>
        <button
          type="button"
          onClick={handleLoadMonthlyReport}
          disabled={loadingReport}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl"
        >
          {loadingReport ? 'লোড হচ্ছে...' : 'মাসিক রিপোর্ট'}
        </button>
      </div>
      {/* লাইভ উপস্থিতি সামারি */}
      <div className="grid grid-cols-3 gap-2 text-center text-xs font-bold print:hidden">
        <div className="bg-slate-50 border border-slate-200 rounded-lg py-2 text-slate-700">
          মোট ছাত্র: {totalCount}
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg py-2 text-emerald-700">
          উপস্থিত: {presentCount}
        </div>
        <div className="bg-red-50 border border-red-200 rounded-lg py-2 text-red-600">
          অনুপস্থিত: {absentCount}
        </div>
      </div>

      <div className="divide-y border rounded-xl print:hidden">
        {classStudents.map((s) => (
          <label key={s.id} className="p-3 flex justify-between text-xs">
            <span>
              <strong>Roll {s.rollNo}:</strong> {s.name}
            </span>
            <input
              type="checkbox"
              checked={presentIds[s.id] !== false}
              onChange={(e) =>
                setPresentIds((p) => ({ ...p, [s.id]: e.target.checked }))
              }
            />
          </label>
        ))}
      </div>
      {/* মাসিক হাজিরা রিপোর্ট (Show হলে দেখাবে) */}
      {showMonthlyReport && (
        <div className="mt-6 bg-white border border-slate-300 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                মাসিক হাজিরা রিপোর্ট — Class {selectedClass} (Sec{' '}
                {selectedSection})
              </h3>
              <p className="text-xs text-slate-500">
                মাস: {reportMonth} | মোট ক্লাস হয়েছে:{' '}
                <b>{monthlyReportData.totalDays || 0} দিন</b>
              </p>
            </div>
            <div className="flex items-center gap-2 print:hidden">
              <input
                type="month"
                value={reportMonth}
                onChange={(e) => setReportMonth(e.target.value)}
                className="border rounded px-2 py-1 text-xs"
              />
              <button
                type="button"
                onClick={handleLoadMonthlyReport}
                className="bg-blue-600 text-white px-3 py-1 rounded text-xs font-semibold"
              >
                দেখুন
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="bg-slate-800 text-white px-3 py-1 rounded text-xs font-semibold"
              >
                প্রিন্ট করুন
              </button>
              <button
                type="button"
                onClick={() => setShowMonthlyReport(false)}
                className="text-red-600 text-xs font-semibold px-2"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-100 text-slate-700 border-b">
                <tr>
                  <th className="p-2 border">রোল</th>
                  <th className="p-2 border">ছাত্র/ছাত্রীর নাম</th>
                  <th className="p-2 border text-center">মোট দিন</th>
                  <th className="p-2 border text-center">উপস্থিত</th>
                  <th className="p-2 border text-center">অনুপস্থিত</th>
                  <th className="p-2 border text-center">শতকরা (%)</th>
                </tr>
              </thead>
              <tbody>
                {classStudents.map((s) => {
                  const totalDays = monthlyReportData.totalDays || 0;
                  const present =
                    (monthlyReportData.counts &&
                      monthlyReportData.counts[s.id]) ||
                    0;
                  const absent = Math.max(0, totalDays - present);
                  const pct =
                    totalDays > 0
                      ? ((present / totalDays) * 100).toFixed(1)
                      : '0.0';
                  return (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="p-2 border font-semibold">
                        {s.rollNo || s.roll || s.roll_no || '-'}
                      </td>

                      <td className="p-2 border">{s.name}</td>
                      <td className="p-2 border text-center">{totalDays}</td>
                      <td className="p-2 border text-center font-bold text-emerald-700">
                        {present}
                      </td>
                      <td className="p-2 border text-center text-red-600">
                        {absent}
                      </td>
                      <td className="p-2 border text-center font-semibold">
                        {pct}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function FeesModule({
  db,
  appId,
  students,
  feeRecords,
  feeHeads,
  schoolInfo,
  showToast,
  setConfirmModal,
}) {
  const [studentId, setStudentId] = useState('');
  const [editableHeads, setEditableHeads] = useState(feeHeads);
  const [newHeadName, setNewHeadName] = useState('');
  const [newHeadAmount, setNewHeadAmount] = useState('');
  const [activeReceipt, setActiveReceipt] = useState(null);

  useEffect(() => {
    setEditableHeads(feeHeads);
  }, [feeHeads]);
  const totalAmount = editableHeads.reduce(
    (sum, item) => sum + (Number(item.amount) || 0),
    0
  );

  const collectFee = async (e) => {
    e.preventDefault();
    const st = students.find((s) => s.id === studentId);
    if (!st) return showToast('Select student', 'error');
    const receiptNo =
      feeRecords.reduce(
        (max, r) => Math.max(max, Number(r.receiptNo) || 1000),
        1000
      ) + 1;
    const receiptObj = {
      receiptNo,
      studentId: st.id,
      studentName: st.name,
      studentClass: st.studentClass,
      section: st.section || 'A',
      rollNo: st.rollNo,
      breakdown: editableHeads,
      totalAmount,
      date: new Date().toLocaleDateString('en-IN'),
    };
    const docRef = await addDoc(
      collection(db, 'artifacts', appId, 'public', 'data', 'fees'),
      { ...receiptObj, createdAt: serverTimestamp() }
    );
    setActiveReceipt({ id: docRef.id, ...receiptObj });
    showToast(`Receipt #${receiptNo} generated!`);
  };

  return (
    <div className="space-y-6">
      <div className="no-print bg-white p-6 rounded-2xl border space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="font-bold text-base">
            Editable Fee Receipt Generator
          </h3>
          <button
            type="button"
            onClick={async () => {
              await setDoc(
                doc(
                  db,
                  'artifacts',
                  appId,
                  'public',
                  'data',
                  'settings',
                  'schoolProfile'
                ),
                { feeHeads: editableHeads },
                { merge: true }
              );
              showToast('Default rates saved!');
            }}
            className="px-3 py-1.5 bg-indigo-50 text-indigo-800 font-bold rounded-lg text-xs border"
          >
            Save Default Rates
          </button>
        </div>
        <div className="space-y-2 border rounded-xl p-3 bg-slate-50">
          {editableHeads.map((h, idx) => (
            <div key={h.id || idx} className="flex gap-2">
              <input
                type="text"
                value={h.label}
                onChange={(e) => {
                  const u = [...editableHeads];
                  u[idx] = { ...u[idx], label: e.target.value };
                  setEditableHeads(u);
                }}
                className="flex-1 px-2 py-1 border rounded text-xs bg-white"
              />
              <input
                type="number"
                value={h.amount}
                onChange={(e) => {
                  const u = [...editableHeads];
                  u[idx] = { ...u[idx], amount: Number(e.target.value) || 0 };
                  setEditableHeads(u);
                }}
                className="w-24 px-2 py-1 border rounded text-xs bg-white text-right font-bold"
              />
              <button
                type="button"
                onClick={() =>
                  setEditableHeads(editableHeads.filter((_, i) => i !== idx))
                }
                className="text-red-600"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          <div className="flex gap-2 pt-2 border-t">
            <input
              type="text"
              value={newHeadName}
              onChange={(e) => setNewHeadName(e.target.value)}
              placeholder="New Fee Head"
              className="flex-1 px-2 py-1 border rounded text-xs bg-white"
            />
            <input
              type="number"
              value={newHeadAmount}
              onChange={(e) => setNewHeadAmount(e.target.value)}
              placeholder="₹"
              className="w-24 px-2 py-1 border rounded text-xs bg-white text-right"
            />
            <button
              type="button"
              onClick={() => {
                if (newHeadName.trim()) {
                  setEditableHeads([
                    ...editableHeads,
                    {
                      id: `fh_${Date.now()}`,
                      label: newHeadName.trim(),
                      amount: Number(newHeadAmount) || 0,
                    },
                  ]);
                  setNewHeadName('');
                  setNewHeadAmount('');
                }
              }}
              className="px-3 py-1 bg-slate-800 text-white rounded text-xs font-bold flex items-center gap-1"
            >
              <Plus className="w-3 h-3" /> Add
            </button>
          </div>
        </div>
        <form onSubmit={collectFee} className="flex gap-3">
          <select
            required
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            className="flex-1 px-3 py-2 border rounded-lg text-xs font-semibold"
          >
            <option value="">-- Choose Student --</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.studentClass}-{s.section || 'A'}, Roll {s.rollNo})
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="px-5 py-2 bg-emerald-600 text-white font-bold rounded-xl text-xs"
          >
            Generate Receipt (₹{totalAmount})
          </button>
        </form>
      </div>

      {activeReceipt && (
        <div className="bg-white p-6 rounded-2xl border-2 border-indigo-900 max-w-xl mx-auto space-y-4">
          <div className="flex justify-between items-center no-print border-b pb-2">
            <span className="text-xs font-bold">Receipt Preview</span>
            <div className="flex gap-2">
              <button
                onClick={() => window.print()}
                className="px-3 py-1 bg-indigo-600 text-white text-xs font-bold rounded flex items-center gap-1"
              >
                <Printer className="w-3.5 h-3.5" /> Print
              </button>
              <button
                onClick={() => setActiveReceipt(null)}
                className="px-3 py-1 bg-slate-200 text-xs font-bold rounded flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" /> Close
              </button>
            </div>
          </div>
          <div className="text-center border-b-2 border-indigo-900 pb-2">
            <div className="flex justify-center items-center gap-2">
              {schoolInfo.logoUrl && (
                <img
                  src={schoolInfo.logoUrl}
                  alt=""
                  className="w-8 h-8 object-contain"
                />
              )}
              <h4 className="font-black text-base text-indigo-950">
                {schoolInfo.name}
              </h4>
            </div>
            <p className="text-[11px]">{schoolInfo.address}</p>
            <span className="inline-block mt-1 px-3 py-0.5 bg-indigo-900 text-white text-[10px] font-bold rounded-full">
              FEE RECEIPT #{activeReceipt.receiptNo}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1 text-xs">
            <div>
              Student: <strong>{activeReceipt.studentName}</strong>
            </div>
            <div className="text-right">
              Date: <strong>{activeReceipt.date}</strong>
            </div>
            <div>
              Class:{' '}
              <strong>
                {activeReceipt.studentClass}-{activeReceipt.section}
              </strong>
            </div>
            <div className="text-right">
              Roll: <strong>{activeReceipt.rollNo}</strong>
            </div>
          </div>
          <table className="w-full text-xs border">
            <thead className="bg-slate-100">
              <tr>
                <th className="p-2 border text-left">Particulars</th>
                <th className="p-2 border text-right">Amount (₹)</th>
              </tr>
            </thead>
            <tbody>
              {(activeReceipt.breakdown || []).map((item, idx) => (
                <tr key={idx}>
                  <td className="p-2 border">{item.label}</td>
                  <td className="p-2 border text-right">₹{item.amount}</td>
                </tr>
              ))}
              <tr className="bg-indigo-50 font-black">
                <td className="p-2 border">Total Paid</td>
                <td className="p-2 border text-right">
                  ₹{activeReceipt.totalAmount}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      <div className="no-print bg-white rounded-2xl border divide-y">
        {feeRecords.map((f) => (
          <div
            key={f.id}
            className="p-3.5 flex justify-between items-center text-xs"
          >
            <span>
              <strong>#{f.receiptNo}</strong> • {f.studentName} (
              {f.studentClass}-{f.section || 'A'}) — ₹{f.totalAmount}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setActiveReceipt(f)}
                className="px-2.5 py-1 bg-indigo-50 text-indigo-700 font-bold rounded"
              >
                View / Print
              </button>
              <button
                onClick={() =>
                  setConfirmModal({
                    title: `Delete Receipt #${f.receiptNo}?`,
                    message: 'Confirm delete?',
                    onConfirm: async () => {
                      await deleteDoc(
                        doc(
                          db,
                          'artifacts',
                          appId,
                          'public',
                          'data',
                          'fees',
                          f.id
                        )
                      );
                      if (activeReceipt?.id === f.id) setActiveReceipt(null);
                      showToast('Receipt deleted!');
                    },
                  })
                }
                className="px-2.5 py-1 bg-red-50 text-red-600 font-bold rounded flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BackupHubModule({
  students = [],
  notices = [],
  feeRecords = [],
  showToast,
}) {
  const downloadJSON = () => {
    const data = {
      exportedAt: new Date().toISOString(),
      students,
      notices,
      feeRecords,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `school_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    if (showToast) showToast('Backup JSON downloaded!');
  };

  return (
    <div className="bg-white p-6 rounded-2xl border space-y-4">
      <h3 className="font-bold text-base flex items-center gap-2 text-indigo-950">
        <Database className="w-5 h-5 text-indigo-600" /> UDISE+ &amp; Backup Hub
      </h3>
      <p className="text-xs text-slate-600">
        Total Students: <strong>{students.length}</strong> • Notices:{' '}
        <strong>{notices.length}</strong> • Fee Receipts:{' '}
        <strong>{feeRecords.length}</strong>
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={downloadNewStudentTemplate}
          className="px-4 py-2 bg-sky-600 text-white font-bold rounded-xl text-xs flex items-center gap-1.5"
        >
          <FileDown className="w-4 h-4" /> New Student Model CSV
        </button>
        <button
          type="button"
          onClick={downloadJSON}
          className="px-4 py-2 bg-indigo-600 text-white font-bold rounded-xl text-xs flex items-center gap-1.5"
        >
          <Download className="w-4 h-4" /> Export Full Backup (JSON)
        </button>
      </div>
    </div>
  );
}

export function SchoolSettingsModule({
  db,
  appId,
  schoolInfo = {},
  showToast,
}) {
  const [schoolName, setSchoolName] = useState(schoolInfo.name || '');
  const [udise, setUdise] = useState(schoolInfo.udise || '');
  const [indexNo, setIndexNo] = useState(schoolInfo.indexNo || '');
  const [established, setEstablished] = useState(schoolInfo.established || '');
  const [principalTitle, setPrincipalTitle] = useState(
    schoolInfo.principalTitle || 'Headmaster'
  );
  const [principalName, setPrincipalName] = useState(
    schoolInfo.principalName || ''
  );
  const [logoUrl, setLogoUrl] = useState(schoolInfo.logoUrl || '');
  const [signatureUrl, setSignatureUrl] = useState(
    schoolInfo.signatureUrl || ''
  );
  const [address, setAddress] = useState(schoolInfo.address || '');
  const [phone, setPhone] = useState(schoolInfo.phone || '');
  const [email, setEmail] = useState(schoolInfo.email || '');

  useEffect(() => {
    setSchoolName(schoolInfo.name || '');
    setUdise(schoolInfo.udise || '');
    setIndexNo(schoolInfo.indexNo || '');
    setEstablished(schoolInfo.established || '');
    setPrincipalTitle(schoolInfo.principalTitle || 'Headmaster');
    setPrincipalName(schoolInfo.principalName || '');
    setLogoUrl(schoolInfo.logoUrl || '');
    setSignatureUrl(schoolInfo.signatureUrl || '');
    setAddress(schoolInfo.address || '');
    setPhone(schoolInfo.phone || '');
    setEmail(schoolInfo.email || '');
  }, [schoolInfo]);

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        await setDoc(
          doc(
            db,
            'artifacts',
            appId,
            'public',
            'data',
            'settings',
            'schoolProfile'
          ),
          {
            name: schoolName.trim(),
            udise: udise.trim(),
            indexNo: indexNo.trim(),
            established: established.trim(),
            principalTitle,
            principalName: principalName.trim(),
            logoUrl,
            signatureUrl,
            address: address.trim(),
            phone: phone.trim(),
            email: email.trim(),
          },
          { merge: true }
        );
        showToast('School Profile, UDISE Code, Logo & Signature saved!');
      }}
      className="bg-white p-6 rounded-2xl border space-y-4 max-w-2xl"
    >
      <h3 className="font-bold text-base text-indigo-950">
        School Profile &amp; Institution Settings (ম্যানুয়ালি এডিটযোগ্য)
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">
          <label className="block text-xs font-bold mb-1">
            School Name (বিদ্যালয়ের নাম) *
          </label>
          <input
            type="text"
            required
            value={schoolName}
            onChange={(e) => setSchoolName(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg text-sm font-bold"
          />
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">UDISE Code *</label>
          <input
            type="text"
            required
            value={udise}
            onChange={(e) => setUdise(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg text-sm font-bold"
          />
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">
            School Index No
          </label>
          <input
            type="text"
            value={indexNo}
            onChange={(e) => setIndexNo(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg text-sm font-bold"
          />
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">
            Established Year (স্থাপিত সাল)
          </label>
          <input
            type="text"
            value={established}
            onChange={(e) => setEstablished(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg text-sm font-semibold"
          />
        </div>
        <div>
          <label className="block text-xs font-bold mb-1">Office Phone</label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-bold mb-1">Official Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-bold mb-1">School Address</label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg text-sm"
          />
        </div>
      </div>

      <div className="p-3 rounded-xl bg-slate-50 border space-y-2">
        <label className="block text-xs font-bold">
          School Logo (হোমপেজ, রিসিট ও I-Card-এ দেখাবে)
        </label>
        <div className="flex items-center gap-3">
          {logoUrl && (
            <img
              src={logoUrl}
              alt=""
              className="w-14 h-14 object-contain bg-white border rounded p-1"
            />
          )}
          <input
            type="file"
            accept="image/*"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) setLogoUrl(await compressImageToBase64(f, 260, 260));
            }}
            className="text-xs"
          />
          {logoUrl && (
            <button
              type="button"
              onClick={() => setLogoUrl('')}
              className="text-xs text-red-600 font-bold"
            >
              Remove
            </button>
          )}
        </div>
      </div>

      <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2">
        <label className="block text-xs font-bold text-indigo-950">
          {principalTitle} Signature Upload (I-Card ও Certificate-এ দেখাবে)
        </label>
        <div className="flex items-center gap-3">
          {signatureUrl && (
            <img
              src={signatureUrl}
              alt="Sign"
              className="h-12 max-w-[140px] object-contain bg-white border rounded p-1"
            />
          )}
          <input
            type="file"
            accept="image/*"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) setSignatureUrl(await compressImageToBase64(f, 350, 140));
            }}
            className="text-xs"
          />
          {signatureUrl && (
            <button
              type="button"
              onClick={() => setSignatureUrl('')}
              className="text-xs text-red-600 font-bold"
            >
              Remove
            </button>
          )}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold mb-1">
          Designation (পদবি নির্বাচন করুন)
        </label>
        <select
          value={principalTitle}
          onChange={(e) => setPrincipalTitle(e.target.value)}
          className="w-full px-3 py-2 border rounded-lg text-sm font-bold"
        >
          <option value="Headmistress">Headmistress</option>
          <option value="Headmaster">Headmaster</option>
          <option value="Teacher-In-Charge">Teacher-In-Charge</option>
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold mb-1">
          {principalTitle} Name
        </label>
        <input
          type="text"
          value={principalName}
          onChange={(e) => setPrincipalName(e.target.value)}
          className="w-full px-3 py-2 border rounded-lg text-sm font-semibold"
        />
      </div>

      <button
        type="submit"
        className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs"
      >
        Save School Profile
      </button>
    </form>
  );
}
// ==========================================
// UDISE+ Export & Backup Hub Module
// ==========================================
export function ExportHubModule({
  studentsList = [],
  teachersList = [],
  showToast,
}) {
  const safeToast = (msg) => {
    if (typeof showToast === 'function') showToast(msg);
    else alert(msg);
  };

  const downloadStudentsCSV = () => {
    if (!studentsList.length) {
      safeToast('কোনো ছাত্রছাত্রীর ডেটা পাওয়া যায়নি!');
      return;
    }
    const headers = [
      'Student ID',
      'Name',
      'Class',
      'Section',
      'Roll',
      'DOB',
      'Gender',
      'Father Name',
      'Mother Name',
      'Phone',
      'Category',
    ];
    const rows = studentsList.map((s) =>
      [
        s.studentId || s.id || '',
        s.name || '',
        s.className || s.studentClass || '',
        s.section || '',
        s.roll || '',
        s.dob || '',
        s.gender || '',
        s.fatherName || '',
        s.motherName || '',
        s.phone || s.mobile || '',
        s.category || '',
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SRHS_Students_Backup_${
      new Date().toISOString().split('T')[0]
    }.csv`;
    a.click();
    URL.revokeObjectURL(url);
    safeToast('Students CSV ডাউনলোড হয়েছে!');
  };

  const downloadJSONBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      school: 'SENPARA RADHARANI HIGH SCHOOL (H.S.)',
      studentsCount: studentsList.length,
      teachersCount: teachersList.length,
      students: studentsList,
      teachers: teachersList,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SRHS_Full_Backup_${
      new Date().toISOString().split('T')[0]
    }.json`;
    a.click();
    URL.revokeObjectURL(url);
    safeToast('Full JSON Backup ডাউনলোড হয়েছে!');
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5 shadow-sm">
      <div className="border-b pb-3">
        <h2 className="text-lg font-bold text-slate-800">
          UDISE+ & Backup Hub
        </h2>
        <p className="text-xs text-slate-500">
          স্কুলের সমস্ত ছাত্রছাত্রী ও শিক্ষকের তথ্য এক ক্লিকে CSV (Excel) বা
          JSON ব্যাকআপ হিসেবে ডাউনলোড করুন।
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50 space-y-3">
          <h3 className="text-sm font-bold text-emerald-900">
            Students CSV Export (Excel)
          </h3>
          <p className="text-xs text-emerald-700">
            মোট ছাত্রছাত্রী: <strong>{studentsList.length}</strong> জন
          </p>
          <button
            type="button"
            onClick={downloadStudentsCSV}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg"
          >
            Download Students CSV
          </button>
        </div>

        <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50 space-y-3">
          <h3 className="text-sm font-bold text-indigo-900">
            Complete JSON Backup
          </h3>
          <p className="text-xs text-indigo-700">
            মোট শিক্ষক/স্টাফ: <strong>{teachersList.length}</strong> জন
          </p>
          <button
            type="button"
            onClick={downloadJSONBackup}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg"
          >
            Download Full JSON Backup
          </button>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// School & Staff Settings Module
// ==========================================
export function StaffSettingsModule({ db, appId, settings = {}, showToast }) {
  const [schoolName, setSchoolName] = useState(
    settings.schoolName || 'SENPARA RADHARANI HIGH SCHOOL (H.S.)'
  );
  const [udiseCode, setUdiseCode] = useState(
    settings.udiseCode || '19101000605'
  );
  const [address, setAddress] = useState(
    settings.address || 'Senpara, Karimpur, Nadia, West Bengal'
  );
  const [principalTitle, setPrincipalTitle] = useState(
    settings.principalTitle || 'Teacher-In-Charge'
  );
  const [principalName, setPrincipalName] = useState(
    settings.principalName || ''
  );
  const [phone, setPhone] = useState(settings.phone || '');
  const [email, setEmail] = useState(settings.email || '');
  const [signatureUrl, setSignatureUrl] = useState(settings.signatureUrl || '');
  const [logoUrl, setLogoUrl] = useState(settings.logoUrl || '');

  const [saving, setSaving] = useState(false);

  const safeToast = (msg) => {
    if (typeof showToast === 'function') showToast(msg);
    else alert(msg);
  };

  useEffect(() => {
    if (!db || !appId) return;
    const ref = doc(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'settings',
      'schoolProfile'
    );
    const unsub = onSnapshot(ref, (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        if (d.schoolName) setSchoolName(d.schoolName);
        if (d.udiseCode) setUdiseCode(d.udiseCode);
        if (d.address) setAddress(d.address);
        if (d.principalTitle) setPrincipalTitle(d.principalTitle);
        if (d.principalName !== undefined) setPrincipalName(d.principalName);
        if (d.phone !== undefined) setPhone(d.phone);
        if (d.email !== undefined) setEmail(d.email);
        if (d.signatureUrl !== undefined) setSignatureUrl(d.signatureUrl);
        if (d.logoUrl !== undefined) setLogoUrl(d.logoUrl);
      }
    });
    return () => unsub();
  }, [db, appId]);

  const handleSignatureUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 500 * 1024) {
      safeToast('ছবির সাইজ 500KB-এর কম হতে হবে!');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setSignatureUrl(reader.result);
      safeToast('Signature লোড হয়েছে — এখন Save Settings ক্লিক করুন।');
    };
    reader.readAsDataURL(file);
  };
  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 500 * 1024) {
      safeToast('লোগোর সাইজ 500KB-এর কম হতে হবে!');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setLogoUrl(reader.result);
      safeToast('School Logo লোড হয়েছে — এখন Save Settings ক্লিক করুন।');
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await setDoc(
        doc(
          db,
          'artifacts',
          appId,
          'public',
          'data',
          'settings',
          'schoolProfile'
        ),
        {
          schoolName,
          udiseCode,
          address,
          principalTitle,
          principalName,
          phone,
          email,
          signatureUrl,
          logoUrl,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      safeToast('School & Staff Settings সেভ হয়েছে!');
    } catch (err) {
      console.error(err);
      safeToast('সেটিংস সেভ করতে সমস্যা হয়েছে!');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4 shadow-sm"
    >
      <div className="border-b pb-3">
        <h2 className="text-lg font-bold text-slate-800">
          School & Staff Settings
        </h2>
        <p className="text-xs text-slate-500">
          স্কুলের মূল তথ্য ও প্রধান শিক্ষক / টিচার-ইন-চার্জ-এর নাম এখান থেকে
          আপডেট করুন।
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold mb-1">
            School Name
          </label>
          <input
            type="text"
            value={schoolName}
            onChange={(e) => setSchoolName(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg text-sm font-semibold"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">UDISE Code</label>
          <input
            type="text"
            value={udiseCode}
            onChange={(e) => setUdiseCode(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold mb-1">Address</label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Phone</label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Head Title</label>
          <select
            value={principalTitle}
            onChange={(e) => setPrincipalTitle(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg text-sm bg-white"
          >
            <option value="Teacher-In-Charge">Teacher-In-Charge</option>
            <option value="Headmaster">Headmaster</option>
            <option value="Headmistress">Headmistress</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">
            {principalTitle} Name
          </label>
          <input
            type="text"
            value={principalName}
            onChange={(e) => setPrincipalName(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg text-sm font-semibold"
          />
        </div>
      </div>
      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
        <label className="block text-xs font-semibold text-slate-700">
          {principalTitle} Signature Upload (PNG/JPG, সর্বোচ্চ 500KB)
        </label>
        <input
          type="file"
          accept="image/png, image/jpeg, image/jpg"
          onChange={handleSignatureUpload}
          className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
        />
        {signatureUrl && (
          <div className="flex items-center gap-4 pt-2">
            <img
              src={signatureUrl}
              alt="Signature Preview"
              className="h-14 border rounded bg-white p-1 object-contain"
            />
            <button
              type="button"
              onClick={() => setSignatureUrl('')}
              className="text-xs text-rose-600 hover:underline font-semibold"
            >
              Remove Signature
            </button>
          </div>
        )}
      </div>
      <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
        <label className="block text-xs font-semibold text-slate-700">
          School Logo Upload (I-Card এর জন্য — PNG/JPG, সর্বোচ্চ 500KB)
        </label>
        <input
          type="file"
          accept="image/png, image/jpeg, image/jpg"
          onChange={handleLogoUpload}
          className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100"
        />
        {logoUrl && (
          <div className="flex items-center gap-4 pt-2">
            <img
              src={logoUrl}
              alt="School Logo Preview"
              className="h-14 w-14 border rounded bg-white p-1 object-contain"
            />
            <button
              type="button"
              onClick={() => setLogoUrl('')}
              className="text-xs text-rose-600 hover:underline font-semibold"
            >
              Remove Logo
            </button>
          </div>
        )}
      </div>
      <button
        type="submit"
        disabled={saving}
        className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs disabled:opacity-60"
      >
        {saving ? 'Saving...' : 'Save Settings'}
      </button>
    </form>
  );
}

// ==========================================
// Teacher Attendance, Leave, On Duty & Comp-Off Module
// ==========================================
export function TeacherAttendanceModule({
  db,
  appId,
  teachersList = [],
  showToast,
}) {
  const todayISO = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [viewMode, setViewMode] = useState('daily'); // 'daily' | 'summary'
  const [filterMonth, setFilterMonth] = useState(new Date().getMonth() + 1);
  const [filterYear, setFilterYear] = useState(new Date().getFullYear());
  const [attendanceDocs, setAttendanceDocs] = useState([]);
  const [dailyMap, setDailyMap] = useState({});
  const [saving, setSaving] = useState(false);

  // Leave Profile Edit Modal-এর জন্য state
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [profileForm, setProfileForm] = useState({
    joiningDate: '',
    gender: 'Male',
    clTotal: 14,
    mlYearly: 15,
    mlOpening: 0,
    mlTakenPast: 0,
    hplOpening: 0,
    hplTakenPast: 0,
    cclTotal: 0,
    cclTakenPast: 0,
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const formatDDMMYYYY = (iso) => {
    if (!iso || !iso.includes('-')) return iso || '';
    const [y, m, d] = iso.split('-');
    return `${d}-${m}-${y}`;
  };

  // Joining Date থেকে পূর্ণ সার্ভিস বছর হিসাব (Service Book অনুযায়ী)
  const getCompletedYears = (joiningDateStr, refYear) => {
    if (!joiningDateStr) return 0;
    const jDate = new Date(joiningDateStr);
    if (isNaN(jDate.getTime())) return 0;
    const refDate = new Date(Number(refYear), 11, 31);
    let years = refDate.getFullYear() - jDate.getFullYear();
    const mDiff = refDate.getMonth() - jDate.getMonth();
    if (mDiff < 0 || (mDiff === 0 && refDate.getDate() < jDate.getDate())) {
      years--;
    }
    return Math.max(0, years);
  };

  useEffect(() => {
    const colRef = collection(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'teacherAttendance'
    );
    const unsub = onSnapshot(colRef, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setAttendanceDocs(list);
    });
    return () => unsub();
  }, [db, appId]);

  useEffect(() => {
    const current = attendanceDocs.find((d) => d.id === selectedDate);
    setDailyMap(current?.records || {});
  }, [selectedDate, attendanceDocs]);

  const setStatus = (teacherId, field, value) => {
    setDailyMap((prev) => ({
      ...prev,
      [teacherId]: {
        status: prev[teacherId]?.status || 'P',
        note: prev[teacherId]?.note || '',
        compOffEarned: prev[teacherId]?.compOffEarned || false,
        [field]: value,
      },
    }));
  };

  const handleSaveDaily = async () => {
    setSaving(true);
    try {
      const [y, m] = selectedDate.split('-');
      await setDoc(
        doc(
          db,
          'artifacts',
          appId,
          'public',
          'data',
          'teacherAttendance',
          selectedDate
        ),
        {
          date: selectedDate,
          displayDate: formatDDMMYYYY(selectedDate),
          year: Number(y),
          month: Number(m),
          records: dailyMap,
          updatedAt: new Date().toISOString(),
        }
      );
      showToast(`Attendance saved for ${formatDDMMYYYY(selectedDate)}!`);
    } catch (err) {
      console.error(err);
      showToast('Error saving teacher attendance!');
    } finally {
      setSaving(false);
    }
  };

  const openEditProfile = (teacher) => {
    const isPara = teacher.category === 'Para-Teacher';
    const isFemale = String(teacher.gender || '').toLowerCase() === 'female';
    setEditingTeacher(teacher);
    setProfileForm({
      joiningDate: teacher.joiningDate || '',
      gender: teacher.gender || 'Male',
      clTotal:
        teacher.clTotal !== undefined
          ? Number(teacher.clTotal)
          : isPara
          ? 12
          : 14,
      mlYearly: teacher.mlYearly !== undefined ? Number(teacher.mlYearly) : 15,
      mlOpening: Number(teacher.mlOpening) || 0,
      mlTakenPast: Number(teacher.mlTakenPast) || 0,
      hplOpening: Number(teacher.hplOpening) || 0,
      hplTakenPast: Number(teacher.hplTakenPast) || 0,
      cclTotal:
        teacher.cclTotal !== undefined
          ? Number(teacher.cclTotal)
          : isFemale
          ? 730
          : 0,
      cclTakenPast: Number(teacher.cclTakenPast) || 0,
    });
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!editingTeacher) return;
    setSavingProfile(true);
    try {
      await setDoc(
        doc(
          db,
          'artifacts',
          appId,
          'public',
          'data',
          'teachers',
          editingTeacher.id
        ),
        {
          joiningDate: profileForm.joiningDate,
          gender: profileForm.gender,
          clTotal: Number(profileForm.clTotal) || 0,
          mlYearly: Number(profileForm.mlYearly) || 0,
          mlOpening: Number(profileForm.mlOpening) || 0,
          mlTakenPast: Number(profileForm.mlTakenPast) || 0,
          hplOpening: Number(profileForm.hplOpening) || 0,
          hplTakenPast: Number(profileForm.hplTakenPast) || 0,
          cclTotal: Number(profileForm.cclTotal) || 0,
          cclTakenPast: Number(profileForm.cclTakenPast) || 0,
        },
        { merge: true }
      );
      showToast(`${editingTeacher.name}-এর Leave Profile আপডেট হয়েছে!`);
      setEditingTeacher(null);
    } catch (err) {
      console.error(err);
      showToast('Leave Profile সেভ করতে সমস্যা হয়েছে!');
    } finally {
      setSavingProfile(false);
    }
  };

  const yearDocs = attendanceDocs.filter(
    (d) => Number(d.year) === Number(filterYear)
  );
  const monthDocs = yearDocs.filter(
    (d) => Number(d.month) === Number(filterMonth)
  );

  const calcStats = (teacher) => {
    let mP = 0,
      mOD = 0,
      mCL = 0,
      mML = 0,
      mHPL = 0,
      mCCL = 0,
      mCOUsed = 0,
      mCOEarned = 0,
      mA = 0;
    monthDocs.forEach((docItem) => {
      const rec = docItem.records?.[teacher.id];
      if (!rec) return;
      if (rec.status === 'P') mP++;
      if (rec.status === 'OD') mOD++;
      if (rec.status === 'CL') mCL++;
      if (rec.status === 'ML') mML++;
      if (rec.status === 'HPL') mHPL++;
      if (rec.status === 'CCL') mCCL++;
      if (rec.status === 'CO') mCOUsed++;
      if (rec.status === 'A') mA++;
      if (rec.compOffEarned) mCOEarned++;
    });

    // CL ও Comp-Off শুধু বর্তমান বছরের (filterYear) হিসাবে
    let yCL = 0,
      yCOUsed = 0,
      yCOEarned = 0;
    yearDocs.forEach((docItem) => {
      const rec = docItem.records?.[teacher.id];
      if (!rec) return;
      if (rec.status === 'CL') yCL++;
      if (rec.status === 'CO') yCOUsed++;
      if (rec.compOffEarned) yCOEarned++;
    });

    // ML, HPL ও CCL: filterYear পর্যন্ত সব বছরের Daily Entry অটো-যোগ হবে
    let allML = 0,
      allHPL = 0,
      allCCL = 0;
    attendanceDocs.forEach((docItem) => {
      if (Number(docItem.year) > Number(filterYear)) return;
      const rec = docItem.records?.[teacher.id];
      if (!rec) return;
      if (rec.status === 'ML') allML++;
      if (rec.status === 'HPL') allHPL++;
      if (rec.status === 'CCL') allCCL++;
    });

    const isPara = teacher.category === 'Para-Teacher';
    const clTotal =
      teacher.clTotal !== undefined
        ? Number(teacher.clTotal)
        : isPara
        ? 12
        : 14;

    // সার্ভিস বুক অনুযায়ী Regular শিক্ষকদের ML (Full Pay) ও HPL (Half Pay - max 60)
    const serviceYears = getCompletedYears(teacher.joiningDate, filterYear);
    const mlPerYear =
      teacher.mlYearly !== undefined ? Number(teacher.mlYearly) : 15;

    const mlEarned = isPara
      ? 0
      : teacher.joiningDate
      ? serviceYears * mlPerYear + (Number(teacher.mlOpening) || 0)
      : (Number(teacher.mlOpening) || 0) + mlPerYear;

    const mlTakenPast = Number(teacher.mlTakenPast) || 0;
    const mlUsedTotal = mlTakenPast + allML;

    // Half-Pay Leave: বছরপ্রতি 15 দিন, কিন্তু সর্বোচ্চ 60 দিন (Service Book Col 4b/5b)
    const hplEarnedRaw = isPara
      ? 0
      : teacher.joiningDate
      ? serviceYears * 15 + (Number(teacher.hplOpening) || 0)
      : Number(teacher.hplOpening) || 0;
    const hplTotal = isPara ? 0 : Math.min(60, hplEarnedRaw);
    const hplUsedTotal = (Number(teacher.hplTakenPast) || 0) + allHPL;

    // CCL (Child Care Leave): মহিলা 730 দিন, পুরুষ 0 দিন (editable via cclTotal)
    const isFemale = String(teacher.gender || '').toLowerCase() === 'female';
    const cclTotal = isPara
      ? 0
      : teacher.cclTotal !== undefined
      ? Number(teacher.cclTotal)
      : isFemale
      ? 730
      : 0;
    const cclUsedTotal = (Number(teacher.cclTakenPast) || 0) + allCCL;

    return {
      mP,
      mOD,
      mCL,
      mML,
      mHPL,
      mCCL,
      mCOUsed,
      mCOEarned,
      mA,
      clTotal,
      clUsed: yCL,
      clBal: Math.max(0, clTotal - yCL),
      mlTotal: mlEarned,
      mlUsed: mlUsedTotal,
      mlBal: isPara ? 0 : Math.max(0, mlEarned - mlUsedTotal),
      hplTotal,
      hplUsed: hplUsedTotal,
      hplBal: isPara ? 0 : Math.max(0, hplTotal - hplUsedTotal),
      cclTotal,
      cclUsed: cclUsedTotal,
      cclBal: isPara ? 0 : Math.max(0, cclTotal - cclUsedTotal),
      coEarned: yCOEarned,
      coUsed: yCOUsed,
      coBal: Math.max(0, yCOEarned - yCOUsed),
      isPara,
    };
  };

  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-800">
            Teacher Attendance, On Duty, CL/ML & Comp-Off
          </h2>
          <p className="text-xs text-slate-500">
            Date Format: DD-MM-YYYY | Regular ও Para-Teacher আলাদা ছুটির হিসাব
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setViewMode('daily')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              viewMode === 'daily'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            Daily Entry
          </button>
          <button
            type="button"
            onClick={() => setViewMode('summary')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              viewMode === 'summary'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            Month/Year Status
          </button>
        </div>
      </div>

      {viewMode === 'daily' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-emerald-50 p-3 rounded-xl border border-emerald-200">
            <div className="flex items-center gap-3">
              <label className="text-xs font-bold text-emerald-900">
                Select Date:
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="border border-emerald-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
              />
              <span className="text-xs font-semibold text-emerald-800">
                ({formatDDMMYYYY(selectedDate)})
              </span>
            </div>
            <button
              type="button"
              onClick={handleSaveDaily}
              disabled={saving}
              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Attendance'}
            </button>
          </div>
          <div className="overflow-auto max-h-[60vh] border border-slate-200 rounded-xl">
            <table className="w-full text-xs border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-100">
                <tr className="bg-slate-100 text-slate-700 text-left">
                  <th className="p-2.5 border">#</th>
                  <th className="p-2.5 border">Teacher Name</th>
                  <th className="p-2.5 border">Category</th>
                  <th className="p-2.5 border">Status</th>
                  <th className="p-2.5 border text-center">
                    Comp-Off Credit (+1)
                  </th>
                  <th className="p-2.5 border">Note / Reason</th>
                </tr>
              </thead>
              <tbody>
                {teachersList.map((t, idx) => {
                  const rec = dailyMap[t.id] || {
                    status: 'P',
                    note: '',
                    compOffEarned: false,
                  };
                  return (
                    <tr key={t.id} className="hover:bg-slate-50">
                      <td className="p-2.5 border">{idx + 1}</td>
                      <td className="p-2.5 border font-semibold">{t.name}</td>
                      <td className="p-2.5 border">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {t.category || 'Regular'}
                        </span>
                      </td>
                      <td className="p-2.5 border">
                        <select
                          value={rec.status}
                          onChange={(e) =>
                            setStatus(t.id, 'status', e.target.value)
                          }
                          className="border rounded px-2 py-1 text-xs bg-white"
                        >
                          <option value="P">Present (P)</option>
                          <option value="OD">On Duty (OD)</option>
                          <option value="CL">Casual Leave (CL)</option>
                          {t.category !== 'Para-Teacher' && (
                            <>
                              <option value="ML">
                                Medical Leave (Full Pay)
                              </option>
                              <option value="HPL">Half-Pay Leave (HPL)</option>
                              <option value="CCL">
                                Child Care Leave (CCL)
                              </option>
                            </>
                          )}
                          <option value="CO">Comp-Off Used (CO)</option>
                          <option value="A">Absent (A)</option>
                        </select>
                      </td>
                      <td className="p-2.5 border text-center">
                        <input
                          type="checkbox"
                          checked={!!rec.compOffEarned}
                          onChange={(e) =>
                            setStatus(t.id, 'compOffEarned', e.target.checked)
                          }
                        />
                      </td>
                      <td className="p-2.5 border">
                        <input
                          type="text"
                          placeholder="e.g. Exam Duty / Training"
                          value={rec.note || ''}
                          onChange={(e) =>
                            setStatus(t.id, 'note', e.target.value)
                          }
                          className="w-full border rounded px-2 py-1 text-xs"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 bg-indigo-50 p-3 rounded-xl border border-indigo-200">
            <select
              value={filterMonth}
              onChange={(e) => setFilterMonth(Number(e.target.value))}
              className="border border-indigo-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
            >
              {months.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m}
                </option>
              ))}
            </select>
            <input
              type="number"
              value={filterYear}
              onChange={(e) => setFilterYear(Number(e.target.value))}
              className="w-24 border border-indigo-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
            />
            <span className="text-xs text-indigo-800 font-medium">
              (CL/ML/HPL/CCL/Comp-Off ব্যালান্স পুরো {filterYear} সালের হিসাবে)
            </span>
          </div>

          <div className="overflow-auto max-h-[60vh] border border-slate-200 rounded-xl">
            <table className="w-full text-[11px] border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-100">
                <tr className="text-slate-700 text-left">
                  <th className="p-1.5 border">Teacher</th>
                  <th className="p-1.5 border">Category</th>
                  <th className="p-1.5 border text-center">P</th>
                  <th className="p-1.5 border text-center">OD</th>
                  <th className="p-1.5 border text-center">CL</th>
                  <th className="p-1.5 border text-center">ML</th>
                  <th className="p-1.5 border text-center">A</th>
                  <th className="p-1.5 border text-center">CL Bal</th>
                  <th className="p-1.5 border text-center">ML Bal (Full)</th>
                  <th className="p-1.5 border text-center">HPL Bal (60)</th>
                  <th className="p-1.5 border text-center">CCL Bal</th>
                  <th className="p-1.5 border text-center">Comp-Off Bal</th>
                  <th className="p-1.5 border text-center">Profile</th>
                </tr>
              </thead>

              <tbody>
                {teachersList.map((t) => {
                  const st = calcStats(t);
                  return (
                    <tr key={t.id} className="hover:bg-slate-50">
                      <td className="p-2 border font-semibold">{t.name}</td>
                      <td className="p-2 border">{t.category || 'Regular'}</td>
                      <td className="p-2 border text-center text-emerald-700 font-bold">
                        {st.mP}
                      </td>
                      <td className="p-2 border text-center text-amber-700 font-bold">
                        {st.mOD}
                      </td>
                      <td className="p-2 border text-center">{st.mCL}</td>
                      <td className="p-2 border text-center">
                        {st.isPara ? '-' : st.mML}
                      </td>
                      <td className="p-2 border text-center text-rose-600 font-bold">
                        {st.mA}
                      </td>
                      <td className="p-2 border text-center font-semibold">
                        {st.clBal} / {st.clTotal}
                      </td>
                      <td className="p-2 border text-center font-semibold">
                        {st.isPara ? 'N/A' : `${st.mlBal} / ${st.mlTotal}`}
                      </td>
                      <td className="p-2 border text-center font-semibold text-teal-700">
                        {st.isPara ? 'N/A' : `${st.hplBal} / ${st.hplTotal}`}
                      </td>
                      <td className="p-2 border text-center font-semibold text-purple-700">
                        {st.isPara || st.cclTotal === 0
                          ? 'N/A'
                          : `${st.cclBal} / ${st.cclTotal}`}
                      </td>
                      <td className="p-2 border text-center font-semibold text-indigo-700">
                        {st.coBal} (E:{st.coEarned} / U:{st.coUsed})
                      </td>
                      <td className="p-2 border text-center">
                        <button
                          type="button"
                          onClick={() => openEditProfile(t)}
                          className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded text-[10px] font-bold"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Leave Profile Edit Modal */}
      {editingTeacher && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveProfile}
            className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b pb-2.5">
              <div>
                <h3 className="text-sm font-bold text-slate-800">
                  Leave Profile: {editingTeacher.name}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Category: {editingTeacher.category || 'Regular'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingTeacher(null)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold leading-none"
              >
                ×
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Joining Date
                </label>
                <input
                  type="date"
                  value={profileForm.joiningDate}
                  onChange={(e) =>
                    setProfileForm((p) => ({
                      ...p,
                      joiningDate: e.target.value,
                    }))
                  }
                  className="w-full border rounded-lg px-2 py-1.5"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Gender
                </label>
                <select
                  value={profileForm.gender}
                  onChange={(e) => {
                    const g = e.target.value;
                    setProfileForm((p) => ({
                      ...p,
                      gender: g,
                      cclTotal: g === 'Female' ? 730 : 0,
                    }));
                  }}
                  className="w-full border rounded-lg px-2 py-1.5 bg-white"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  CL Total (Yearly)
                </label>
                <input
                  type="number"
                  value={profileForm.clTotal}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, clTotal: e.target.value }))
                  }
                  className="w-full border rounded-lg px-2 py-1.5"
                />
              </div>

              {editingTeacher.category !== 'Para-Teacher' && (
                <>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      ML Per Year (Full)
                    </label>
                    <input
                      type="number"
                      value={profileForm.mlYearly}
                      onChange={(e) =>
                        setProfileForm((p) => ({
                          ...p,
                          mlYearly: e.target.value,
                        }))
                      }
                      className="w-full border rounded-lg px-2 py-1.5"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Past ML Taken (Full)
                    </label>
                    <input
                      type="number"
                      value={profileForm.mlTakenPast}
                      onChange={(e) =>
                        setProfileForm((p) => ({
                          ...p,
                          mlTakenPast: e.target.value,
                        }))
                      }
                      className="w-full border rounded-lg px-2 py-1.5"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      ML Opening (Extra)
                    </label>
                    <input
                      type="number"
                      value={profileForm.mlOpening}
                      onChange={(e) =>
                        setProfileForm((p) => ({
                          ...p,
                          mlOpening: e.target.value,
                        }))
                      }
                      className="w-full border rounded-lg px-2 py-1.5"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Past HPL Taken (Half)
                    </label>
                    <input
                      type="number"
                      value={profileForm.hplTakenPast}
                      onChange={(e) =>
                        setProfileForm((p) => ({
                          ...p,
                          hplTakenPast: e.target.value,
                        }))
                      }
                      className="w-full border rounded-lg px-2 py-1.5"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      HPL Opening (Max 60)
                    </label>
                    <input
                      type="number"
                      value={profileForm.hplOpening}
                      onChange={(e) =>
                        setProfileForm((p) => ({
                          ...p,
                          hplOpening: e.target.value,
                        }))
                      }
                      className="w-full border rounded-lg px-2 py-1.5"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      CCL Total (Limit)
                    </label>
                    <input
                      type="number"
                      value={profileForm.cclTotal}
                      onChange={(e) =>
                        setProfileForm((p) => ({
                          ...p,
                          cclTotal: e.target.value,
                        }))
                      }
                      className="w-full border rounded-lg px-2 py-1.5"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Past CCL Taken
                    </label>
                    <input
                      type="number"
                      value={profileForm.cclTakenPast}
                      onChange={(e) =>
                        setProfileForm((p) => ({
                          ...p,
                          cclTakenPast: e.target.value,
                        }))
                      }
                      className="w-full border rounded-lg px-2 py-1.5"
                    />
                  </div>
                </>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                type="button"
                onClick={() => setEditingTeacher(null)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProfile}
                className="px-4 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// ==========================================
// Public Teacher Corner (Private PIN/DOB Login)
// ==========================================
export function TeacherCornerModule({ db, appId, teachersList = [] }) {
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [error, setError] = useState('');
  const [verifiedTeacher, setVerifiedTeacher] = useState(null);
  const [attendanceDocs, setAttendanceDocs] = useState([]);
  const [filterMonth, setFilterMonth] = useState(new Date().getMonth() + 1);
  const [filterYear, setFilterYear] = useState(new Date().getFullYear());

  useEffect(() => {
    if (!verifiedTeacher) return;
    const colRef = collection(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'teacherAttendance'
    );
    const unsub = onSnapshot(colRef, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setAttendanceDocs(list);
    });
    return () => unsub();
  }, [verifiedTeacher, db, appId]);

  const formatDDMMYYYY = (iso) => {
    if (!iso || !iso.includes('-')) return iso || '';
    const [y, m, d] = iso.split('-');
    return `${d}-${m}-${y}`;
  };

  const handleLogin = (e) => {
    e.preventDefault();
    setError('');
    const t = teachersList.find((x) => x.id === selectedTeacherId);
    if (!t) {
      setError('অনুগ্রহ করে আপনার নাম নির্বাচন করুন।');
      return;
    }
    const savedPin = (t.pin || '').trim();
    if (!savedPin) {
      setError(
        'আপনার PIN / DOB এখনো সেট করা হয়নি। অ্যাডমিনের সাথে যোগাযোগ করুন।'
      );
      return;
    }
    if (pinInput.trim() !== savedPin) {
      setError('ভুল PIN / জন্মতারিখ! আবার চেষ্টা করুন।');
      return;
    }
    setVerifiedTeacher(t);
    setPinInput('');
  };

  const handleLogout = () => {
    setVerifiedTeacher(null);
    setSelectedTeacherId('');
    setPinInput('');
    setError('');
  };

  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];

  if (!verifiedTeacher) {
    return (
      <div className="max-w-md mx-auto bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="text-center">
          <h3 className="text-lg font-bold text-slate-800">Teacher Corner</h3>
          <p className="text-xs text-slate-500 mt-1">
            শুধুমাত্র নিজের হাজিরা, On Duty, CL/ML ব্যালান্স ও Comp-Off দেখতে
            আপনার নাম এবং PIN / DOB (DD-MM-YYYY) দিন।
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              শিক্ষকের নাম
            </label>
            <select
              value={selectedTeacherId}
              onChange={(e) => setSelectedTeacherId(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
              required
            >
              <option value="">-- নাম নির্বাচন করুন --</option>
              {teachersList.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.category || 'Regular'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              PIN অথবা জন্মতারিখ (DD-MM-YYYY)
            </label>
            <input
              type="password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="e.g. 1234 বা 03-08-1980"
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
              required
            />
          </div>

          {error && (
            <p className="text-xs text-rose-600 font-medium bg-rose-50 p-2 rounded-lg border border-rose-200">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs"
          >
            Login & View My Status
          </button>
        </form>
      </div>
    );
  }

  const isPara = verifiedTeacher.category === 'Para-Teacher';
  const yearDocs = attendanceDocs.filter(
    (d) => Number(d.year) === Number(filterYear)
  );
  const monthDocs = yearDocs
    .filter((d) => Number(d.month) === Number(filterMonth))
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''));

  let yCL = 0,
    yML = 0,
    yCOUsed = 0,
    yCOEarned = 0;
  yearDocs.forEach((docItem) => {
    const rec = docItem.records?.[verifiedTeacher.id];
    if (!rec) return;
    if (rec.status === 'CL') yCL++;
    if (rec.status === 'ML') yML++;
    if (rec.status === 'CO') yCOUsed++;
    if (rec.compOffEarned) yCOEarned++;
  });

  const clTotal =
    verifiedTeacher.clTotal !== undefined
      ? Number(verifiedTeacher.clTotal)
      : isPara
      ? 12
      : 14;
  const mlTotal = isPara
    ? 0
    : (Number(verifiedTeacher.mlOpening) || 0) +
      (verifiedTeacher.mlYearly !== undefined
        ? Number(verifiedTeacher.mlYearly)
        : 10);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div>
          <h3 className="text-lg font-bold text-slate-800">
            {verifiedTeacher.name}
          </h3>
          <p className="text-xs text-slate-500">
            {verifiedTeacher.designation || 'Teacher'} •{' '}
            {verifiedTeacher.category || 'Regular'}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-semibold"
        >
          Logout
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-center">
          <p className="text-xs text-emerald-700 font-semibold">
            CL Balance ({filterYear})
          </p>
          <p className="text-xl font-bold text-emerald-900 mt-1">
            {Math.max(0, clTotal - yCL)} / {clTotal}
          </p>
          <p className="text-[11px] text-emerald-700">Used: {yCL}</p>
        </div>

        <div className="bg-sky-50 border border-sky-200 rounded-xl p-3 text-center">
          <p className="text-xs text-sky-700 font-semibold">
            ML Balance ({filterYear})
          </p>
          <p className="text-xl font-bold text-sky-900 mt-1">
            {isPara ? 'N/A' : `${Math.max(0, mlTotal - yML)} / ${mlTotal}`}
          </p>
          <p className="text-[11px] text-sky-700">
            {isPara ? 'Para-Teacher' : `Used: ${yML}`}
          </p>
        </div>

        <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3 text-center">
          <p className="text-xs text-indigo-700 font-semibold">
            Comp-Off Balance
          </p>
          <p className="text-xl font-bold text-indigo-900 mt-1">
            {Math.max(0, yCOEarned - yCOUsed)}
          </p>
          <p className="text-[11px] text-indigo-700">
            Earned: {yCOEarned} • Used: {yCOUsed}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
        <select
          value={filterMonth}
          onChange={(e) => setFilterMonth(Number(e.target.value))}
          className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
        >
          {months.map((m, i) => (
            <option key={m} value={i + 1}>
              {m}
            </option>
          ))}
        </select>
        <input
          type="number"
          value={filterYear}
          onChange={(e) => setFilterYear(Number(e.target.value))}
          className="w-24 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-slate-100 text-slate-700 text-left">
              <th className="p-2.5 border">Date (DD-MM-YYYY)</th>
              <th className="p-2.5 border">Status</th>
              <th className="p-2.5 border text-center">Comp-Off Credit</th>
              <th className="p-2.5 border">Note / Reason</th>
            </tr>
          </thead>
          <tbody>
            {monthDocs.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="p-4 text-center text-slate-500 border"
                >
                  এই মাসে কোনো হাজিরা রেকর্ড পাওয়া যায়নি।
                </td>
              </tr>
            ) : (
              monthDocs.map((docItem) => {
                const rec = docItem.records?.[verifiedTeacher.id];
                if (!rec) return null;
                return (
                  <tr key={docItem.id} className="hover:bg-slate-50">
                    <td className="p-2.5 border font-medium">
                      {formatDDMMYYYY(docItem.date)}
                    </td>
                    <td className="p-2.5 border font-bold">
                      {rec.status === 'OD' ? (
                        <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                          On Duty (OD)
                        </span>
                      ) : (
                        rec.status
                      )}
                    </td>
                    <td className="p-2.5 border text-center">
                      {rec.compOffEarned ? '+1 Earned' : '-'}
                    </td>
                    <td className="p-2.5 border">{rec.note || '-'}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
