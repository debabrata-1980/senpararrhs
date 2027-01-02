import React, { useState, useEffect, useMemo } from 'react';
import {
  collection,
  doc,
  deleteDoc,
  onSnapshot,
  setDoc,
  getDoc,
} from 'firebase/firestore';
import {
  Users,
  Trophy,
  Trash2,
  Printer,
  CheckCircle2,
  AlertCircle,
  Search,
  Settings,
  X,
  Edit3,
  Plus,
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';

const DEFAULT_GROUPS = [
  'Under-12 Boys (V)',
  'Under-12 Girls (V)',
  'Under-14 Boys (VI-VII)',
  'Under-14 Girls (VI-VII)',
  'Under-17 Boys (VIII-X(NEW))',
  'Under-17 Girls (VIII-X(NEW))',
  'Under-19 Boys (X(OLD)-XII)',
  'Under-19 Girls (X(OLD)-XII)',
  'Ex-Students (Boys)',
  'Ex-Students (Girls)',
];

const DEFAULT_EVENTS = [
  '100m Race',
  '200m Race',
  '400m Race',
  'Long Jump',
  'High Jump',
  'Shot Put',
  'Musical Chair',
  'Slow Cycling',
];

const MAX_EVENTS_PER_STUDENT = 3;

// নিরাপদ Firestore Document ID তৈরির ফাংশন
const sanitizeId = (str) =>
  String(str || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_');

export default function SportsRegistration({
  db,
  appId,
  students = [],
  exStudents = [],
  selectedSession,
  onBack,
  isTeacherMode = false,
}) {
  // Teacher PIN সুরক্ষা
  const [pinVerified, setPinVerified] = useState(!isTeacherMode);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [teacherPin, setTeacherPin] = useState('2026');

  useEffect(() => {
    if (!db || !appId) return;
    const unsub = onSnapshot(
      doc(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        'sports_settings',
        'config'
      ),
      (snap) => {
        if (snap.exists() && snap.data().fieldPin) {
          setTeacherPin(String(snap.data().fieldPin));
        }
      },
      () => {}
    );
    return () => unsub();
  }, [db, appId]);

  // Firestore থেকে সেটিংসের পিন (fieldPin) লোড করা
  useEffect(() => {
    if (!db || !appId) return;
    const settingsCol = collection(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'sports_settings'
    ); // যদি কালেকশনের নাম অন্য হয় তবে সেটি বসাবেন
    const unsub = onSnapshot(settingsCol, (snap) => {
      snap.forEach((docSnap) => {
        const data = docSnap.data();
        if (data && data.fieldPin) {
          setTeacherPin(String(data.fieldPin));
        }
        if (docSnap.id === 'config' && data?.groupBibStarts) {
          setGroupBibStarts(data.groupBibStarts);
        }
      });
    });
    return () => unsub();
  }, [db, appId]);

  const [year, setYear] = useState(
    selectedSession
      ? String(selectedSession)
      : new Date().getFullYear().toString()
  );
  const [studentType, setStudentType] = useState('current'); // 'current' | 'ex'
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [selectedGender, setSelectedGender] = useState(''); // 'Boys' | 'Girls'
  const [selectedGroup, setSelectedGroup] = useState('');
  const [selectedEvents, setSelectedEvents] = useState([]);
  const [bibNo, setBibNo] = useState('');
  const [editingDocId, setEditingDocId] = useState(null);

  // সিঙ্গেল Edit Search মডাল
  const [showEditSearchModal, setShowEditSearchModal] = useState(false);
  const [editSearchQuery, setEditSearchQuery] = useState('');

  // ডায়নামিক গ্রুপ ও ইভেন্ট লিস্ট
  const [groups, setGroups] = useState(DEFAULT_GROUPS);
  const [events, setEvents] = useState(DEFAULT_EVENTS);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [newGroupInput, setNewGroupInput] = useState('');
  const [newEventInput, setNewEventInput] = useState('');

  // রেজিস্টার্ড তালিকা ও ফিল্টার
  const [registrations, setRegistrations] = useState([]);
  const [filterGroup, setFilterGroup] = useState('ALL');
  const [filterEvent, setFilterEvent] = useState('ALL');
  const [saving, setSaving] = useState(false);
  const [liveExStudents, setLiveExStudents] = useState([]);
  const [groupEventsMap, setGroupEventsMap] = useState({});
  const [sportsResults, setSportsResults] = useState([]);
  const [groupBibStarts, setGroupBibStarts] = useState({});
  const [printMode, setPrintMode] = useState('callsheet'); // 'callsheet' | 'bib'

  // গ্রুপ সিলেক্ট করলেই অটোমেটিক পরের বিব নম্বর (bibNo) বসানো
  useEffect(() => {
    if (editingDocId) return; // এডিট করার সময় পুরোনো বিব নম্বর বদলাবে না
    if (!selectedGroup) return;

    const startBib = Number(groupBibStarts?.[selectedGroup]) || 1;
    const groupBibs = registrations
      .filter((reg) => reg.group === selectedGroup && reg.bibNo)
      .map((reg) => Number(reg.bibNo))
      .filter((num) => !isNaN(num));

    const nextBib =
      groupBibs.length === 0
        ? startBib
        : Math.max(...groupBibs) < startBib
        ? startBib
        : Math.max(...groupBibs) + 1;

    setBibNo(String(nextBib));
  }, [selectedGroup, registrations, groupBibStarts, editingDocId]);

  useEffect(() => {
    if (selectedSession) {
      setYear(String(selectedSession));
    }
  }, [selectedSession]);

  // Firebase থেকে ডায়নামিক গ্রুপ ও ইভেন্ট লোড করা
  useEffect(() => {
    if (!db || !appId) return;
    const configRef = doc(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'sports_config',
      'lists'
    );
    getDoc(configRef)
      .then((snap) => {
        if (snap.exists()) {
          const data = snap.data();
          if (Array.isArray(data.groups) && data.groups.length > 0)
            setGroups(data.groups);
          if (Array.isArray(data.events) && data.events.length > 0)
            setEvents(data.events);
        }
      })
      .catch((err) => console.error('Config load error:', err));
  }, [db, appId]);

  // Firebase থেকে রেজিস্ট্রেশন তালিকা লাইভ লোড করা
  useEffect(() => {
    if (!db || !appId) return;
    const colRef = collection(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'sports_participants'
    );
    const unsub = onSnapshot(colRef, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setRegistrations(list);
    });
    return () => unsub();
  }, [db, appId]);

  // অ্যাডমিন প্যানেল থেকে গ্রুপ-ওয়াইজ খেলা লাইভ লোড করা
  useEffect(() => {
    if (!db || !appId) return;
    const unsub = onSnapshot(
      doc(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        'sports_settings',
        'groupEvents'
      ),
      (snap) => {
        if (snap.exists()) setGroupEventsMap(snap.data() || {});
      }
    );
    return () => unsub();
  }, [db, appId]);

  // ফিল্ড এন্ট্রির রেজাল্ট লাইভ লোড করা (সম্পন্ন খেলা অটো-লক করার জন্য)
  useEffect(() => {
    if (!db || !appId) return;
    const resRef = collection(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'sports_results'
    );
    const unsub = onSnapshot(resRef, (snap) => {
      setSportsResults(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, [db, appId]);

  // চেক করা: এই গ্রুপে এই খেলার রেজাল্ট হয়ে গেছে কি না
  const isEventLocked = (eventName) => {
    if (!selectedGroup) return false;
    return sportsResults.some(
      (r) =>
        String(r.year) === String(year) &&
        r.group === selectedGroup &&
        r.eventName === eventName &&
        Array.isArray(r.winners) &&
        r.winners.length > 0
    );
  };

  // সিলেক্ট করা গ্রুপের জন্য অনুমোদিত খেলার তালিকা
  const allowedEventsForGroup = useMemo(() => {
    if (!selectedGroup) return [];
    const mapped = groupEventsMap[selectedGroup];
    if (Array.isArray(mapped) && mapped.length > 0) return mapped;
    return events;
  }, [selectedGroup, groupEventsMap, events]);

  // Firebase থেকে Ex-Students তালিকা লাইভ লোড করা
  useEffect(() => {
    if (!db || !appId) return;
    const exRef = collection(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'exStudents'
    );
    const unsub = onSnapshot(exRef, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setLiveExStudents(list);
    });
    return () => unsub();
  }, [db, appId]);

  const saveConfigLists = async (updatedGroups, updatedEvents) => {
    setGroups(updatedGroups);
    setEvents(updatedEvents);
    try {
      const configRef = doc(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        'sports_config',
        'lists'
      );
      await setDoc(
        configRef,
        { groups: updatedGroups, events: updatedEvents },
        { merge: true }
      );
    } catch (err) {
      console.error(err);
      alert('সেটিংস সেভ করতে সমস্যা হয়েছে!');
    }
  };
  const fuzzyClean = (val) =>
    String(val || '')
      .toLowerCase()
      .replace(/\s+/g, '')
      .replace(/ph/g, 'f')
      .replace(/sh/g, 's')
      .replace(/ee/g, 'i')
      .replace(/oo/g, 'u')
      .replace(/aa/g, 'a')
      .replace(/(.)\1+/g, '$1');

  const isLooseMatch = (text, query) => {
    const q = fuzzyClean(query);
    if (!q) return true;
    return fuzzyClean(text).includes(q);
  };

  const normText = (val) =>
    String(val || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');

  const normDob = (val) => {
    const s = normText(val).replace(/\//g, '-');
    const parts = s.split('-');
    if (parts.length !== 3) return s;

    let [a, b, c] = parts;
    if (a.length === 4) {
      return `${c.padStart(2, '0')}-${b.padStart(2, '0')}-${a}`;
    }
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

    matches.sort((a, b) => Number(b.session || 0) - Number(a.session || 0));
    return matches[0];
  };

  const activeSourceList =
    studentType === 'current'
      ? students
      : exStudents.length > 0
      ? exStudents
      : liveExStudents;

  const getStudentRefId = (s) => {
    if (!s) return '';
    if (s.id) return String(s.id);
    const name = s.name || s.studentName || '';
    const roll = s.roll || s.rollNo || s.rollNumber || '';
    return `${name}_${roll}`;
  };

  const getStudentRoll = (s) => s?.roll || s?.rollNo || s?.rollNumber || '';

  // ক্লাস / ব্যাচ লিস্ট
  const classOptions = useMemo(() => {
    const vals = activeSourceList
      .map((s) =>
        studentType === 'current'
          ? s.class || s.studentClass
          : s.passingYear || s.batch || 'Ex-Student'
      )
      .filter(Boolean);
    return [...new Set(vals)].sort();
  }, [activeSourceList, studentType]);

  // সেকশন লিস্ট
  const sectionOptions = useMemo(() => {
    if (studentType !== 'current') return [];
    const vals = activeSourceList
      .filter(
        (s) =>
          !selectedClass ||
          String(s.class || s.studentClass) === String(selectedClass)
      )
      .map((s) => s.section || s.sec)
      .filter(Boolean);
    return [...new Set(vals)].sort();
  }, [activeSourceList, selectedClass, studentType]);

  // ফিল্টার করা ছাত্র তালিকা
  const filteredSourceStudents = useMemo(() => {
    return activeSourceList.filter((s) => {
      const cls =
        studentType === 'current'
          ? s.class || s.studentClass
          : s.passingYear || s.batch || 'Ex-Student';
      const sec = s.section || s.sec || '';
      const matchClass =
        !selectedClass || String(cls) === String(selectedClass);
      const matchSection =
        studentType !== 'current' ||
        !selectedSection ||
        String(sec).toLowerCase() === String(selectedSection).toLowerCase();
      const nameStr = String(s.name || s.studentName || '').toLowerCase();
      const rollStr = String(getStudentRoll(s)).toLowerCase();
      const q = searchTerm.toLowerCase().trim();
      const matchSearch =
        !q ||
        nameStr.includes(q) ||
        (/^\d+$/.test(q) ? rollStr === q : rollStr.includes(q));

      return matchClass && matchSection && matchSearch;
    });
  }, [
    activeSourceList,
    selectedClass,
    selectedSection,
    searchTerm,
    studentType,
  ]);
  // ১. রোল বা নাম লিখে সার্চ করলে যদি ১ জন পাওয়া যায়, তবে অটো-সিলেক্ট হবে
  useEffect(() => {
    if (searchTerm.trim() !== '' && filteredSourceStudents.length === 1) {
      setSelectedStudent(filteredSourceStudents[0]);
    }
  }, [searchTerm, filteredSourceStudents]);

  // ক্লাস ও Boys/Girls অনুযায়ী গ্রুপ অটো-সিলেক্ট করার ফাংশন
  const autoSelectGroup = (cls, type, gender, section = '') => {
    if (!gender) return '';
    if (type === 'ex') {
      const match = groups.find(
        (g) =>
          g.toLowerCase().includes('ex') &&
          g.toLowerCase().includes(gender.toLowerCase())
      );
      return match || '';
    }
    const c = String(cls || '')
      .trim()
      .toUpperCase();
    const gLower = gender.toLowerCase();
    const secUpper = String(section || '').toUpperCase();

    if (c === 'V' || c === '5') {
      return (
        groups.find(
          (g) => g.includes('12') && g.toLowerCase().includes(gLower)
        ) || ''
      );
    }
    if (['VI', 'VII', '6', '7'].includes(c)) {
      return (
        groups.find(
          (g) => g.includes('14') && g.toLowerCase().includes(gLower)
        ) || ''
      );
    }
    if (['VIII', 'IX', 'X', '8', '9', '10'].includes(c)) {
      // Class X এবং সেকশনে OLD থাকলে Under-19 সিলেক্ট হবে
      if ((c === 'X' || c === '10') && secUpper.includes('OLD')) {
        return (
          groups.find(
            (g) => g.includes('19') && g.toLowerCase().includes(gLower)
          ) || ''
        );
      }
      return (
        groups.find(
          (g) => g.includes('17') && g.toLowerCase().includes(gLower)
        ) || ''
      );
    }

    if (['XI', 'XII', '11', '12'].includes(c)) {
      return (
        groups.find(
          (g) =>
            (g.includes('HS') || g.includes('Open') || g.includes('19')) &&
            g.toLowerCase().includes(gLower)
        ) || ''
      );
    }
    return '';
  };

  // ছাত্র সিলেক্ট করলে তার আগের রেজিস্ট্রেশন অটো-লোড করা
  const handleSelectStudentFromDropdown = (student) => {
    setSelectedStudent(student);
    if (!student) {
      setEditingDocId(null);
      setSelectedEvents([]);
      setBibNo('');
      setSelectedGroup('');
      setSelectedGender('');
      return;
    }

    const sId = getStudentRefId(student);
    const existingReg = registrations.find(
      (r) => String(r.year) === String(year) && r.studentRefId === sId
    );

    if (existingReg) {
      setEditingDocId(existingReg.id);
      setSelectedGroup(existingReg.group || '');
      setBibNo(existingReg.bibNo || '');
      setSelectedEvents(
        Array.isArray(existingReg.events)
          ? existingReg.events
          : existingReg.event
          ? [existingReg.event]
          : []
      );
      if (existingReg.gender) {
        setSelectedGender(existingReg.gender);
      } else if (existingReg.group?.toLowerCase().includes('girls')) {
        setSelectedGender('Girls');
      } else if (existingReg.group?.toLowerCase().includes('boys')) {
        setSelectedGender('Boys');
      }
    } else {
      setEditingDocId(null);
      setSelectedEvents([]);
      setBibNo('');
      if (selectedGender) {
        const cls =
          studentType === 'current'
            ? student.class || student.studentClass
            : '';
        setSelectedGroup(autoSelectGroup(cls, studentType, selectedGender));
      } else {
        setSelectedGroup('');
      }
    }
  };
  const handleDeleteEntry = async () => {
    if (!editingDocId) return;
    const ok = window.confirm(
      'আপনি কি নিশ্চিত যে এই ছাত্র/ছাত্রীর নামটি তালিকা থেকে পুরোপুরি মুছে ফেলতে চান?'
    );
    if (!ok) return;

    try {
      await deleteDoc(
        doc(
          db,
          'artifacts',
          appId,
          'public',
          'data',
          'sports_participants',
          editingDocId
        )
      );
      alert('সফলভাবে মুছে ফেলা হয়েছে।');
      resetForm();
    } catch (err) {
      console.error(err);
      alert('মুছে ফেলতে সমস্যা হয়েছে: ' + (err?.message || err));
    }
  };

  // যেকোনো রেজিস্টার্ড এন্ট্রি ফর্মে Edit করার জন্য লোড করা
  const loadRegistrationIntoForm = (reg) => {
    setStudentType(reg.studentType || 'current');
    setEditingDocId(reg.id);
    setSelectedGroup(reg.group || '');
    setBibNo(reg.bibNo || '');
    setSelectedEvents(
      Array.isArray(reg.events) ? reg.events : reg.event ? [reg.event] : []
    );
    if (reg.gender) {
      setSelectedGender(reg.gender);
    } else if (reg.group?.toLowerCase().includes('girls')) {
      setSelectedGender('Girls');
    } else if (reg.group?.toLowerCase().includes('boys')) {
      setSelectedGender('Boys');
    }

    const sourceList =
      reg.studentType === 'ex'
        ? exStudents.length > 0
          ? exStudents
          : liveExStudents
        : students;
    const foundStudent = sourceList.find(
      (s) => getStudentRefId(s) === reg.studentRefId
    );

    setSelectedStudent(
      foundStudent || {
        id: reg.studentRefId,
        name: reg.studentName,
        class: reg.studentClass,
        section: reg.section,
        roll: reg.roll,
      }
    );
    if (reg.studentType === 'current') {
      setSelectedClass(reg.studentClass || '');
      setSelectedSection(reg.section || '');
    }
    setShowEditSearchModal(false);
    setEditSearchQuery('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGenderChange = (gender) => {
    setSelectedGender(gender);
    if (selectedStudent) {
      const cls =
        studentType === 'current'
          ? selectedStudent.class || selectedStudent.studentClass
          : '';
      const sec =
        studentType === 'current'
          ? selectedStudent.section ||
            selectedStudent.sec ||
            selectedSection ||
            ''
          : '';
      const suggested = autoSelectGroup(cls, studentType, gender, sec);

      if (suggested) setSelectedGroup(suggested);
    }
  };

  const toggleEvent = (ev) => {
    if (selectedEvents.includes(ev)) {
      setSelectedEvents((prev) => prev.filter((item) => item !== ev));
      return;
    }
    if (selectedEvents.length >= MAX_EVENTS_PER_STUDENT) {
      alert(
        `একজন ছাত্র/ছাত্রী সর্বোচ্চ ${MAX_EVENTS_PER_STUDENT}টি ইভেন্টে অংশগ্রহণ করতে পারবে!`
      );
      return;
    }
    setSelectedEvents((prev) => [...prev, ev]);
  };

  // ইউনিক ডকুমেন্ট ID ব্যবহার করে সেভ / আপডেট (কোনো ডুপ্লিকেট হবে না)
  const handleRegister = async (e) => {
    e.preventDefault();
    if (!selectedStudent) {
      return alert('অনুগ্রহ করে একজন ছাত্র/ছাত্রী নির্বাচন করুন।');
    }
    if (!selectedGroup) {
      return alert('অনুগ্রহ করে গ্রুপ নির্বাচন করুন।');
    }
    if (selectedEvents.length === 0) {
      return alert('কমপক্ষে ১টি ইভেন্ট নির্বাচন করুন।');
    }
    if (studentType === 'current' && !String(bibNo || '').trim()) {
      return alert(
        'বর্তমান ছাত্র/ছাত্রীর ক্ষেত্রে চেস্ট/বিব নম্বর দেওয়া বাধ্যতামূলক!'
      );
    }

    if (selectedEvents.length > MAX_EVENTS_PER_STUDENT) {
      return alert(
        `একজন ছাত্র/ছাত্রী সর্বোচ্চ ${MAX_EVENTS_PER_STUDENT}টি ইভেন্টে অংশগ্রহণ করতে পারবে!`
      );
    }
    // ১. ছাত্রটি আগে থেকেই এই সেশনে এন্ট্রি করা আছে কি না তা চেক করা (নতুন এন্ট্রির ক্ষেত্রে)
    const sIdCheck = getStudentRefId(selectedStudent);
    if (!editingDocId) {
      const existingEntry = registrations.find(
        (r) => String(r.year) === String(year) && r.studentRefId === sIdCheck
      );

      if (existingEntry) {
        return alert(
          `সতর্কতা: "${
            existingEntry.studentName || selectedStudent.name
          }" আগে থেকেই বিব নম্বর ${
            existingEntry.bibNo
          } নিয়ে এন্ট্রি করা আছে! পরিবর্তন করতে হলে "এন্ট্রি খুঁজুন / Edit করুন" বাটন ব্যবহার করুন।`
        );
      }
    }

    // ২. একই বিব নম্বর অন্য কোনো ছাত্রের জন্য আগেই ব্যবহৃত হয়েছে কি না তা চেক করা
    if (String(bibNo || '').trim()) {
      const duplicateBib = registrations.find(
        (r) =>
          String(r.year) === String(year) &&
          String(r.bibNo || '').trim() === String(bibNo || '').trim() &&
          r.id !== editingDocId
      );

      if (duplicateBib) {
        return alert(
          `সতর্কতা: বিব নম্বর ${bibNo} আগে থেকেই "${
            duplicateBib.studentName || 'অন্য একজনের'
          }" (${duplicateBib.className || ''}-${
            duplicateBib.section || ''
          }, Roll: ${duplicateBib.roll || ''})-এর জন্য ব্যবহার করা হয়েছে!`
        );
      }
    }

    setSaving(true);
    try {
      const sId = getStudentRefId(selectedStudent);
      const docId = editingDocId || `${sanitizeId(year)}_${sanitizeId(sId)}`;
      const docRef = doc(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        'sports_participants',
        docId
      );

      await setDoc(
        docRef,
        {
          year: String(year),
          studentRefId: sId,
          studentType,
          studentName:
            selectedStudent.name || selectedStudent.studentName || '',
          studentClass:
            studentType === 'current'
              ? selectedStudent.class || selectedStudent.studentClass || ''
              : `Ex (${
                  selectedStudent.passingYear ||
                  selectedStudent.batch ||
                  'Alumni'
                })`,
          section:
            studentType === 'current'
              ? selectedStudent.section || selectedStudent.sec || ''
              : '',
          roll: getStudentRoll(selectedStudent),
          gender:
            selectedGender ||
            (selectedGroup.toLowerCase().includes('girls') ? 'Girls' : 'Boys'),
          group: selectedGroup,
          events: selectedEvents,
          bibNo: bibNo.trim() || '',
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );

      alert(
        editingDocId
          ? 'এন্ট্রি সফলভাবে আপডেট হয়েছে!'
          : 'নাম সফলভাবে এন্ট্রি হয়েছে!'
      );
      setSelectedStudent(null);
      setEditingDocId(null);
      setSelectedEvents([]);
      setBibNo('');
      setSearchTerm('');
      setSelectedGender('');
      setSelectedSection('');
      setSelectedGroup('');
    } catch (err) {
      console.error(err);
      alert('সেভ করতে সমস্যা হয়েছে!');
    } finally {
      setSaving(false);
    }
  };
  const resetForm = () => {
    setEditingDocId(null);
    setSelectedStudent(null); // <-- এই লাইনটি ড্রপডাউনকে একদম ফাঁকা করে দেবে
    setSelectedGroup('');
    setBibNo('');
    setSelectedEvents([]);
    setSearchTerm('');
    setSelectedGender('');
  };

  const handleDeleteReg = async (item) => {
    if (!window.confirm(`"${item.studentName}"-এর এন্ট্রিটি ডিলিট করতে চান?`))
      return;
    try {
      await deleteDoc(
        doc(
          db,
          'artifacts',
          appId,
          'public',
          'data',
          'sports_participants',
          item.id
        )
      );
    } catch (err) {
      console.error(err);
      alert('ডিলিট করতে সমস্যা হয়েছে!');
    }
  };
  const handlePrintBibCards = () => {
    if (!displayList || displayList.length === 0) {
      alert('প্রিন্ট করার জন্য কোনো ছাত্র/ছাত্রী পাওয়া যায়নি!');
      return;
    }

    const origin = window.location.origin;
    const cardsHtml = displayList
      .map((item, idx) => {
        const bibVal = String(item.bibNo || '-');
        const bibSize = bibVal.length >= 3 ? '230px' : '320px';

        const qrUrl = `${origin}/?bib=${encodeURIComponent(
          bibVal
        )}&year=${encodeURIComponent(year)}`;

        const qrImg = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
          qrUrl
        )}`;
        const eventList = Array.isArray(item.events)
          ? item.events.join(', ')
          : item.event || '-';
        const pageBreak =
          (idx + 1) % 2 === 0 ? 'page-break-after: always;' : '';

        return `
          <div class="card" style="${pageBreak}">
            <div class="header">
              <div class="school">Senpara Radharani High School (H.S.)</div>
              <div class="sub">Annual Sports ${year} • Participant Bib Card</div>
            </div>
            <div class="middle">
              <div class="bib-box">
                <div class="bib-label">Bib No.</div>
               <div class="bib-num" style="font-size: ${bibSize};">${bibVal}</div>


              </div>
              <div class="qr-box">
                <img src="${qrImg}" alt="QR" />
                <div>Scan for Entry</div>
              </div>
            </div>
            <div class="footer">
              <div class="row">
                <span class="name">${item.studentName || ''}</span>
                <span class="meta">Class: ${item.studentClass || '-'}${
          item.section ? ` (${item.section})` : ''
        } | Roll: ${item.roll || '-'}</span>
              </div>
              <div class="row2">
                <span><strong>Group:</strong> ${item.group || '-'}</span>
                <span><strong>Events:</strong> ${eventList}</span>
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    const printWin = window.open('', '_blank', 'width=900,height=700');
    if (!printWin) {
      alert('পপ-আপ ব্লক করা আছে। দয়া করে ব্রাউজারে Pop-up allow করুন।');
      return;
    }

    printWin.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Bib Cards - ${year}</title>
          <style>
            @page { size: A4 portrait; margin: 10mm; }
            body { font-family: Arial, sans-serif; margin: 0; padding: 0; background: #fff; }
            .card {
              width: 100%;
              height: 128mm;
              border: 3px solid #0f172a;
              border-radius: 14px;
              padding: 18px 22px;
              box-sizing: border-box;
              display: flex;
              flex-direction: column;
              justify-content: space-between;
              margin-bottom: 10mm;
              page-break-inside: avoid;
            }
            .header { text-align: center; border-bottom: 2px solid #94a3b8; padding-bottom: 8px; }
            .school { font-size: 20px; font-weight: 900; text-transform: uppercase; color: #0f172a; }
            .sub { font-size: 13px; font-weight: 700; color: #475569; margin-top: 2px; }
        
.middle {
  position: relative;
  display: flex !important;
  flex-direction: row !important;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
  flex: 1;
  width: 100%;
  overflow: hidden;
  padding: 0;
}
.bib-box {
  position: relative;
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}
.bib-label {
  position: absolute;
  top: 4px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 13px;
  font-weight: 800;
  text-transform: uppercase;
  color: #64748b;
  letter-spacing: 2px;
  margin: 0;
  white-space: nowrap;
}
.bib-num {
  font-weight: 900;
  line-height: 0.72;
  color: #0f172a;
  margin: 0;
  padding-top: 12px;
}
.qr-box {
  flex: 0 0 145px;
  text-align: center;
  border: 2px solid #cbd5e1;
  border-radius: 10px;
  padding: 8px;
  background: #fff;
}
.qr-box img {
  width: 125px;
  height: 125px;
  display: block;
  margin: 0 auto;
}
.qr-box div {
  font-size: 10px;
  font-weight: 700;
  color: #334155;
  margin-top: 4px;
}

            .footer { border-top: 2px solid #94a3b8; padding-top: 10px; color: #0f172a; }
            .row { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 4px; }
            .name { font-size: 20px; font-weight: 900; text-transform: uppercase; }
            .meta { font-size: 15px; font-weight: 700; }
            .row2 { display: flex; justify-content: space-between; font-size: 13px; font-weight: 600; }
          </style>
        </head>
        <body>
          ${cardsHtml}
          <script>
            window.onload = function() {
              setTimeout(function() { window.print(); }, 500);
            };
          </script>
        </body>
      </html>
    `);
    printWin.document.close();
  };

  // এন্ট্রি সার্চ করে Edit করার রেজাল্ট লিস্ট
  const editSearchResults = useMemo(() => {
    const q = editSearchQuery.toLowerCase().trim();
    const currentYearRegs = registrations.filter(
      (r) => String(r.year) === String(year)
    );
    if (!q) return currentYearRegs.slice(0, 15);
    return currentYearRegs.filter((r) => {
      const nameMatch = String(r.studentName || '')
        .toLowerCase()
        .includes(q);
      const bibMatch = String(r.bibNo || '')
        .toLowerCase()
        .includes(q);
      const rollMatch =
        String(r.roll || '').toLowerCase() === q ||
        String(r.roll || '')
          .toLowerCase()
          .includes(q);
      return nameMatch || bibMatch || rollMatch;
    });
  }, [registrations, year, editSearchQuery]);

  const displayList = useMemo(() => {
    return registrations
      .filter((r) => String(r.year) === String(year))
      .filter((r) => filterGroup === 'ALL' || r.group === filterGroup)
      .filter((r) => {
        if (filterEvent === 'ALL') return true;
        const evList = Array.isArray(r.events) ? r.events : [];
        return evList.includes(filterEvent);
      })
      .sort((a, b) => {
        if (a.group !== b.group)
          return (a.group || '').localeCompare(b.group || '');
        return (a.studentName || '').localeCompare(b.studentName || '');
      });
  }, [registrations, year, filterGroup, filterEvent]);

  if (isTeacherMode && !pinVerified) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 max-w-sm w-full p-6 text-center">
          <div className="w-12 h-12 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center mx-auto mb-3 font-bold text-xl">
            🔒
          </div>
          <h2 className="text-lg font-bold text-slate-800">
            Teacher Sports Registration
          </h2>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            ক্লাসে ছাত্র-ছাত্রীদের নাম এন্ট্রি করতে পিন নম্বর দিন
          </p>
          <input
            type="password"
            inputMode="numeric"
            placeholder="Enter Teacher PIN"
            value={pinInput}
            onChange={(e) => {
              setPinInput(e.target.value);
              setPinError('');
            }}
            className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-center text-lg tracking-widest outline-none focus:ring-2 focus:ring-orange-500 mb-3"
          />
          {pinError && <p className="text-xs text-red-600 mb-3">{pinError}</p>}
          <button
            type="button"
            onClick={() => {
              if (pinInput.trim() === teacherPin) {
                setPinVerified(true);
              } else {
                setPinError('ভুল পিন নম্বর! আবার চেষ্টা করুন।');
              }
            }}
            className="w-full py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl text-sm cursor-pointer"
          >
            প্রবেশ করুন (Enter)
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-5 pt-1 pb-4 bg-slate-50 min-h-screen print:min-h-0 print:bg-white print:p-0">
      {/* হেডার ব্যানার */}
      <div className="print:hidden bg-orange-600 text-white rounded-2xl px-4 py-2 mb-3 flex flex-wrap items-center justify-between gap-2 shadow-md">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="px-3 py-1.5 bg-white/15 hover:bg-white/25 text-white border border-white/25 rounded-lg text-xs font-semibold cursor-pointer"
            >
              ← Back
            </button>
          )}
          <div className="w-9 h-9 rounded-xl bg-white/20 border border-white/30 flex items-center justify-center">
            <Users className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-extrabold text-base sm:text-lg leading-tight tracking-wide">
              Sports Registration & Call-Sheet
            </h1>
            <p className="text-[11px] sm:text-xs text-orange-100 leading-tight mt-0.5">
              বর্তমান ও প্রাক্তন ছাত্র (সর্বোচ্চ ৩টি ইভেন্ট) • সেশন: {year}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowEditSearchModal(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white text-orange-700 hover:bg-orange-50 rounded-xl text-xs font-bold shadow-sm cursor-pointer"
          >
            <Search className="w-4 h-4" />
            এন্ট্রি খুঁজুন / Edit করুন
          </button>
          {!isTeacherMode && (
            <>
              <button
                type="button"
                onClick={() => setShowConfigModal(true)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white/15 hover:bg-white/25 text-white border border-white/25 rounded-lg text-xs font-semibold cursor-pointer"
              >
                <Settings className="w-4 h-4" />
                Manage Groups / Events
              </button>
              <button
                type="button"
                onClick={() => {
                  const shareUrl = `${window.location.origin}/?mode=sports_reg`;
                  const msg = `সেনপাড়া রাধারানী হাই স্কুল - Sports Registration Link:\n${shareUrl}`;
                  window.open(
                    `https://wa.me/?text=${encodeURIComponent(msg)}`,
                    '_blank'
                  );
                }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white border border-white/25 rounded-lg text-xs font-semibold transition cursor-pointer shrink-0"
              >
                Share on WhatsApp
              </button>
            </>
          )}
        </div>
      </div>

      {/* ১. নাম এন্ট্রি ফর্ম */}
      <form
        onSubmit={handleRegister}
        className="print:hidden bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-slate-200 mb-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
          <h2 className="font-bold text-slate-800 flex items-center gap-2 text-sm sm:text-base">
            <Trophy className="w-4 h-4 text-orange-600" />
            {editingDocId
              ? '১. অংশগ্রহণকারীর তথ্য সংশোধন (Edit Mode)'
              : '১. অংশগ্রহণকারীর নাম এন্ট্রি'}
          </h2>
          <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
            <button
              type="button"
              onClick={() => {
                setStudentType('current');
                handleSelectStudentFromDropdown(null);
                setSelectedClass('');
                setSelectedSection('');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                studentType === 'current'
                  ? 'bg-orange-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-200'
              }`}
            >
              Current Student
            </button>
            <button
              type="button"
              onClick={() => {
                setStudentType('ex');
                handleSelectStudentFromDropdown(null);
                setSelectedClass('');
                setSelectedSection('');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                studentType === 'ex'
                  ? 'bg-orange-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-200'
              }`}
            >
              Ex-Student
            </button>
          </div>
        </div>
        {/* বছর, ক্লাস, সেকশন এবং সার্চ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              সাল (Year)
            </label>
            <input
              type="text"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-orange-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {studentType === 'current'
                ? 'শ্রেণি (Class)'
                : 'পাসের সাল / ব্যাচ'}
            </label>
            <select
              value={selectedClass}
              onChange={(e) => {
                setSelectedClass(e.target.value);
                setSelectedSection('');
                setSearchTerm('');
                setSelectedStudent(null);
                setSelectedGender('');
                setSelectedGroup('');
                setBibNo('');
                setSelectedEvents([]);
              }}
              className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-orange-500 outline-none bg-white"
            >
              <option value="">-- শ্রেণি নির্বাচন করুন --</option>
              {classOptions.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>
          {studentType === 'current' && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                সেকশন (Section)
              </label>
              <select
                value={selectedSection}
                onChange={(e) => {
                  setSelectedSection(e.target.value);
                  setSearchTerm('');
                  setSelectedStudent(null);
                  setSelectedGender('');
                  setSelectedGroup('');
                  setBibNo('');
                  setSelectedEvents([]);
                }}
                disabled={!selectedClass}
                className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-orange-500 outline-none bg-white disabled:bg-slate-100 disabled:cursor-not-allowed"
              >
                <option value="">-- সেকশন নির্বাচন করুন --</option>

                {sectionOptions.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              নাম বা রোল দিয়ে খুঁজুন
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search student..."
                value={searchTerm}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchTerm(val); // আপনার ফাইলে যে set... নামটি আছে সেটিই রাখবেন

                  // সার্চ বক্স খালি করলে বা বদলালে আগের সিলেক্ট করা ছাত্র ও নিচের সব ফিল্ড রিসেট হবে
                  if (!val.trim()) {
                    setSelectedStudent(null); // বা '' (আপনার স্টেটে যা দেওয়া আছে)
                    setSelectedGender('');
                    setSelectedGroup('');
                    setBibNo('');
                    setSelectedEvents([]); // ইভেন্ট সিলেক্ট করা থাকলে সেটিও ক্লিয়ার হবে
                  }
                }}
                disabled={
                  studentType === 'current'
                    ? !selectedClass || !selectedSection
                    : !selectedClass
                }
                className="w-full pl-9 pr-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-orange-500 outline-none disabled:bg-slate-100 disabled:cursor-not-allowed"
              />
            </div>
          </div>
        </div>
        {/* ছাত্র নির্বাচন ড্রপডাউন */}
        {!editingDocId && (
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              ছাত্র/ছাত্রী নির্বাচন করুন ({filteredSourceStudents.length} জন
              পাওয়া গেছে)
            </label>
            <select
              value={
                selectedStudent
                  ? filteredSourceStudents.findIndex(
                      (s) =>
                        getStudentRefId(s) === getStudentRefId(selectedStudent)
                    )
                  : ''
              }
              onChange={(e) => {
                const idx = e.target.value;
                handleSelectStudentFromDropdown(
                  idx !== '' ? filteredSourceStudents[Number(idx)] : null
                );
              }}
              disabled={
                studentType === 'current'
                  ? !selectedClass || !selectedSection
                  : !selectedClass
              }
              className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-orange-500 outline-none bg-white disabled:bg-slate-100 disabled:cursor-not-allowed"
            >
              <option value="">-- তালিকা থেকে নির্বাচন করুন --</option>

              {filteredSourceStudents.slice(0, 30).map((s, idx) => (
                <option key={s.id || idx} value={idx}>
                  {s.name || s.studentName} |{' '}
                  {studentType === 'current'
                    ? `Class: ${s.class || s.studentClass || '-'}${
                        s.section || s.sec ? `, Sec: ${s.section || s.sec}` : ''
                      }, Roll: ${getStudentRoll(s) || '-'}`
                    : (() => {
                        const matched = findCurrentStudent(s);
                        const statusText = matched
                          ? `${matched.studentClass || ''}${
                              matched.section ? ` - ${matched.section}` : ''
                            }${matched.session ? ` (${matched.session})` : ''}`
                          : s.passingYear || s.batch || 'Ex-Student';
                        return ` | Status: ${statusText} | পিতা: ${
                          s.fatherName || s.fathersName || s.guardianName || '-'
                        }`;
                      })()}
                </option>
              ))}
            </select>
            {filteredSourceStudents.length > 30 && (
              <p className="text-[11px] text-amber-700 mt-1">
                ৩০ জনের বেশি পাওয়া গেছে। নির্দিষ্ট ছাত্রকে পেতে নামের আরও কিছু
                অক্ষর বা বাবার নাম লিখুন।
              </p>
            )}
          </div>
        )}
        {/* Edit Mode সতর্কতা */}
        {editingDocId && (
          <div className="flex items-start justify-between gap-2 bg-amber-50 border border-amber-200 text-amber-800 px-3 py-2 rounded-xl text-xs">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong>
                  {selectedStudent?.name || selectedStudent?.studentName}
                </strong>{' '}
                ইতিমধ্যেই এন্ট্রি করা আছে। নিচে কোনো পরিবর্তন করে{' '}
                <strong>"আপডেট করুন"</strong> বাটনে ক্লিক করলে আগের রেকর্ডটিই
                আপডেট হবে (ডুপ্লিকেট হবে না)।
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {/* বাতিল করুন বাটন */}
              <button
                type="button"
                onClick={resetForm}
                className="px-3 py-1.5 rounded-lg bg-green-500 hover:bg-green-700 border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-semibold shadow-sm transition cursor-pointer"
              >
                বাতিল করুন
              </button>

              {/* মুছে ফেলুন (Delete) বাটন */}
              <button
                type="button"
                onClick={handleDeleteEntry}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-sm transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                মুছে ফেলুন
              </button>
            </div>
          </div>
        )}
        {/* Boys/Girls, গ্রুপ এবং বিব নম্বর */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              লিঙ্গ (Boys / Girls)
            </label>
            <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
              <button
                type="button"
                disabled={!selectedStudent}
                onClick={() => handleGenderChange('Boys')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  selectedGender === 'Boys'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                Boys (ছেলে)
              </button>

              <button
                type="button"
                disabled={!selectedStudent}
                onClick={() => handleGenderChange('Girls')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  selectedGender === 'Girls'
                    ? 'bg-pink-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                Girls (মেয়ে)
              </button>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              গ্রুপ / বিভাগ (Group)
            </label>
            <select
              value={selectedGroup}
              onChange={(e) => setSelectedGroup(e.target.value)}
              disabled={true}
              className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-orange-500 outline-none bg-white disabled:bg-slate-100 disabled:cursor-not-allowed"
            >
              <option value="">-- গ্রুপ নির্বাচন করুন --</option>
              {groups.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              চেস্ট / বিব নম্বর <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="যেমন: 101"
              value={bibNo}
              readOnly
              onChange={(e) => setBibNo(e.target.value)}
              disabled={!selectedStudent || !selectedGender || !selectedGroup}
              className="w-full px-3 py-2 border rounded-xl text-sm bg-slate-100 text-slate-600 font-semibold cursor-not-allowed outline-none"
            />
          </div>
        </div>
        {/* ইভেন্ট চেকবক্স (গ্রুপ-ওয়াইজ + অটো-লক) */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-2">
            ইভেন্ট নির্বাচন করুন (নির্বাচিত: {selectedEvents.length} /{' '}
            {MAX_EVENTS_PER_STUDENT})
          </label>
          {!selectedGroup ? (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
              প্রথমে ওপরের ড্রপডাউন থেকে <strong>গ্রুপ / বিভাগ</strong> নির্বাচন
              করুন।
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {allowedEventsForGroup.map((ev) => {
                const isChecked = selectedEvents.includes(ev);
                const locked = isEventLocked(ev);
                const limitReached =
                  !isChecked && selectedEvents.length >= MAX_EVENTS_PER_STUDENT;
                const isDisabled = locked || limitReached;

                return (
                  <label
                    key={ev}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium transition ${
                      locked
                        ? 'bg-red-50/70 border-red-200 text-red-400 cursor-not-allowed'
                        : isChecked
                        ? 'bg-orange-50 border-orange-500 text-orange-800 cursor-pointer'
                        : limitReached
                        ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer'
                    }`}
                  >
                    <input
                      type="checkbox"
                      disabled={isDisabled}
                      checked={isChecked}
                      onChange={() => toggleEvent(ev)}
                      className="accent-orange-600"
                    />
                    <span className="truncate">{ev}</span>
                    {locked && (
                      <span className="ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-700 shrink-0">
                        Locked
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full sm:w-auto px-6 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-sm font-bold shadow-sm transition cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4" />
          {saving
            ? 'সেভ হচ্ছে...'
            : editingDocId
            ? 'আপডেট করুন (Update Entry)'
            : 'নাম এন্ট্রি করুন'}
        </button>
      </form>

      {/* ২. সর্টিং ও টিচারদের প্রিন্টেবল কল-শিট */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-slate-200 print:border-0 print:shadow-none print:p-0">
        <div className="print:hidden flex flex-wrap items-center justify-between gap-3 mb-4 border-b pb-3">
          <h2 className="font-bold text-slate-800 text-sm sm:text-base">
            ২. মাঠের তালিকা (Sorting & Print Sheet) — মোট {displayList.length}{' '}
            জন
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filterGroup}
              onChange={(e) => setFilterGroup(e.target.value)}
              className="px-3 py-1.5 border rounded-lg text-xs bg-white outline-none"
            >
              <option value="ALL">সব গ্রুপ</option>
              {groups.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            <select
              value={filterEvent}
              onChange={(e) => setFilterEvent(e.target.value)}
              className="px-3 py-1.5 border rounded-lg text-xs bg-white outline-none"
            >
              <option value="ALL">সব ইভেন্ট</option>
              {events.map((ev) => (
                <option key={ev} value={ev}>
                  {ev}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                setPrintMode('callsheet');
                setTimeout(() => window.print(), 100);
              }}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0F294A] hover:bg-slate-800 text-white rounded-lg text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print Call-Sheet
            </button>
            <button
              type="button"
              onClick={handlePrintBibCards}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print Bib Cards (QR)
            </button>
          </div>
        </div>

        {/* প্রিন্ট হেডার */}
        <div className={printMode === 'bib' ? 'hidden print:hidden' : ''}>
          <div className="hidden print:block text-center mb-4 border-b pb-2">
            <h1 className="text-lg font-bold text-black">
              SENPARA RADHARANI HIGH SCHOOL (H.S.)
            </h1>
            <p className="text-sm font-semibold">
              Annual Sports {year} — Field Call-Sheet
            </p>
            <p className="text-xs mt-1">
              Group:{' '}
              <strong>
                {filterGroup === 'ALL' ? 'All Groups' : filterGroup}
              </strong>{' '}
              | Event:{' '}
              <strong>
                {filterEvent === 'ALL' ? 'All Events' : filterEvent}
              </strong>
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-100 print:bg-slate-200 text-slate-700 text-left">
                  <th className="border border-slate-300 px-2 py-2 text-center w-10">
                    Sl
                  </th>
                  <th className="border border-slate-300 px-2 py-2 w-16 text-center">
                    Bib No.
                  </th>
                  <th className="border border-slate-300 px-2 py-2">
                    ছাত্র/ছাত্রীর নাম
                  </th>
                  <th className="border border-slate-300 px-2 py-2">
                    Class / Sec / Roll
                  </th>
                  {filterGroup === 'ALL' && (
                    <th className="border border-slate-300 px-2 py-2">গ্রুপ</th>
                  )}

                  <th className="border border-slate-300 px-2 py-2">
                    {filterEvent === 'ALL' ? 'ইভেন্টসমূহ' : 'নির্বাচিত ইভেন্ট'}
                  </th>

                  <th className="hidden print:table-cell border border-slate-300 px-2 py-2 w-24 text-center">
                    Position / Mark
                  </th>
                  {!isTeacherMode && (
                    <th className="print:hidden border border-slate-300 px-2 py-2 w-24 text-center">
                      Action
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {displayList.length === 0 ? (
                  <tr>
                    <td
                      colSpan={!isTeacherMode ? 7 : 6}
                      className="border border-slate-300 px-4 py-6 text-center text-slate-400"
                    >
                      কোনো অংশগ্রহণকারী পাওয়া যায়নি।
                    </td>
                  </tr>
                ) : (
                  displayList.map((item, index) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="border border-slate-300 px-2 py-2 text-center">
                        {index + 1}
                      </td>
                      <td className="border border-slate-300 px-2 py-2 text-center font-semibold">
                        {item.bibNo || '-'}
                      </td>
                      <td className="border border-slate-300 px-2 py-2 font-medium">
                        {item.studentName}
                        {item.studentType === 'ex' && (
                          <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 print:border print:border-slate-400">
                            Ex
                          </span>
                        )}
                      </td>
                      <td className="border border-slate-300 px-2 py-2">
                        {item.studentClass}
                        {item.section ? ` - ${item.section}` : ''}
                        {item.roll ? ` (Roll: ${item.roll})` : ''}
                      </td>
                      {filterGroup === 'ALL' && (
                        <td className="border border-slate-300 px-2 py-2">
                          {item.group}
                        </td>
                      )}

                      <td className="border border-slate-300 px-2 py-2 font-medium">
                        {filterEvent === 'ALL'
                          ? Array.isArray(item.events)
                            ? item.events.join(', ')
                            : ''
                          : filterEvent}
                      </td>

                      <td className="hidden print:table-cell border border-slate-300 px-2 py-4"></td>
                      {!isTeacherMode && (
                        <td className="print:hidden border border-slate-300 px-2 py-2 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => loadRegistrationIntoForm(item)}
                              className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg cursor-pointer"
                              title="Edit Entry"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteReg(item)}
                              className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                              title="Delete Entry"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* বিব কার্ড প্রিন্ট লেআউট (বড় বিব নম্বর + QR কোড + পূর্ণ তথ্য) */}
      {printMode === 'bib' && (
        <div className="w-full">
          <div className="flex flex-col gap-4">
            {displayList.map((item) => {
              const bibVal = item.bibNo || '';
              const qrUrl = `${
                window.location.origin
              }/?bib=${encodeURIComponent(bibVal)}`;
              const eventList = Array.isArray(item.events)
                ? item.events.join(', ')
                : item.event || '';

              return (
                <div
                  key={item.id}
                  style={{
                    pageBreakInside: 'avoid',
                    breakInside: 'avoid',
                    pageBreakAfter: (idx + 1) % 2 === 0 ? 'always' : 'auto',
                    breakAfter: (idx + 1) % 2 === 0 ? 'page' : 'auto',
                  }}
                  className="w-full h-[127mm] border-[3px] border-slate-900 rounded-2xl p-6 bg-white flex flex-col justify-between box-border"
                >
                  {/* স্কুলের নাম */}
                  <div className="text-center border-b-2 border-slate-400 pb-2">
                    <div className="text-xl font-black uppercase tracking-wide text-slate-900">
                      Senpara Radharani High School (H.S.)
                    </div>
                    <div className="text-sm font-bold text-slate-600">
                      Annual Sports {year} • Participant Bib Card
                    </div>
                  </div>

                  {/* মাঝখানের বিশাল বিব নম্বর + QR কোড */}
                  <div className="flex items-center justify-between gap-6 my-auto">
                    <div className="flex-1 text-center">
                      <div className="text-base font-extrabold uppercase tracking-widest text-slate-500">
                        Bib No.
                      </div>
                      <div className="text-[130px] font-black text-slate-900 leading-none tracking-tight">
                        {bibVal || '-'}
                      </div>
                    </div>
                    <div className="flex flex-col items-center border-2 border-slate-300 rounded-xl p-2 bg-white shrink-0">
                      <QRCodeCanvas value={qrUrl} size={115} level="M" />
                      <span className="text-[10px] font-bold text-slate-700 mt-1">
                        Scan for Entry
                      </span>
                    </div>
                  </div>

                  {/* ছাত্রের তথ্য: নাম, ক্লাস, সেকশন, রোল, গ্রুপ ও ইভেন্ট */}
                  <div className="border-t-2 border-slate-400 pt-3 text-sm space-y-1 text-slate-900">
                    <div className="flex justify-between items-baseline">
                      <span className="font-black text-xl uppercase truncate">
                        {item.studentName}
                      </span>
                      <span className="font-bold text-base shrink-0 ml-2">
                        Class: {item.studentClass || '-'}
                        {item.section ? ` (${item.section})` : ''} | Roll:{' '}
                        {item.roll || '-'}
                      </span>
                    </div>
                    <div className="flex flex-wrap justify-between gap-x-4 text-sm font-semibold">
                      <span>
                        <strong>Group:</strong> {item.group || '-'}
                      </span>
                      <span>
                        <strong>Events:</strong> {eventList || '-'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* সিঙ্গেল সার্চ করে Edit করার Modal */}
      {showEditSearchModal && (
        <div className="print:hidden fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b pb-3 mb-3">
              <h3 className="font-bold text-slate-800 flex items-center gap-2 text-sm sm:text-base">
                <Search className="w-4 h-4 text-orange-600" />
                এন্ট্রি খুঁজুন ও Edit করুন
              </h3>
              <button
                type="button"
                onClick={() => setShowEditSearchModal(false)}
                className="p-1 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <input
              type="text"
              autoFocus
              placeholder="বিব নং, নাম বা রোল লিখুন..."
              value={editSearchQuery}
              onChange={(e) => setEditSearchQuery(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-orange-500 mb-3"
            />
            <div className="overflow-y-auto space-y-2 flex-1">
              {editSearchResults.length === 0 ? (
                <p className="text-center text-xs text-slate-400 py-6">
                  কোনো এন্ট্রি পাওয়া যায়নি।
                </p>
              ) : (
                editSearchResults.map((reg) => (
                  <button
                    key={reg.id}
                    type="button"
                    onClick={() => loadRegistrationIntoForm(reg)}
                    className="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-orange-500 hover:bg-orange-50 transition cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-800 text-sm">
                        {reg.studentName}
                      </span>
                      <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 rounded-md text-slate-700">
                        Bib: {reg.bibNo || '-'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {reg.studentClass}
                      {reg.section ? ` - ${reg.section}` : ''}
                      {reg.roll ? ` | Roll: ${reg.roll}` : ''} • {reg.group}
                    </p>
                    <p className="text-xs text-orange-700 mt-1">
                      {Array.isArray(reg.events) ? reg.events.join(', ') : ''}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ডায়নামিক গ্রুপ ও ইভেন্ট ম্যানেজ করার Modal */}
      {showConfigModal && (
        <div className="print:hidden fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-xl max-h-[85vh] overflow-y-auto space-y-5">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-slate-800 text-base">
                গ্রুপ ও ইভেন্ট ম্যানেজ করুন
              </h3>
              <button
                type="button"
                onClick={() => setShowConfigModal(false)}
                className="p-1 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            {/* Groups */}
            <div>
              <h4 className="font-semibold text-sm text-slate-700 mb-2">
                গ্রুপসমূহ (Groups)
              </h4>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  placeholder="নতুন গ্রুপের নাম..."
                  value={newGroupInput}
                  onChange={(e) => setNewGroupInput(e.target.value)}
                  className="flex-1 px-3 py-1.5 border rounded-lg text-sm outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    const val = newGroupInput.trim();
                    if (!val || groups.includes(val)) return;
                    saveConfigLists([...groups, val], events);
                    setNewGroupInput('');
                  }}
                  className="px-3 py-1.5 bg-orange-600 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {groups.map((g) => (
                  <span
                    key={g}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 rounded-lg text-xs text-slate-700"
                  >
                    {g}
                    <button
                      type="button"
                      onClick={() =>
                        saveConfigLists(
                          groups.filter((item) => item !== g),
                          events
                        )
                      }
                      className="text-red-500 hover:text-red-700 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Events */}
            <div>
              <h4 className="font-semibold text-sm text-slate-700 mb-2">
                ইভেন্টসমূহ (Events)
              </h4>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  placeholder="নতুন ইভেন্টের নাম..."
                  value={newEventInput}
                  onChange={(e) => setNewEventInput(e.target.value)}
                  className="flex-1 px-3 py-1.5 border rounded-lg text-sm outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    const val = newEventInput.trim();
                    if (!val || events.includes(val)) return;
                    saveConfigLists(groups, [...events, val]);
                    setNewEventInput('');
                  }}
                  className="px-3 py-1.5 bg-orange-600 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {events.map((ev) => (
                  <span
                    key={ev}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 rounded-lg text-xs text-slate-700"
                  >
                    {ev}
                    <button
                      type="button"
                      onClick={() =>
                        saveConfigLists(
                          groups,
                          events.filter((item) => item !== ev)
                        )
                      }
                      className="text-red-500 hover:text-red-700 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
