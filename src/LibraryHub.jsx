import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  collection,
deleteDoc,

  addDoc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  doc,
  query,
  orderBy,
  serverTimestamp,
  increment,
} from 'firebase/firestore';
import { QRCodeSVG, QRCodeCanvas } from 'qrcode.react';
import { Html5QrcodeScanner } from 'html5-qrcode';

export default function LibraryHub({
  db,
  students = [],
  schoolName = 'SENPARA RADHARANI HIGH SCHOOL (H.S.)',
  schoolLogo = '',
  session = '2026',
}) {
  const getCls = (s) =>
    s.className || s.class || s.currentClass || s.studentClass || s.cls || '';
  const getRoll = (s) => s.roll || s.rollNo || s.rollNumber || '';
  const getStuId = (s) =>
    s.stateId ||
    s.StateId ||
    s.studentId ||
    s.banglarShikshaId ||
    s.bsId ||
    s.studentCode ||
    s.id ||
    '';
  const sessionStudents = useMemo(() => {
    if (!session || session === 'Any Year' || session === 'All Sessions')
      return students;
    const yr = String(session).trim();
    return students.filter((s) => {
      const stuSes = String(s.session || s.academicYear || '').trim();
      return stuSes === yr || stuSes.includes(yr);
    });
  }, [students, session]);

  const [activeTab, setActiveTab] = useState('stock'); // 'stock' | 'issue' | 'cards'

  // Firestore ডেটা
  const [books, setBooks] = useState([]); 
// কোন বই এডিট হচ্ছে তা ট্র্যাক করার স্টেট
const [editingBookId, setEditingBookId] = useState(null);
// এডিট বাটনে ক্লিক করলে ফর্মে বইয়ের তথ্য তুলে আনবে
  const handleEditBook = (book) => {
    setEditingBookId(book.id);
    setBookForm({
      accessionNo: book.accessionNo || '',
      title: book.title || '',
      author: book.author || '',
      publisher: book.publisher || '',
      category: book.category || 'গল্প',
      almirahNo: book.almirahNo || '',
      rackNo: book.rackNo || '',
      totalStock: book.totalStock || 1,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };


// ডিলিট বাটনে ক্লিক করলে Firestore থেকে বইটি মুছে ফেলবে
const handleDeleteBook = async (book) => {
  if (!window.confirm(`আপনি কি নিশ্চিত "${book.title}" বইটি মুছে ফেলতে চান?`)) return;
  try {
    await deleteDoc(doc(db, 'library_books', book.id));
    setBooks((prev) => prev.filter((b) => b.id !== book.id));
  } catch (err) {
    console.error('Delete error:', err);
  }
};
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [onlyQrMode, setOnlyQrMode] = useState(false);

  // ১. বই এন্ট্রি ফর্ম স্টেট
  const [bookForm, setBookForm] = useState({
    accessionNo: '',
    title: '',
    author: '',
    publisher: '',
    category: 'গল্প',
    almirahNo: '',
    rackNo: '',
    totalStock: 1,
  });
  const [bookSearch, setBookSearch] = useState('');
  const [showBookQRPrint, setShowBookQRPrint] = useState(false);

  // ২. Issue / Return স্টেট
  const [selClass, setSelClass] = useState('');
  const [selSection, setSelSection] = useState('');
  const [studentQuery, setStudentQuery] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [issueBookQuery, setIssueBookQuery] = useState('');
  const [selectedBook, setSelectedBook] = useState(null);
  const [dueDays, setDueDays] = useState(14);
  const [returnSearch, setReturnSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);

  const toggleSelect = (sid) => {
    setSelectedIds((prev) =>
      prev.includes(sid) ? prev.filter((id) => id !== sid) : [...prev, sid]
    );
  };

  // QR Scanner স্টেট
  const [scanMode, setScanMode] = useState(null); // null | 'student' | 'book' | 'return'
  const scannerRef = useRef(null);

  // ৩. Library Card Generator স্টেট
  const [cardClass, setCardClass] = useState('V');
  const [cardSection, setCardSection] = useState('');
  const [cardSearch, setCardSearch] = useState('');

  // ইউনিক ক্লাস ও সেকশন লিস্ট (আপনার বর্তমান students ডেটা থেকে)
  const classes = useMemo(() => {
    const set = new Set(sessionStudents.map((s) => getCls(s)).filter(Boolean));
    return Array.from(set);
  }, [sessionStudents]);

  const sections = useMemo(() => {
    const list = selClass
      ? sessionStudents.filter((s) => getCls(s) === selClass)
      : sessionStudents;
    const set = new Set(list.map((s) => s.section || '').filter(Boolean));
    return Array.from(set);
  }, [students, selClass]);

  // Firestore থেকে বই ও লেনদেন রেকর্ড লোড করা
  const fetchLibraryData = async () => {
    setLoading(true);
    try {
      const booksSnap = await getDocs(
        query(collection(db, 'library_books'), orderBy('accessionNo'))
      );
      setBooks(booksSnap.docs.map((d) => ({ id: d.id, ...d.data() })));

      const recSnap = await getDocs(
        query(collection(db, 'library_records'), orderBy('createdAt', 'desc'))
      );
      setRecords(recSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (err) {
      console.error('Library load error:', err);
      
    } finally {
  
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLibraryData();
  }, []);
  // ফোনের ক্যামেরা দিয়ে QR লিংকে ক্লিক করে এলে স্টুডেন্ট অটো-সিলেক্ট হবে
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sid = params.get('sid');
    const book = params.get('book');

    if (sid) setUrlSid(sid);
    if (book) setUrlBook(book);

    if (sid && students.length > 0) {
      setActiveTab('issue');
      const found = students.find(
        (s) => String(getStuId(s)).trim() === sid.trim()
      );
      if (found) {
        setSelectedStudent(found);
      }
    }

    if (book && books.length > 0) {
      setActiveTab('issue');
      const foundBook = books.find(
        (b) => String(b.accessionNo).trim() === book.trim()
      );
      if (foundBook) {
        setIssueBookQuery(foundBook.accessionNo);
      }
    }
  }, [students, books]);

  const [urlSid, setUrlSid] = useState(null);
  const [urlBook, setUrlBook] = useState(null);

  const [pinUnlocked, setPinUnlocked] = useState(false);

  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const [libraryPin, setLibraryPin] = useState('1234');
  const [newPinInput, setNewPinInput] = useState('');
  const [pinSaving, setPinSaving] = useState(false);

  useEffect(() => {
    const loadLibraryPin = async () => {
      try {
        const snap = await getDoc(doc(db, 'settings', 'libraryConfig'));
        if (snap.exists() && snap.data()?.pin) {
          setLibraryPin(String(snap.data().pin));
        }
      } catch (err) {
        console.error('PIN load error:', err);
      }
    };
    loadLibraryPin();
  }, []);

  const handleSaveNewPin = async () => {
    const cleanPin = newPinInput.trim();
    if (!cleanPin) return alert('নতুন PIN লিখুন!');
    setPinSaving(true);
    try {
      await setDoc(
        doc(db, 'settings', 'libraryConfig'),
        { pin: cleanPin },
        { merge: true }
      );
      setLibraryPin(cleanPin);
      setNewPinInput('');
      alert('নতুন PIN সফলভাবে সেভ হয়েছে!');
    } catch (err) {
      console.error(err);
      alert('PIN সেভ করতে সমস্যা হয়েছে!');
    } finally {
      setPinSaving(false);
    }
  };
  // আপনার পছন্দের পাসওয়ার্ড/PIN এখানে দিন

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sidFromUrl = params.get('sid');
    if (sidFromUrl) {
      setUrlSid(sidFromUrl.trim());
      setActiveTab('issue'); // আপনার Issue/Return ট্যাবের নাম যা আছে তা দিন
    }
  }, []);

  // QR Code ক্যামেরা স্ক্যানার কন্ট্রোল
  useEffect(() => {
    if (!scanMode) return;

    const scanner = new Html5QrcodeScanner(
      'qr-reader-box',
      { fps: 10, qrbox: { width: 220, height: 220 } },
      false
    );
    scannerRef.current = scanner;

    scanner.render(
      (decodedText) => {
        let clean = decodedText.trim();
        if (clean.includes('sid=')) {
          clean = clean.split('sid=')[1].split('&')[0].trim();
        }

        if (clean.includes('ID:')) {
          clean = clean.split('ID:')[1].trim();
        }

        if (scanMode === 'student') {
          const found = students.find(
            (s) =>
              String(getStuId(s)).trim() === clean ||
              String(getRoll(s)).trim() === clean
          );
          if (found) {
            setSelectedStudent(found);
            alert(`স্টুডেন্ট সিলেক্ট হয়েছে: ${found.name}`);
          } else {
            alert(`এই ID (${clean}) দিয়ে কোনো স্টুডেন্ট পাওয়া যায়নি।`);
          }
        } else if (scanMode === 'book') {
          let scannedAcc = clean;
          if (scannedAcc.includes('book=')) {
            try {
              const parsedUrl = new URL(scannedAcc);
              scannedAcc = parsedUrl.searchParams.get('book') || scannedAcc;
            } catch {
              scannedAcc = scannedAcc.split('book=')[1].split('&')[0];
            }
          }

          const found = books.find(
            (b) =>
              String(b.accessionNo || '').toLowerCase() ===
              scannedAcc.toLowerCase()
          );
          if (found) {
            setSelectedBook(found);
            alert(`বই সিলেক্ট হয়েছে: ${found.title}`);
          } else {
            alert(`এই Accession No. (${scannedAcc}) দিয়ে কোনো বই পাওয়া যায়নি।`);
          }
        } else if (scanMode === 'return') {
          setReturnSearch(clean);
        }
        setScanMode(null);
      },
      () => {}
    );

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(() => {});
      }
    };
  }, [scanMode, students, books]);

  // ১. নতুন বই সেভ করা
  const handleAddBook = async (e) => {
    e.preventDefault();
    if (!bookForm.accessionNo.trim() || !bookForm.title.trim()) {
      return alert('Accession No. এবং বইয়ের নাম অবশ্যই দিতে হবে।');
    }
    const stockNum = Math.max(1, Number(bookForm.totalStock) || 1);
        try {
      if (editingBookId) {
        const oldBook = books.find((b) => b.id === editingBookId);
        const oldTotal = oldBook ? Number(oldBook.totalStock || 0) : stockNum;
        const oldAvail = oldBook ? Number(oldBook.availableStock || 0) : stockNum;
        const diff = stockNum - oldTotal;
        const newAvail = Math.max(0, oldAvail + diff);

        await updateDoc(doc(db, 'library_books', editingBookId), {
          ...bookForm,
          accessionNo: bookForm.accessionNo.trim().toUpperCase(),
          totalStock: stockNum,
          availableStock: newAvail,
        });
        setEditingBookId(null);
        alert('বইয়ের তথ্য সফলভাবে আপডেট হয়েছে!');
      } else {
        await addDoc(collection(db, 'library_books'), {
          ...bookForm,
          accessionNo: bookForm.accessionNo.trim().toUpperCase(),
          totalStock: stockNum,
          availableStock: stockNum,
          createdAt: serverTimestamp(),
        });
        alert('বইটি সফলভাবে স্টকে যুক্ত হয়েছে!');
      }
            // এডিট বাটনে ক্লিক করলে ফর্মে বইয়ের তথ্য তুলে আনবে
  const handleEditBook = (book) => {
    setEditingBookId(book.id);
    setBookForm({
      accessionNo: book.accessionNo || '',
      title: book.title || '',
      author: book.author || '',
      publisher: book.publisher || '',
      category: book.category || 'গল্প',
      almirahNo: book.almirahNo || '',
      rackNo: book.rackNo || '',
      totalStock: book.totalStock || 1,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ডিলিট বাটনে ক্লিক করলে Firestore থেকে বইটি মুছে ফেলবে
  const handleDeleteBook = async (book) => {
    if (!window.confirm(`আপনি কি নিশ্চিত "${book.title}" বইটি মুছে ফেলতে চান?`)) return;
    try {
      await deleteDoc(doc(db, 'library_books', book.id));
      setBooks((prev) => prev.filter((b) => b.id !== book.id));
      alert('বইটি সফলভাবে মুছে ফেলা হয়েছে!');
    } catch (err) {
      console.error('Delete error:', err);
      alert('বইটি মুছতে সমস্যা হয়েছে!');
    }
  };

      setBookForm({
        accessionNo: '',
        title: '',
        author: '',
        publisher: '',
        category: 'গল্প',
        almirahNo: '',
        rackNo: '',
        totalStock: 1,
      });
      fetchLibraryData();
    } catch (err) {
      console.error(err);
      alert('বই সেভ করতে সমস্যা হয়েছে!');
    }

  };

  // ২. বই ইস্যু করা (Delivery)
  const handleIssueBook = async () => {
    if (!selectedStudent) return alert('দয়া করে একজন স্টুডেন্ট সিলেক্ট করুন।');
    if (!selectedBook) return alert('দয়া করে একটি বই সিলেক্ট করুন।');
    if ((selectedBook.availableStock || 0) <= 0) {
      return alert('এই বইটির কোনো কপি বর্তমানে স্টকে নেই!');
    }

    const today = new Date();
    const due = new Date();
    due.setDate(today.getDate() + Number(dueDays || 14));
    const fmt = (d) => d.toISOString().split('T')[0];

    try {
      await addDoc(collection(db, 'library_records'), {
        studentId: String(selectedStudent.studentId || selectedStudent.id),
        studentName: selectedStudent.name || '',
        className: selectedStudent.className || selectedStudent.class || '',
        section: selectedStudent.section || '',
        roll: selectedStudent.roll || '',
        bookDocId: selectedBook.id,
        accessionNo: selectedBook.accessionNo,
        bookTitle: selectedBook.title,
        issueDate: fmt(today),
        dueDate: fmt(due),
        returnDate: '',
        status: 'issued',
        createdAt: serverTimestamp(),
      });

      // Available Stock 1 কমানো
      await updateDoc(doc(db, 'library_books', selectedBook.id), {
        availableStock: increment(-1),
      });

      setSelectedBook(null);
      setIssueBookQuery('');
      fetchLibraryData();
      alert('বইটি সফলভাবে ইস্যু করা হয়েছে!');
    } catch (err) {
      console.error(err);
      alert('বই ইস্যু করতে সমস্যা হয়েছে।');
    }
  };

  // ৩. বই ফেরত নেওয়া (Return)
  const handleReturnBook = async (record) => {
    const today = new Date().toISOString().split('T')[0];
    try {
      await updateDoc(doc(db, 'library_records', record.id), {
        status: 'returned',
        returnDate: today,
      });

      // Available Stock 1 বাড়ানো
      await updateDoc(doc(db, 'library_books', record.bookDocId), {
        availableStock: increment(1),
      });

      fetchLibraryData();
      alert('বইটি ফেরত নেওয়া হয়েছে এবং স্টক আপডেট হয়েছে!');
    } catch (err) {
      console.error(err);
      alert('বই ফেরত নিতে সমস্যা হয়েছে।');
    }
  };

  // ফিল্টার লিস্টসমূহ
  const filteredBooks = books.filter((b) => {
    const q = bookSearch.toLowerCase();
    return (
      !q ||
      (b.title || '').toLowerCase().includes(q) ||
      (b.accessionNo || '').toLowerCase().includes(q) ||
      (b.author || '').toLowerCase().includes(q) ||
      (b.category || '').toLowerCase().includes(q) ||
      (b.almirahNo || '').toLowerCase().includes(q)
    );
  });

  const issueStudentList = sessionStudents.filter((s) => {
    const cls = getCls(s);
    const matchCls = !selClass || cls === selClass;
    const matchSec = !selSection || s.section === selSection;
    const q = studentQuery.trim().toLowerCase();
    const matchQ =
      !q ||
      (s.name || '').toLowerCase().includes(q) ||
      String(getStuId(s)).toLowerCase() === q ||
      String(getRoll(s)).trim() === q;

    return matchCls && matchSec && matchQ;
  });

  const issueBookList = books.filter((b) => {
    const q = issueBookQuery.toLowerCase();
    return (
      (b.availableStock || 0) > 0 &&
      (!q ||
        (b.accessionNo || '').toLowerCase().includes(q) ||
        (b.title || '').toLowerCase().includes(q))
    );
  });

  const activeRecords = records.filter((r) => {
    if (r.status !== 'issued') return false;
    const q = returnSearch.toLowerCase();
    return (
      !q ||
      (r.studentName || '').toLowerCase().includes(q) ||
      (r.studentId || '').toLowerCase().includes(q) ||
      (r.accessionNo || '').toLowerCase().includes(q) ||
      (r.bookTitle || '').toLowerCase().includes(q)
    );
  });

  const cardStudents = sessionStudents.filter((s) => {
    const cls = getCls(s);
    const matchCls = !cardClass || cls === cardClass;
    const matchSec = !cardSection || s.section === cardSection;
    const q = cardSearch.trim().toLowerCase();
    const matchQ =
      !q ||
      (s.name || '').toLowerCase().includes(q) ||
      String(getStuId(s)).toLowerCase().includes(q) ||
      String(getRoll(s)).trim() === q;
    return matchCls && matchSec && matchQ;
  });
  const cardsToRender =
    selectedIds.length > 0
      ? sessionStudents.filter((s) => selectedIds.includes(String(getStuId(s))))
      : cardStudents;

  if ((urlSid || urlBook) && !pinUnlocked) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-xl p-5 w-full max-w-xs text-center border">
          <h3 className="text-base font-bold text-[#002060] mb-1">
            Library Staff Verification
          </h3>
          <p className="text-xs text-slate-600 mb-3">
            Issue / Return পেজ খুলতে পাসওয়ার্ড (PIN) দিন
          </p>

          <input
            type="password"
            value={pinInput}
            onChange={(e) => {
              setPinInput(e.target.value);
              setPinError('');
            }}
            placeholder="PIN লিখুন..."
            className="w-full border rounded-lg px-3 py-2 text-center text-sm mb-2"
          />

          {pinError && (
            <p className="text-xs text-red-600 font-semibold mb-2">
              {pinError}
            </p>
          )}

          <button
            type="button"
            onClick={() => {
              if (pinInput === libraryPin) {
                setPinUnlocked(true);

                const found = students.find(
                  (s) => String(getStuId(s)).trim() === String(urlSid).trim()
                );
                if (found) setSelectedStudent(found);
              } else {
                setPinError('ভুল পাসওয়ার্ড! আবার চেষ্টা করুন।');
              }
            }}
            className="w-full bg-[#002060] text-white py-2 rounded-lg text-sm font-bold"
          >
            Unlock করুন
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="px-3 pb-3 pt-1 sm:p-5 sm:pt-1 bg-slate-50 min-h-screen">
      {!urlSid && !urlBook && (
        <div className="print:hidden flex items-center gap-2 bg-white border rounded-lg px-3 py-2 w-fit mb-3">
          <span className="text-xs font-bold text-slate-700">Library PIN:</span>
          <input
            type="text"
            value={newPinInput}
            onChange={(e) => setNewPinInput(e.target.value)}
            placeholder={`বর্তমান: ${libraryPin}`}
            className="border rounded px-2 py-1 text-xs w-28"
          />
          <button
            type="button"
            disabled={pinSaving}
            onClick={handleSaveNewPin}
            className="bg-[#002060] text-white text-xs font-bold px-3 py-1 rounded"
          >
            {pinSaving ? 'সেভ হচ্ছে...' : 'Change PIN'}
          </button>
        </div>
      )}
      {/* হেডার ও ট্যাব (প্রিন্টের সময় লুকানো থাকবে) */}
      <div className="print:hidden bg-white rounded-xl shadow-sm border border-slate-200 px-4 py-2 mb-2">
        <div className="flex flex-col items-center justify-center gap-2 text-center">
          <div className="w-full text-center">
            <h1 className="text-lg sm:text-xl font-extrabold text-[#002060]">
              📚 স্কুল লাইব্রেরি ম্যানেজমেন্ট
            </h1>
            <p className="text-xs text-slate-600 mt-0.5 font-medium">
              <span className="font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-700 via-purple-600 to-rose-600">
                {schoolName}
              </span>{' '}
              • মোট বই:{' '}
              <span className="font-bold text-blue-700">{books.length}টি</span>{' '}
              | ইস্যুকৃত:{' '}
              <span className="font-bold text-emerald-600">
                {records.filter((r) => r.status === 'issued').length}টি
              </span>
            </p>
          </div>

          <div className="w-full flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
            {[
              {
                id: 'stock',
                label: '১. বইয়ের স্টক ও লোকেশন',
                active:
                  'bg-blue-700 text-white  text-sm border-blue-700 ring-2 ring-blue-300',
                inactive:
                  'bg-blue-100 text-blue-800 text-sm border-blue-200 hover:bg-blue-200',
              },
              {
                id: 'issue',
                label: '২. Issue / Return',
                active:
                  'bg-emerald-600 text-white text-sm border-emerald-600 ring-2 ring-emerald-300',
                inactive:
                  'bg-emerald-100 text-sm text-emerald-800 border-emerald-200 hover:bg-emerald-200',
              },
              {
                id: 'cards',
                label: '৩. লাইব্রেরি কার্ড প্রিন্ট',
                active:
                  'bg-purple-700 text-white text-sm border-purple-700 ring-2 ring-purple-300',
                inactive:
                  'bg-purple-100 text-purple-800 text-sm border-purple-200 hover:bg-purple-200',
              },
            ]
              .filter((tab) => !(tab.id === 'cards' && (urlSid || urlBook)))
              .map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`px-4 py-2 rounded-lg text-xs font-bold border transition cursor-pointer shadow-sm ${
                    activeTab === t.id ? t.active : t.inactive
                  }`}
                >
                  {t.label}
                </button>
              ))}
          </div>
        </div>
      </div>

      {/* QR Code স্ক্যানার মডাল */}
      {scanMode && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 print:hidden">
          <div className="bg-white rounded-xl p-4 w-full max-w-sm shadow-xl">
            <h3 className="text-sm font-bold text-[#002060] mb-2 text-center">
              {scanMode === 'student' &&
                'স্টুডেন্টের লাইব্রেরি কার্ড স্ক্যান করুন'}
              {scanMode === 'book' && 'বইয়ের QR Code স্ক্যান করুন'}
              {scanMode === 'return' &&
                'ফেরত নেওয়ার জন্য বই/কার্ড স্ক্যান করুন'}
            </h3>
            <div id="qr-reader-box" className="w-full" />
            <button
              onClick={() => setScanMode(null)}
              className="mt-3 w-full py-2 bg-red-600 text-white rounded-lg text-xs font-bold"
            >
              বন্ধ করুন
            </button>
          </div>
        </div>
      )}

      {/* ==================== ট্যাব ১: বইয়ের স্টক ও লোকেশন ==================== */}
      {activeTab === 'stock' && (
        <div className="space-y-4">
          {/* নতুন বই এন্ট্রি ফর্ম */}
          <form
            onSubmit={handleAddBook}
            className="print:hidden bg-white rounded-xl shadow-sm border border-slate-200 p-4"
          >
            <h2 className="text-sm font-bold text-[#002060] mb-3">
              ➕ নতুন বই যুক্ত করুন (Shelf Location সহ)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <input
                placeholder="Accession No. (যেমন: LIB-1001)*"
                value={bookForm.accessionNo}
                onChange={(e) =>
                  setBookForm({ ...bookForm, accessionNo: e.target.value })
                }
                className="border border-slate-300 rounded-lg px-2.5 py-2"
              />
              <input
                placeholder="বইয়ের নাম*"
                value={bookForm.title}
                onChange={(e) =>
                  setBookForm({ ...bookForm, title: e.target.value })
                }
                className="border border-slate-300 rounded-lg px-2.5 py-2"
              />
              <input
                placeholder="লেখকের নাম"
                value={bookForm.author}
                onChange={(e) =>
                  setBookForm({ ...bookForm, author: e.target.value })
                }
                className="border border-slate-300 rounded-lg px-2.5 py-2"
              />
              <input
                placeholder="প্রকাশক"
                value={bookForm.publisher}
                onChange={(e) =>
                  setBookForm({ ...bookForm, publisher: e.target.value })
                }
                className="border border-slate-300 rounded-lg px-2.5 py-2"
              />
              <select
                value={bookForm.category}
                onChange={(e) =>
                  setBookForm({ ...bookForm, category: e.target.value })
                }
                className="border border-slate-300 rounded-lg px-2.5 py-2"
              >
                {[
                  'গল্প',
                  'উপন্যাস',
                  'বিজ্ঞান',
                  'ইতিহাস',
                  'রেফারেন্স',
                  'পাঠ্যবই',
                  'কবিতা',
                  'অন্যান্য',
                ].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                placeholder="Almirah No. (যেমন: A-1)"
                value={bookForm.almirahNo}
                onChange={(e) =>
                  setBookForm({ ...bookForm, almirahNo: e.target.value })
                }
                className="border border-slate-300 rounded-lg px-2.5 py-2"
              />
              <input
                placeholder="Rack / Shelf No. (যেমন: R-3)"
                value={bookForm.rackNo}
                onChange={(e) =>
                  setBookForm({ ...bookForm, rackNo: e.target.value })
                }
                className="border border-slate-300 rounded-lg px-2.5 py-2"
              />
              <input
                type="number"
                min={1}
                placeholder="মোট কপি"
                value={bookForm.totalStock}
                onChange={(e) =>
                  setBookForm({ ...bookForm, totalStock: e.target.value })
                }
                className="border border-slate-300 rounded-lg px-2.5 py-2"
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-2 justify-end">
              <button
  type="submit"
  className="px-4 py-2 bg-[#002060] text-white rounded-lg text-xs font-bold cursor-pointer"
>
  {editingBookId ? 'বই আপডেট করুন' : 'বই সেভ করুন'}
</button>

              <button
                type="button"
                onClick={() => setShowBookQRPrint(!showBookQRPrint)}
                className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                {showBookQRPrint ? 'টেবিল দেখুন' : 'বইয়ের QR স্টিকার প্রিন্ট'}
              </button>
            </div>
          </form>

          {/* বইয়ের তালিকা অথবা QR স্টিকার প্রিন্ট ভিউ */}
          {showBookQRPrint ? (
            <div className="bg-white rounded-xl p-4 border border-slate-200">
              <div className="print:hidden flex justify-between items-center mb-3">
                <p className="text-xs font-bold text-slate-600">
                  বইয়ের মলাটে লাগানোর QR Code স্টিকার ({filteredBooks.length}টি)
                </p>
                <button
                  onClick={() => window.print()}
                  className="px-4 py-1.5 bg-[#002060] text-white rounded text-xs font-bold"
                >
                  প্রিন্ট করুন
                </button>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                {filteredBooks.map((b) => (
                  <div
                    key={b.id}
                    className="border border-dashed border-slate-400 p-1 rounded flex flex-col items-center text-center break-inside-avoid w-fit"
                  >
                    <QRCodeCanvas
                      value={`https://senpararrhs.pages.dev/?book=${encodeURIComponent(
                        b.accessionNo
                      )}`}
                      size={90}
                    />

                    <p className="text-[14px] font-extrabold text-[#002060] mt-1 leading-tight">
                      {b.accessionNo}
                    </p>
                    <p className="text-[12px] font-bold text-slate-900 leading-tight line-clamp-1">
                      {b.title}
                    </p>
                    <p className="text-[13px] font-extrabold text-black leading-tight">
                      {b.almirahNo}-{b.rackNo}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 className="text-sm font-bold text-[#002060]">
                  বইয়ের তালিকা ও লোকেশন ({filteredBooks.length})
                </h2>
                <input
                  placeholder="সার্চ (নাম / LIB No / লেখক / আলমারি)..."
                  value={bookSearch}
                  onChange={(e) => setBookSearch(e.target.value)}
                  className="border border-slate-300 rounded-lg px-3 py-1.5 text-xs w-full sm:w-64"
                />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-[#002060]">
                      <th className="border p-2 text-left">Acc. No.</th>
                      <th className="border p-2 text-left">বইয়ের নাম ও লেখক</th>
                      <th className="border p-2 text-center">ক্যাটাগরি</th>
                      <th className="border p-2 text-center">লোকেশন</th>
                      <th className="border p-2 text-center">
  স্টক (Available / Total)
</th>
<th className="border p-2 text-center">অ্যাকশন</th>
</tr>

                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="text-center p-4 text-slate-500"
                        >
                          লোড হচ্ছে...
                        </td>
                      </tr>
                    ) : filteredBooks.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="text-center p-4 text-slate-500"
                        >
                          কোনো বই পাওয়া যায়নি।
                        </td>
                      </tr>
                    ) : (
                      filteredBooks.map((b) => (
                        <tr key={b.id} className="hover:bg-slate-50">
                          <td className="border p-2 font-bold text-[#002060]">
                            {b.accessionNo}
                          </td>
                          <td className="border p-2">
                            <p className="font-semibold">{b.title}</p>
                            <p className="text-[10px] text-slate-500">
                              {b.author} {b.publisher ? `• ${b.publisher}` : ''}
                            </p>
                          </td>
                          <td className="border p-2 text-center">
                            {b.category}
                          </td>
                          <td className="border p-2 text-center font-semibold text-indigo-700">
                            {b.almirahNo || '-'} / {b.rackNo || '-'}
                          </td>
                          <td className="border p-2 text-center font-bold">
                            <span
                              className={
                                b.availableStock > 0
                                  ? 'text-emerald-700'
                                  : 'text-red-600'
                              }
                            >
                              {b.availableStock}
                            </span>{' '}
                            / {b.totalStock}
                          </td>
                          <td className="border p-2 text-center whitespace-nowrap">
  <div className="flex items-center justify-center gap-1.5">
    <button
      type="button"
      onClick={() => handleEditBook(b)}
      className="px-2 py-1 text-[11px] font-bold bg-blue-100 text-blue-700 rounded hover:bg-blue-200 cursor-pointer"
    >
      এডিট
    </button>
    <button
      type="button"
      onClick={() => handleDeleteBook(b)}
      className="px-2 py-1 text-[11px] font-bold bg-red-100 text-red-700 rounded hover:bg-red-200 cursor-pointer"
    >
      ডিলিট
    </button>
  </div>
</td>

                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== ট্যাব ২: ISSUE / RETURN ==================== */}
      {activeTab === 'issue' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* বামদিক: বই ইস্যু (Delivery) */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#002060]">
                📤 বই ইস্যু করুন (Delivery)
              </h2>
              <button
                onClick={() => setScanMode('student')}
                className="px-2.5 py-1 bg-indigo-600 text-white rounded text-[11px] font-bold cursor-pointer"
              >
                📷 কার্ড স্ক্যান
              </button>
            </div>

            {/* ক্লাস, সেকশন ও সার্চ দিয়ে স্টুডেন্ট বাছাই */}
            <div className="grid grid-cols-3 gap-2 text-xs">
              <select
                value={selClass}
                onChange={(e) => {
                  setSelClass(e.target.value);
                  setSelSection('');
                }}
                className="border rounded-lg px-2 py-1.5"
              >
                <option value="">সব Class</option>
                {classes.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={selSection}
                onChange={(e) => setSelSection(e.target.value)}
                className="border rounded-lg px-2 py-1.5"
              >
                <option value="">সব Section</option>
                {sections.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <input
                placeholder="নাম/রোল/ID"
                value={studentQuery}
                onChange={(e) => setStudentQuery(e.target.value)}
                className="border rounded-lg px-2 py-1.5"
              />
            </div>

            <select
              value={selectedStudent ? String(getStuId(selectedStudent)) : ''}
              onChange={(e) => {
                const found = students.find(
                  (s) => String(getStuId(s)) === e.target.value
                );
                setSelectedStudent(found || null);
              }}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
            >
              <option value="">
                -- স্টুডেন্ট নির্বাচন করুন ({issueStudentList.length} জন) --
              </option>
              {issueStudentList.slice(0, 150).map((s) => (
                <option key={s.id || getStuId(s)} value={String(getStuId(s))}>
                  {s.name} | Class: {getCls(s)} ({s.section}) | Roll:{' '}
                  {getRoll(s)}
                </option>
              ))}
            </select>

            {selectedStudent && (
              <div className="flex items-center gap-3 p-2.5 bg-blue-50 border border-blue-200 rounded-lg text-xs">
                {selectedStudent.photoUrl ? (
                  <img
                    src={selectedStudent.photoUrl}
                    alt=""
                    className="w-11 h-11 rounded object-cover border"
                  />
                ) : (
                  <div className="w-11 h-11 rounded bg-[#002060] text-white flex items-center justify-center font-bold">
                    {(selectedStudent.name || 'S')[0]}
                  </div>
                )}
                <div>
                  <p className="font-bold text-[#002060]">
                    {selectedStudent.name}
                  </p>
                  <p>
                    Class: {getCls(selectedStudent)} ({selectedStudent.section})
                    • Roll: {getRoll(selectedStudent)}
                  </p>

                  <p className="text-[10px] text-slate-600">
                    ID: {getStuId(selectedStudent)}
                  </p>
                </div>
              </div>
            )}

            {/* বই সিলেক্ট */}
            <div className="pt-2 border-t space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">
                  বই সিলেক্ট করুন:
                </span>
                <button
                  onClick={() => setScanMode('book')}
                  className="px-2.5 py-1 bg-emerald-600 text-white rounded text-[11px] font-bold cursor-pointer"
                >
                  📷 বইয়ের QR স্ক্যান
                </button>
              </div>
              <input
                placeholder="Accession No. বা বইয়ের নাম লিখুন..."
                value={issueBookQuery}
                onChange={(e) => setIssueBookQuery(e.target.value)}
                className="w-full border rounded-lg px-2.5 py-1.5 text-xs"
              />
              <select
                value={selectedBook ? selectedBook.id : ''}
                onChange={(e) => {
                  const found = books.find((b) => b.id === e.target.value);
                  setSelectedBook(found || null);
                }}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
              >
                <option value="">
                  -- বই নির্বাচন করুন ({issueBookList.length}টি Available) --
                </option>
                {issueBookList.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.accessionNo} — {b.title} (Loc: {b.almirahNo}/{b.rackNo})
                  </option>
                ))}
              </select>

              <div className="flex items-center justify-between gap-2 text-xs">
                <label className="font-semibold">ফেরতের সময় (দিন):</label>
                <select
                  value={dueDays}
                  onChange={(e) => setDueDays(Number(e.target.value))}
                  className="border rounded px-2 py-1"
                >
                  <option value={7}>৭ দিন</option>
                  <option value={14}>১৪ দিন</option>
                  <option value={30}>৩০ দিন</option>
                </select>
              </div>

              <button
                onClick={handleIssueBook}
                className="w-full py-2.5 bg-[#002060] text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                Issue Book (বই ডেলিভারি দিন)
              </button>
            </div>
          </div>

          {/* ডানদিক: বই ফেরত (Return) */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#002060]">
                📥 বই ফেরত নিন (Return) • বাকি: {activeRecords.length}টি
              </h2>
              <button
                onClick={() => setScanMode('return')}
                className="px-2.5 py-1 bg-amber-600 text-white rounded text-[11px] font-bold cursor-pointer"
              >
                📷 স্ক্যান করে খুঁজুন
              </button>
            </div>

            <input
              placeholder="স্টুডেন্টের নাম, ID বা বইয়ের নম্বর লিখুন..."
              value={returnSearch}
              onChange={(e) => setReturnSearch(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs"
            />

            <div className="space-y-2 max-h-[420px] overflow-y-auto">
              {activeRecords.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">
                  কোনো ইস্যুকৃত বই পাওয়া যায়নি।
                </p>
              ) : (
                activeRecords.map((r) => {
                  const isOverdue =
                    r.dueDate < new Date().toISOString().split('T')[0];
                  return (
                    <div
                      key={r.id}
                      className={`p-3 rounded-lg border text-xs flex items-center justify-between gap-2 ${
                        isOverdue
                          ? 'bg-red-50 border-red-300'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div>
                        <p className="font-bold text-[#002060]">
                          {r.accessionNo} — {r.bookTitle}
                        </p>
                        <p className="text-slate-700">
                          {r.studentName} ({r.className}-{r.section}, Roll:{' '}
                          {r.roll})
                        </p>
                        <p className="text-[10px] text-slate-500">
                          ইস্যু: {r.issueDate} | ফেরতের শেষ তারিখ:{' '}
                          <b className={isOverdue ? 'text-red-600' : ''}>
                            {r.dueDate}
                          </b>
                        </p>
                      </div>
                      <button
                        onClick={() => handleReturnBook(r)}
                        className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg font-bold shrink-0 cursor-pointer"
                      >
                        Return
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== ট্যাব ৩: লাইব্রেরি কার্ড প্রিন্ট (CR80 ATM সাইজ) ==================== */}
      {activeTab === 'cards' && (
        <div className="space-y-4">
          {/* ফিল্টার ও প্রিন্ট বাটন */}
          <div className="print:hidden bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-wrap items-center gap-2">
            <select
              value={cardClass}
              onChange={(e) => setCardClass(e.target.value)}
              className="border rounded-lg px-2.5 py-1.5 text-xs"
            >
              <option value="">সব Class (Bulk)</option>
              {classes.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={cardSection}
              onChange={(e) => setCardSection(e.target.value)}
              className="border rounded-lg px-2.5 py-1.5 text-xs"
            >
              <option value="">সব Section</option>
              {Array.from(
                new Set(students.map((s) => s.section).filter(Boolean))
              ).map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>
            <input
              placeholder="একজনের কার্ড খুঁজুন (নাম / Roll / ID)..."
              value={cardSearch}
              onChange={(e) => setCardSearch(e.target.value)}
              className="border rounded-lg px-2.5 py-1.5 text-xs flex-1 min-w-[180px]"
            />
            <button
              onClick={() => window.print()}
              className="px-4 py-1.5 bg-[#002060] text-white rounded-lg text-xs font-bold cursor-pointer"
            >
              🖨️ কার্ড প্রিন্ট করুন ({cardsToRender.length}টি)
            </button>
            <button
              type="button"
              onClick={() => setOnlyQrMode(!onlyQrMode)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer print:hidden ${
                onlyQrMode
                  ? 'bg-emerald-600 text-white border-emerald-700'
                  : 'bg-white text-slate-700 border-slate-300'
              }`}
            >
              {onlyQrMode ? '✔ শুধু QR মোড চালু' : 'শুধু QR প্রিন্ট করুন'}
            </button>
          </div>

          {/* A4 পেজে স্ট্যান্ডার্ড CR80 সাইজের (85.6mm × 54mm) কার্ড গ্রিড */}
          <div
            className={
              onlyQrMode
                ? 'flex flex-wrap gap-2 justify-center bg-white print:bg-transparent p-4 print:p-0 rounded-xl border print:border-0'
                : 'grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-3 print:gap-2 justify-items-center items-start bg-white print:bg-transparent p-4 print:p-0 rounded-xl border print:border-0'
            }
          >
            {cardStudents.map((stu, idx) => {
              const sid = String(getStuId(stu));

              const cardNo = `SRHS-LIB-${session}-${String(
                getRoll(stu) || idx + 1
              ).padStart(3, '0')}`;

              return (
                <div
                  key={stu.id || idx}
                  className={`relative border border-dashed border-slate-400 p-0.5 rounded-lg break-inside-avoid w-fit h-fit ${
                    selectedIds.length > 0 && !selectedIds.includes(sid)
                      ? 'print:hidden'
                      : ''
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(sid)}
                    onChange={() => toggleSelect(sid)}
                    className="print:hidden absolute top-1 left-1 w-3.5 h-3.5 cursor-pointer z-10"
                  />
                  <div
                    className="border-2 border-[#002060] rounded-md p-2 bg-white flex flex-col justify-between items-center text-center overflow-hidden box-border"
                    style={
                      onlyQrMode ? {} : { width: '5.4cm', height: '8.4cm' }
                    }
                  >
                    {onlyQrMode ? (
                      <div className="w-fit h-fit inline-flex flex-col items-center justify-center text-center px-2 py-1.5 bg-white">
                        <div className="text-[7px] font-bold text-[#002060] uppercase leading-tight">
                          Digital Library Card
                        </div>
                        <div className="text-[6.5px] text-slate-600 mb-1 leading-tight">
                          Session: {session}
                        </div>

                        <QRCodeSVG
                          value={`https://senpararrhs.pages.dev/?sid=${sid}`}
                          size={72}
                        />

                        <div className="text-[6.5px] font-semibold text-slate-700 mt-1 leading-tight max-w-[85px] truncate">
                          {stu.name}
                        </div>
                      </div>
                    ) : (
                      <>
                        {/* ১. হেডার: লোগো ও স্কুলের নাম */}

                        <div className="w-full border-b border-slate-300 pb-1">
                          <div className="w-6 h-6 mx-auto bg-[#002060] text-white rounded-full flex items-center justify-center text-[9px] font-bold mb-0.5">
                            SR
                          </div>
                          <p className="text-[8.5px] font-extrabold text-[#002060] leading-tight">
                            SENPARA RADHARANI HIGH SCHOOL (H.S.)
                          </p>
                          <p className="text-[7px] text-slate-600 font-medium">
                            DIGITAL LIBRARY CARD • Session: {session}
                          </p>
                        </div>

                        {/* ২. স্টুডেন্টের ছবি */}
                        <div className="my-1">
                          {stu.photoUrl ? (
                            <img
                              src={stu.photoUrl}
                              alt="student"
                              loading="lazy"
                              className="w-14 h-16 object-cover object-top rounded border border-slate-400 mx-auto"
                            />
                          ) : (
                            <div className="w-14 h-16 bg-slate-100 rounded border border-slate-300 flex items-center justify-center text-[8px] text-slate-400 mx-auto">
                              Photo
                            </div>
                          )}
                        </div>

                        {/* ৩. স্টুডেন্টের তথ্য */}
                        <div className="w-full leading-tight">
                          <p className="text-[10px] font-bold text-[#002060] truncate">
                            {stu.name}
                          </p>
                          <p className="text-[8px] text-slate-700 font-medium">
                            Class: {stu.class} ({stu.section}) | Roll:{' '}
                            {getRoll(stu)}
                          </p>
                          <p className="text-[7.5px] font-mono text-slate-800">
                            ID: {sid}
                          </p>
                          <p className="text-[7.5px] font-semibold text-indigo-700">
                            Card No: {cardNo}
                          </p>
                        </div>

                        {/* ৪. QR কোড (লিংকসহ) */}
                        <div className="border border-slate-300 p-0.5 rounded bg-white my-1">
                          <QRCodeSVG
                            value={`https://senpararrhs.pages.dev/?sid=${sid}`}
                            size={60}
                          />
                        </div>

                        {/* ৫. নিচের স্বাক্ষর */}
                        <div className="w-full flex justify-between items-end pt-2 border-t border-slate-200 text-[6.5px] font-semibold text-slate-700">
                          <span>Librarian Sign</span>
                          <span>Headmaster Sign</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
