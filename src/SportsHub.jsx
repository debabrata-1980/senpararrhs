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
    <div className="h-[calc(100vh-80px)] overflow-y-auto pb-10 print:h-auto print:overflow-visible print:pb-0">

      {/* উপরের স্মার্ট ও স্লিম সাব-ট্যাব বার (প্রতিটি ট্যাবের আলাদা রঙ) */}
      <div className="print:hidden sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-3 py-1.5 mb-3">
        <div className="flex flex-wrap items-center justify-around gap-2 bg-slate-100 p-1 rounded-xl border border-slate-200/80 w-full">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;

            // প্রতিটি ট্যাবের আলাদা রঙ (মাউস না নিয়ে গেলেও দেখাবে)
            const colorStyles = {
              certificates: active
                ? 'bg-orange-500 text-white shadow-sm'
                : 'bg-orange-100 text-orange-700 hover:bg-orange-200',
              registration: active
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-blue-100 text-blue-700 hover:bg-blue-200',
              settings: active
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200',
            };

            const appliedColor =
              colorStyles[tab.id] ||
              (active
                ? 'bg-slate-700 text-white shadow-sm'
                : 'bg-slate-200 text-slate-700 hover:bg-slate-300');

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-lg text-xl font-bold transition-all cursor-pointer whitespace-nowrap ${appliedColor}`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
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
