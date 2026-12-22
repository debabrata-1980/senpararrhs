export const normYear = (v = '') =>
  String(v)
    .trim()
    .split(/[-–—]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .join(' - ');

export function parseCSVText(csvText) {
  const lines = String(csvText || '')
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0);
  if (lines.length < 2) return [];

  const splitLine = (line) => {
    const result = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const headers = splitLine(lines[0]).map((h) =>
    h.toLowerCase().replace(/[^a-z0-9]/g, '')
  );
  return lines.slice(1).map((line) => {
    const values = splitLine(line);
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = values[idx] !== undefined ? values[idx] : '';
    });
    return obj;
  });
}

export const getField = (row, keys = []) => {
  for (const rawKey of keys) {
    const cleanKey = String(rawKey)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
    const val = row[cleanKey] ?? row[rawKey];
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      return String(val).trim();
    }
  }
  return '';
};

const escapeCSV = (val = '') => {
  const s = String(val);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
};

const triggerDownload = (filename, headers, exampleRow) => {
  const blankRow = headers.map(() => '');
  const lines = [
    headers.map(escapeCSV).join(','),
    exampleRow.map(escapeCSV).join(','),
    blankRow.map(escapeCSV).join(','),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const downloadNewStudentTemplate = () => {
  const headers = [
    'StateID',
    'RegisterNo',
    'Session',
    'Class',
    'Section',
    'RollNo',
    'Name',
    "FATHER'S NAME",
    'MotherName',
    'DOB',
    'PEN',
    'Mobile',
    'Gender',
    'Caste',
    'BloodGroup',
    'Village',
    'PostOffice',
    'District',
    'Aadhaar',
    'CWSN',
  ];
  const exampleRow = [
    '19010120260001',
    'REG-2026-01',
    '2026',
    'V',
    'A',
    '1',
    'EXAMPLE: RAHUL MONDAL',
    'EXAMPLE: SURESH MONDAL',
    'EXAMPLE: RINA MONDAL',
    '2015-04-15',
    '21000000001',
    '9800000000',
    'Male',
    'GENERAL',
    'O+',
    'Senpara',
    'Senpara',
    'Nadia',
    '',
    'No',
  ];
  triggerDownload('New_Student_Blank_Model.csv', headers, exampleRow);
};

export const downloadExStudentTemplate = () => {
  const headers = [
    'AdmissionYear',
    'AdmissionSlNo',
    'DateOfAdmission',
    'Name',
    "FATHER'S NAME",
    'DOB',
    'AdmissionClass',
    'RegisterBookNo',
    'RegisterPageNo',
    'Village',
    'PostOffice',
    'District',
    'LeavingClass',
    'LastSession',
  ];
  const exampleRow = [
    '1992 - 1993',
    '1',
    '12/05/1992',
    'EXAMPLE: NANDITA MONDAL',
    'EXAMPLE: GOPAL CH. MONDAL',
    '06/11/1980',
    'V',
    'Vol-1 / Book-2',
    '45',
    'Senpara',
    'Senpara',
    'Nadia',
    'X',
    '1997 - 1998',
  ];
  triggerDownload('Ex_Student_Blank_Model.csv', headers, exampleRow);
};
