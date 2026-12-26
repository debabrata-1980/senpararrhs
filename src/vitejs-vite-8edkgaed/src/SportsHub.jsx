import React, { useState } from 'react';
import { Trophy, Users, Settings } from 'lucide-react';
import SportsSection from './SportsSection';
import SportsRegistration from './SportsRegistration';
import SportsAdminSettings from './SportsAdminSettings';

export default function SportsHub({
  db,
  appId,
  students = [],
  exStudents = [],
  selectedSession,
  ...rest
}) {
  const [subTab, setSubTab] = useState('certificates');

  // 'certificates' | 'registration' | 'settings'
  const tabs = [
    {
      id: 'certificates',
      label: 'Sports & Certificates',
      icon: Trophy,
    },
    {
      id: 'registration',
      label: 'Sports Registration',
      icon: Users,
    },
    {
      id: 'settings',
      label: 'Sports Settings',
      icon: Settings,
    },
  ];

  return (
    <div className="h-[calc(100vh-80px)] overflow-y-auto pb-10">
      {/* উপরের পরিপাটি সাব-ট্যাব বার */}
      <div className="print:hidden bg-white p-1.5 rounded-2xl shadow-sm border border-slate-200 flex flex-wrap gap-1.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                active
                  ? 'bg-orange-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* মূল ৩টি কম্পোনেন্ট আলাদাভাবেই রেন্ডার হবে */}
      <div>
        {subTab === 'certificates' && (
          <SportsSection
            db={db}
            appId={appId}
            students={students}
            exStudents={exStudents}
            selectedSession={selectedSession}
            {...rest}
          />
        )}

        {subTab === 'registration' && (
          <SportsRegistration
            db={db}
            appId={appId}
            students={students}
            exStudents={exStudents}
            selectedSession={selectedSession}
            isTeacherMode={false}
          />
        )}

        {subTab === 'settings' && (
          <SportsAdminSettings
            db={db}
            appId={appId}
            students={students}
            exStudents={exStudents}
            selectedSession={selectedSession}
            {...rest}
          />
        )}
      </div>
    </div>
  );
}
