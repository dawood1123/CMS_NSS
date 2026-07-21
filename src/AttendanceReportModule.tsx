/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'motion/react';
import { Student, Staff } from './types';
import { Download, Calendar, Clock, GraduationCap, User, Printer } from 'lucide-react';

type Context = 'student' | 'teacher';

interface AttendanceReportModuleProps {
  students: Student[];
  staff: Staff[];
}

const RECORDS_KEY = 'attendance_records_v1';
const SETTINGS_KEY = 'attendance_settings_v1';

const getInitials = (name: string): string =>
  name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();

const getDaysInMonth = (year: number, month: number) => {
  return new Date(year, month + 1, 0).getDate();
};

const getDayOfWeek = (year: number, month: number, day: number) => {
  const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  return days[new Date(year, month, day).getDay()];
};

const getMonthData = (offset: number) => {
  const d = new Date();
  d.setMonth(d.getMonth() + offset);
  return {
    year: d.getFullYear(),
    month: d.getMonth(), // 0-11
    monthName: d.toLocaleDateString('en-US', { month: 'long' }),
    daysCount: getDaysInMonth(d.getFullYear(), d.getMonth()),
  };
};

export default function AttendanceReportModule({ students, staff }: AttendanceReportModuleProps) {
  const [context, setContext] = useState<Context>('student');
  const [monthOffset, setMonthOffset] = useState<number>(0);
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>('All Classes');

  const classGrades = ['New Nursery', 'Red Nursery', 'Prep Yellow', 'Prep Pink', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8'];

  // Default to first class if not set (or if we want a specific default like Grade 5 as in mockup)
  useEffect(() => {
    if (context === 'student' && !selectedClassFilter) {
      setSelectedClassFilter(classGrades[0]);
    }
  }, [context, selectedClassFilter]);

  const monthData = useMemo(() => getMonthData(monthOffset), [monthOffset]);
  const daysArray = useMemo(() => Array.from({ length: monthData.daysCount }, (_, i) => i + 1), [monthData.daysCount]);

  const monthOptions = useMemo(() => {
    return Array.from({ length: 2 }, (_, i) => {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const isCurrent = i === 0;
      const isLast = i === 1;
      let label = `${d.toLocaleDateString('en-US', { month: 'long' })} ${d.getFullYear()}`;
      if (isCurrent) label += ' (Current Month)';
      if (isLast) label += ' (Last Month)';
      return { value: -i, label };
    });
  }, []);

  // Load records
  const [records, setRecords] = useState<Record<string, any>>({});
  const [settings, setSettings] = useState<any>({});

  useEffect(() => {
    try {
      const rawRecords = localStorage.getItem(RECORDS_KEY);
      if (rawRecords) setRecords(JSON.parse(rawRecords));

      const rawSettings = localStorage.getItem(SETTINGS_KEY);
      if (rawSettings) setSettings(JSON.parse(rawSettings));
    } catch {
      // ignore
    }
  }, []);

  const getRecordForPersonDay = (id: string, year: number, month: number, day: number) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

    // Check if it's a holiday (Sunday or manual)
    const isSunday = new Date(year, month, day).getDay() === 0;
    const isManualHoliday = settings?.manualHolidays?.includes(dateStr);

    if (isSunday || isManualHoliday) return 'H';

    const checkDate = new Date(year, month, day);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // If future date, always empty
    if (checkDate > today) return '';

    const dayRecords = records[dateStr];

    // If no one took attendance that day, don't punish students with 'Absent'
    if (!dayRecords || Object.keys(dayRecords).length === 0) {
      return '';
    }

    const key = `${id}|${dateStr}|${context}`;
    const record = dayRecords[key];
    if (record) {
      if (record.status === 'PRESENT') return 'P';
      if (record.status === 'LATE') return 'L';
    }

    // If checkDate is today, and they haven't scanned yet, leave it empty.
    // (They are only 'Absent' after the day is over)
    if (checkDate.getTime() === today.getTime()) {
      return '';
    }

    return 'A';
  };

  const filteredPeople = useMemo(() => {
    if (context === 'teacher') return staff;
    return students.filter(s => {
      if (selectedClassFilter === 'All Classes') return true;
      return s.classGrade === selectedClassFilter;
    });
  }, [context, students, staff, selectedClassFilter]);

  const reportData = useMemo(() => {
    return filteredPeople.map((person, index) => {
      let p = 0, l = 0, a = 0, h = 0;
      const days = daysArray.map(day => {
        const status = getRecordForPersonDay(person.id, monthData.year, monthData.month, day);
        if (status === 'P') p++;
        if (status === 'L') l++;
        if (status === 'A') a++;
        if (status === 'H') h++;
        return status;
      });

      const totalWorkingDays = p + l + a; // Excluding holidays and future days
      const presentEquiv = p + l; // Assuming late is present for percentage, adjust if needed
      const percentage = totalWorkingDays > 0 ? Math.round((presentEquiv / totalWorkingDays) * 100) : 0;

      return {
        ...person,
        index: index + 1,
        days,
        summary: { p, l, a, h, percentage }
      };
    });
  }, [filteredPeople, daysArray, monthData, context, records, settings]);

  // Aggregated totals (Average per student to make numbers readable and match total days)
  const totals = useMemo(() => {
    let p = 0, l = 0, a = 0, h = 0;
    reportData.forEach(r => {
      p += r.summary.p;
      l += r.summary.l;
      a += r.summary.a;
      h += r.summary.h;
    });
    const count = reportData.length || 1;
    return {
      p: Math.round(p / count),
      l: Math.round(l / count),
      a: Math.round(a / count),
      h: Math.round(h / count),
      totalDays: monthData.daysCount
    };
  }, [reportData, monthData.daysCount]);

  const currentTimeStr = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  useEffect(() => {
    const handleAfterPrint = () => {
      document.body.classList.remove('print-attendance-active');
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  const handlePrint = () => {
    document.body.classList.add('print-attendance-active');
    // Force DOM reflow to ensure the class is applied before print dialog opens
    void document.body.offsetHeight;
    window.print();
  };

  return (
    <div className="space-y-6" id="printable-attendance-report">
      <style>{`
        @media print {
          body.print-attendance-active #school-fee-app {
            height: auto !important;
            overflow: visible !important;
            min-height: 0 !important;
            display: block !important;
            background: white !important;
          }
          body.print-attendance-active #school-fee-app > *:not(main) {
            display: none !important;
          }
          body.print-attendance-active main > header {
            display: none !important;
          }
          /* Ensure the section and its containers are visible and flow normally */
          body.print-attendance-active main > section {
            display: block !important;
            height: auto !important;
            overflow: visible !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          body.print-attendance-active main {
            height: auto !important;
            display: block !important;
            padding: 0 !important;
            margin: 0 !important;
            width: 100% !important;
            max-width: none !important;
            overflow: visible !important;
          }
          body.print-attendance-active {
            background-color: white !important;
            margin: 0;
            padding: 0;
          }
          body.print-attendance-active * {
            transform: none !important;
          }
          @page {
            size: landscape;
            margin: 10mm;
          }
        }
      `}</style>

      {/* Printable Header */}
      <div className="hidden print:block text-center pb-6 border-b border-slate-300 mb-6 font-sans w-full">
        <h2 className="font-sans font-extrabold text-slate-800 uppercase text-lg tracking-tight">National School System</h2>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Official Attendance Directory</p>
        <div className="flex justify-center gap-4 text-[10px] font-mono font-bold text-slate-500 mt-3.5 uppercase">
          <span>DATE: {new Date().toISOString().split('T')[0]}</span>
          <span>•</span>
          <span>{context === 'student' ? 'GRADE' : 'ROLE'} FILTER: {context === 'student' ? selectedClassFilter : 'STAFF'}</span>
          <span>•</span>
          <span>RECORD COUNT: {reportData.length} {context === 'student' ? 'STUDENTS' : 'STAFF'}</span>
          <span>•</span>
          <span>MONTH: {monthData.monthName} {monthData.year}</span>
        </div>
      </div>

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-5 rounded-2xl shadow-sm border border-slate-100 print:hidden">
        <div>
          <h2 className="text-2xl font-bold text-[#1B2D5B] tracking-tight">Attendance Report</h2>
          <p className="text-sm text-slate-500 mt-1">View monthly attendance report for students and teachers</p>
        </div>
        <div className="flex gap-4">
          <div className="flex items-center gap-3 bg-slate-50 px-4 py-2 rounded-xl border border-slate-200">
            <Calendar className="w-5 h-5 text-slate-400" />
            <div>
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Academic Year</p>
              <p className="text-sm font-bold text-slate-700">2026</p>
            </div>
          </div>
          <div className="flex items-center gap-3 bg-slate-50 px-4 py-2 rounded-xl border border-slate-200">
            <Clock className="w-5 h-5 text-slate-400" />
            <div>
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Current Date</p>
              <p className="text-sm font-bold text-slate-700">{currentTimeStr}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Tabs */}
      <div className="flex gap-2 print:hidden">
        {(['student', 'teacher'] as Context[]).map(ctx => (
          <button
            key={ctx}
            onClick={() => setContext(ctx)}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm transition-all shadow-sm cursor-pointer ${context === ctx
                ? 'bg-[#1B2D5B] text-white'
                : 'bg-white text-slate-500 hover:bg-slate-50 border border-slate-200'
              }`}
          >
            {ctx === 'student' ? <GraduationCap className="w-5 h-5" /> : <User className="w-5 h-5" />}
            {ctx === 'student' ? 'Student Report' : 'Teacher Report'}
          </button>
        ))}
      </div>

      {/* Filters Row */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-wrap gap-6 items-end print:hidden">
        <div className="flex-1 min-w-[240px]">
          <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">Select Month</label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
              <Calendar className="h-4 w-4 text-slate-400" />
            </div>
            <select
              value={monthOffset}
              onChange={(e) => setMonthOffset(Number(e.target.value))}
              className="w-full appearance-none bg-white border border-slate-200 text-slate-700 py-2.5 pl-11 pr-10 rounded-xl font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-[#1B2D5B] cursor-pointer shadow-sm"
            >
              {monthOptions.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-slate-500">
              <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">Or View</label>
          <div className="flex bg-white border border-slate-200 rounded-lg overflow-hidden shadow-sm h-[42px]">
            <button
              onClick={() => setMonthOffset(-1)}
              className={`px-6 text-sm font-semibold transition-all cursor-pointer ${monthOffset === -1 ? 'bg-[#1B2D5B] text-white' : 'text-slate-500 hover:bg-slate-50'
                }`}
            >
              Last Month
            </button>
            <button
              onClick={() => setMonthOffset(0)}
              className={`px-6 text-sm font-semibold transition-all cursor-pointer border-l border-slate-200 ${monthOffset === 0 ? 'bg-[#1B2D5B] text-white border-[#1B2D5B]' : 'text-slate-500 hover:bg-slate-50'
                }`}
            >
              Current Month
            </button>
          </div>
        </div>

        <button onClick={handlePrint} className="flex items-center gap-2 bg-[#1B2D5B] hover:bg-[#142247] text-white px-5 py-2.5 rounded-xl font-bold text-sm transition-all shadow-sm cursor-pointer ml-auto print:hidden">
          <Printer className="w-4 h-4" />
          Print
        </button>
      </div>

      {/* Class Pills (Only for Student) */}
      {context === 'student' && (
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 space-y-3 print:hidden">
          <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">Select Class (Students)</label>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSelectedClassFilter('All Classes')}
              className={`px-5 py-2 rounded-xl text-sm font-semibold transition-all border cursor-pointer ${selectedClassFilter === 'All Classes'
                  ? 'bg-[#1B2D5B] text-white border-[#1B2D5B]'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
            >
              All Classes
            </button>
            {classGrades.map(g => (
              <button
                key={g}
                onClick={() => setSelectedClassFilter(g)}
                className={`px-5 py-2 rounded-xl text-sm font-semibold transition-all border cursor-pointer ${selectedClassFilter === g
                    ? 'bg-[#1B2D5B] text-white border-[#1B2D5B]'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Legend & Summary Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-2 print:hidden">
        <div className="flex items-center gap-4">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Legend:</span>
          <div className="flex items-center gap-1.5"><span className="w-6 h-6 flex items-center justify-center rounded bg-emerald-100 text-emerald-700 font-bold text-xs">P</span><span className="text-sm font-medium text-slate-600">Present</span></div>
          <div className="flex items-center gap-1.5"><span className="w-6 h-6 flex items-center justify-center rounded bg-amber-100 text-amber-700 font-bold text-xs">L</span><span className="text-sm font-medium text-slate-600">Late</span></div>
          <div className="flex items-center gap-1.5"><span className="w-6 h-6 flex items-center justify-center rounded bg-rose-100 text-rose-700 font-bold text-xs">A</span><span className="text-sm font-medium text-slate-600">Absent</span></div>
          <div className="flex items-center gap-1.5"><span className="w-6 h-6 flex items-center justify-center rounded bg-slate-100 text-slate-500 font-bold text-xs">H</span><span className="text-sm font-medium text-slate-600">Holiday</span></div>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 text-slate-700"><Calendar className="w-4 h-4 text-slate-400" /><span className="text-sm font-semibold">Total Days: <span className="font-bold">{totals.totalDays}</span></span></div>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden overflow-x-auto print:border-none print:shadow-none print:overflow-visible">
        <table className="w-full text-left border-collapse min-w-[1200px] print:min-w-0 print:w-full print:text-[10px] print:border print:border-slate-300">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 print:bg-slate-100 print:border-slate-300">
              <th className="py-3 px-4 text-[11px] font-bold text-slate-500 uppercase tracking-wider w-12 text-center print:border-r print:border-slate-300">#</th>
              <th className="py-3 px-4 text-[11px] font-bold text-slate-500 uppercase tracking-wider sticky left-0 bg-slate-50 z-10 w-48 shadow-[1px_0_0_#e2e8f0] print:static print:shadow-none print:w-auto print:bg-slate-100 print:border-r print:border-slate-300">
                {context === 'student' ? 'Student Name (ID)' : 'Teacher Name (ID)'}
              </th>
              {daysArray.map(day => (
                <th key={day} className="py-2 px-1 text-center min-w-[28px] print:border-r print:border-slate-300">
                  <div className="text-xs font-bold text-slate-700">{day}</div>
                  <div className="text-[10px] font-semibold text-slate-400 mt-0.5">{getDayOfWeek(monthData.year, monthData.month, day)}</div>
                </th>
              ))}
              <th className="py-3 px-2 text-[11px] font-bold text-emerald-600 uppercase tracking-wider text-center w-8 print:border-r print:border-slate-300">P</th>
              <th className="py-3 px-2 text-[11px] font-bold text-amber-600 uppercase tracking-wider text-center w-8 print:border-r print:border-slate-300">L</th>
              <th className="py-3 px-2 text-[11px] font-bold text-rose-600 uppercase tracking-wider text-center w-8 print:border-r print:border-slate-300">A</th>
              <th className="py-3 px-2 text-[11px] font-bold text-slate-500 uppercase tracking-wider text-center w-8 print:border-r print:border-slate-300">H</th>
              <th className="py-3 px-3 text-[11px] font-bold text-slate-700 uppercase tracking-wider text-center w-12">%</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 print:divide-slate-300">
            {reportData.map((row) => (
              <tr key={row.id} className="hover:bg-slate-50/50 transition-colors group print:border-b print:border-slate-300">
                <td className="py-3 px-4 text-sm font-semibold text-slate-400 text-center print:border-r print:border-slate-300">{row.index}</td>
                <td className="py-3 px-4 sticky left-0 bg-white group-hover:bg-slate-50/50 z-10 shadow-[1px_0_0_#f1f5f9] transition-colors print:static print:shadow-none print:border-r print:border-slate-300">
                  <div className="font-bold text-slate-800 text-sm whitespace-nowrap">{row.name}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{row.id}</div>
                </td>
                {row.days.map((status, idx) => (
                  <td key={idx} className="py-3 px-1 text-center print:border-r print:border-slate-300">
                    {status && (
                      <span className={`inline-flex items-center justify-center w-6 h-6 rounded text-[11px] font-bold ${status === 'P' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' :
                          status === 'L' ? 'bg-amber-50 text-amber-600 border border-amber-100' :
                            status === 'A' ? 'bg-rose-50 text-rose-600 border border-rose-100' :
                              'bg-slate-50 text-slate-400 border border-slate-100'
                        }`}>
                        {status}
                      </span>
                    )}
                  </td>
                ))}
                <td className="py-3 px-2 text-center text-sm font-bold text-emerald-600 print:border-r print:border-slate-300">{row.summary.p}</td>
                <td className="py-3 px-2 text-center text-sm font-bold text-amber-600 print:border-r print:border-slate-300">{row.summary.l}</td>
                <td className="py-3 px-2 text-center text-sm font-bold text-rose-600 print:border-r print:border-slate-300">{row.summary.a}</td>
                <td className="py-3 px-2 text-center text-sm font-bold text-slate-500 print:border-r print:border-slate-300">{row.summary.h}</td>
                <td className="py-3 px-3 text-center text-sm font-bold text-slate-700">{row.summary.percentage}%</td>
              </tr>
            ))}
            {reportData.length === 0 && (
              <tr>
                <td colSpan={daysArray.length + 7} className="py-12 text-center text-slate-500 font-medium">
                  No records found for the selected criteria.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      
      {/* Printable Footer */}
      <div className="hidden print:block mt-8 pt-4 border-t border-slate-200 text-center text-[9px] text-slate-400 font-mono w-full">
        <p>© 2026 National School System. All rights reserved. Generated securely on {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
      </div>
    </div>
  );
}
