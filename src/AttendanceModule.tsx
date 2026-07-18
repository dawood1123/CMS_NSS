/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';

// Types
type Context = 'student' | 'teacher';
type AttendanceStatus = 'PRESENT' | 'LATE' | 'NOT_FOUND' | 'ALREADY_MARKED' | 'CLOSED' | 'HOLIDAY';

interface AttendanceSettings {
  studentWindowStart: string;
  studentWindowEnd: string;
  teacherWindowStart: string;
  teacherWindowEnd: string;
  lateUntil: string;
  manualHolidays: string[];
}

interface ScanRecord {
  id: string;
  name: string;
  extraInfo: string;
  time: string;
  status: 'PRESENT' | 'LATE';
  initials: string;
  scanKey: string;
}

interface LastScanned {
  id: string;
  name: string;
  extraInfo: string;
  time: string;
  date: string;
  status: AttendanceStatus;
  initials: string;
}

import { Student, Staff } from './types';

// Helpers
const getInitials = (name: string): string =>
  name.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();

const getTodayString = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const formatTime = (d: Date): string => {
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  const s = String(d.getSeconds()).padStart(2, '0');
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${m}:${s} ${ampm}`;
};

const formatDate = (d: Date): string =>
  d.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

const timeToMinutes = (t: string): number => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

const nowMinutes = (): number => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};

const checkIsSunday = (): boolean => new Date().getDay() === 0;

const DEFAULT_SETTINGS: AttendanceSettings = {
  studentWindowStart: '08:00',
  studentWindowEnd: '08:30',
  teacherWindowStart: '07:45',
  teacherWindowEnd: '08:15',
  lateUntil: '14:00',
  manualHolidays: [],
};

const SETTINGS_KEY = 'attendance_settings_v1';
const RECORDS_KEY = 'attendance_records_v1';

const loadSettings = (): AttendanceSettings => {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch { /* ignore */ }
  return { ...DEFAULT_SETTINGS };
};

const saveSettings = (s: AttendanceSettings) => localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type RecordsMap = Record<string, Record<string, any>>;

const loadRecords = (): RecordsMap => {
  try {
    const raw = localStorage.getItem(RECORDS_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return {};
};

const saveRecords = (r: RecordsMap) => localStorage.setItem(RECORDS_KEY, JSON.stringify(r));

const AVATAR_COLORS = [
  { bg: '#E8F0FE', text: '#1B2D5B' },
  { bg: '#FFF3CD', text: '#856404' },
  { bg: '#D4EDDA', text: '#155724' },
  { bg: '#F8D7DA', text: '#721C24' },
  { bg: '#D1ECF1', text: '#0C5460' },
  { bg: '#E2D9F3', text: '#432874' },
  { bg: '#FDECEA', text: '#7B2D29' },
  { bg: '#FEF6E4', text: '#7C5000' },
];

const getAvatarColor = (name: string) => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

const fmt12 = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${m.toString().padStart(2, '0')} ${ampm}`;
};

// ─── StatusBadge ─────────────────────────────────────────────────────────────

const StatusBadge: React.FC<{ status: 'PRESENT' | 'LATE' }> = ({ status }) => (
  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
    status === 'PRESENT' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-amber-100 text-amber-700 border-amber-200'
  }`}>
    {status}
  </span>
);

// ─── SettingsModal ────────────────────────────────────────────────────────────

const SettingsModal: React.FC<{
  settings: AttendanceSettings;
  onClose: () => void;
  onSave: (s: AttendanceSettings) => void;
}> = ({ settings, onClose, onSave }) => {
  const [form, setForm] = useState<AttendanceSettings>({ ...settings });
  const [holidayStart, setHolidayStart] = useState('');
  const [holidayEnd, setHolidayEnd] = useState('');

  const addHoliday = () => {
    if (!holidayStart) return;
    const start = new Date(holidayStart);
    const end = holidayEnd ? new Date(holidayEnd) : new Date(holidayStart);
    
    if (start > end) return; // invalid range

    const datesToAdd: string[] = [];
    const current = new Date(start);
    while (current <= end) {
      const dStr = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}-${String(current.getDate()).padStart(2, '0')}`;
      if (!form.manualHolidays.includes(dStr)) {
        datesToAdd.push(dStr);
      }
      current.setDate(current.getDate() + 1);
    }

    if (datesToAdd.length > 0) {
      setForm(prev => ({ 
        ...prev, 
        manualHolidays: [...prev.manualHolidays, ...datesToAdd].sort() 
      }));
    }
    setHolidayStart('');
    setHolidayEnd('');
  };

  const removeHoliday = (h: string) =>
    setForm(prev => ({ ...prev, manualHolidays: prev.manualHolidays.filter(x => x !== h) }));

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden"
      >
        {/* Header */}
        <div className="bg-[#1B2D5B] px-6 py-5 flex justify-between items-center">
          <div>
            <h3 className="text-white font-bold text-base tracking-tight">Attendance Settings</h3>
            <p className="text-white/60 text-xs mt-0.5">Configure time windows and holidays</p>
          </div>
          <button onClick={onClose} className="text-white/60 hover:text-white transition-colors p-1 cursor-pointer">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
          {/* Student Window */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-blue-100 flex items-center justify-center text-blue-700 text-xs font-black">S</span>
              Student Attendance Window
            </h4>
            <div className="grid grid-cols-2 gap-3 pl-8">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Start Time</label>
                <input type="time" value={form.studentWindowStart}
                  onChange={e => setForm(p => ({ ...p, studentWindowStart: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#1B2D5B] focus:outline-none text-sm font-mono text-slate-800 transition-all" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">End Time</label>
                <input type="time" value={form.studentWindowEnd}
                  onChange={e => setForm(p => ({ ...p, studentWindowEnd: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#1B2D5B] focus:outline-none text-sm font-mono text-slate-800 transition-all" />
              </div>
            </div>
          </div>

          {/* Teacher Window */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-violet-100 flex items-center justify-center text-violet-700 text-xs font-black">T</span>
              Teacher Attendance Window
            </h4>
            <div className="grid grid-cols-2 gap-3 pl-8">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Start Time</label>
                <input type="time" value={form.teacherWindowStart}
                  onChange={e => setForm(p => ({ ...p, teacherWindowStart: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#1B2D5B] focus:outline-none text-sm font-mono text-slate-800 transition-all" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">End Time</label>
                <input type="time" value={form.teacherWindowEnd}
                  onChange={e => setForm(p => ({ ...p, teacherWindowEnd: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#1B2D5B] focus:outline-none text-sm font-mono text-slate-800 transition-all" />
              </div>
            </div>
          </div>

          {/* Late Cutoff */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-amber-100 flex items-center justify-center text-amber-700 text-xs font-black">L</span>
              Late Acceptance Cutoff
            </h4>
            <div className="pl-8">
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Mark as Late Until</label>
              <input type="time" value={form.lateUntil}
                onChange={e => setForm(p => ({ ...p, lateUntil: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#1B2D5B] focus:outline-none text-sm font-mono text-slate-800 transition-all" />
              <p className="text-xs text-slate-400 mt-1.5">After this time, attendance window is closed for the day.</p>
            </div>
          </div>

          {/* Holidays */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-rose-100 flex items-center justify-center text-rose-700 text-xs font-black">H</span>
              Manual Holidays
            </h4>
            <div className="pl-8 space-y-2">
              <div className="flex flex-col gap-2">
                <div className="flex gap-2 items-center">
                  <span className="text-xs font-semibold text-slate-500 w-12">Start:</span>
                  <input type="date" value={holidayStart} onChange={e => setHolidayStart(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#1B2D5B] focus:outline-none text-sm font-mono text-slate-800 transition-all" />
                </div>
                <div className="flex gap-2 items-center">
                  <span className="text-xs font-semibold text-slate-500 w-12">End:</span>
                  <input type="date" value={holidayEnd} onChange={e => setHolidayEnd(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#1B2D5B] focus:outline-none text-sm font-mono text-slate-800 transition-all" />
                  <button onClick={addHoliday}
                    className="px-4 py-2 bg-[#1B2D5B] hover:bg-[#142247] text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap">
                    Add Range
                  </button>
                </div>
              </div>
              {form.manualHolidays.length > 0 ? (
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {form.manualHolidays.map(h => (
                    <div key={h} className="flex items-center justify-between bg-rose-50 border border-rose-100 rounded-lg px-3 py-1.5">
                      <span className="text-xs font-mono font-semibold text-rose-700">{h}</span>
                      <button onClick={() => removeHoliday(h)}
                        className="text-rose-400 hover:text-rose-700 transition-colors cursor-pointer text-xs font-bold">✕</button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">No manual holidays added. Sundays are blocked automatically.</p>
              )}
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3 bg-slate-50/50">
          <button onClick={onClose}
            className="px-5 py-2 rounded-lg border border-slate-200 text-slate-600 bg-white font-semibold text-xs uppercase tracking-wider hover:bg-slate-100 transition-all cursor-pointer">
            Cancel
          </button>
          <button onClick={() => onSave(form)}
            className="px-6 py-2 rounded-lg bg-[#1B2D5B] hover:bg-[#142247] text-white font-bold text-xs uppercase tracking-wider transition-all shadow-sm cursor-pointer">
            Save Settings
          </button>
        </div>
      </motion.div>
    </div>
  );
};

interface AttendanceModuleProps {
  students: Student[];
  staff: Staff[];
}

export default function AttendanceModule({ students, staff }: AttendanceModuleProps) {
  const [context, setContext] = useState<Context>('student');
  const [scanValue, setScanValue] = useState('');
  const [settings, setSettings] = useState<AttendanceSettings>(loadSettings);
  const [records, setRecords] = useState<RecordsMap>(loadRecords);
  const [lastScanned, setLastScanned] = useState<LastScanned | null>(null);
  const [last5Student, setLast5Student] = useState<ScanRecord[]>([]);
  const [last5Teacher, setLast5Teacher] = useState<ScanRecord[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const inputRef = useRef<HTMLInputElement>(null);

  // Camera state & refs
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [justScanned, setJustScanned] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [useFrontCamera, setUseFrontCamera] = useState(false);
  const qrCodeRef = useRef<Html5Qrcode | null>(null);
  const lastScannedIdRef = useRef<string | null>(null);
  const lastScanTimeRef = useRef<number>(0);
  // Synchronous buffer for global keydown listener — accumulates scanner chars without React re-render timing issues
  const scanBufferRef = useRef('');

  // Live clock
  useEffect(() => {
    const id = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Auto-focus on context switch
  useEffect(() => { inputRef.current?.focus(); }, [context]);

  const today = getTodayString();

  const isHoliday = useCallback((): boolean => {
    if (checkIsSunday()) return true;
    return settings.manualHolidays.includes(today);
  }, [settings, today]);

  const getWindowStatus = useCallback((): AttendanceStatus => {
    const mins = nowMinutes();
    const start = timeToMinutes(context === 'student' ? settings.studentWindowStart : settings.teacherWindowStart);
    const end = timeToMinutes(context === 'student' ? settings.studentWindowEnd : settings.teacherWindowEnd);
    const lateUntil = timeToMinutes(settings.lateUntil);
    if (mins >= start && mins <= end) return 'PRESENT';
    if (mins > end && mins <= lateUntil) return 'LATE';
    return 'CLOSED';
  }, [context, settings]);

  const holiday = isHoliday();
  const windowStatus = getWindowStatus();
  const isClosed = windowStatus === 'CLOSED';

  const handleScan = useCallback((rawId: string) => {
    const id = rawId.trim().toUpperCase();
    if (!id) return;

    setScanValue('');
    // Also clear the synchronous buffer used by global listener
    scanBufferRef.current = '';

    if (holiday) {
      setLastScanned({ id, name: 'Holiday', extraInfo: '', time: formatTime(new Date()), date: today, status: 'HOLIDAY', initials: '' });
      return;
    }

    if (isClosed) {
      setLastScanned({ id, name: 'Window Closed', extraInfo: '', time: formatTime(new Date()), date: today, status: 'CLOSED', initials: '' });
      return;
    }

    const dayKey = `${id}|${today}|${context}`;
    const dateRecords = records[today] || {};

    if (dateRecords[dayKey]) {
      const nm = (dateRecords[`${dayKey}_name`] as string) || id;
      setLastScanned({ id, name: nm, extraInfo: '', time: formatTime(new Date()), date: today, status: 'ALREADY_MARKED', initials: getInitials(nm) });
      setTimeout(() => setLastScanned(null), 2500);
      return;
    }

    let found = false;
    let personName = '';
    let extraInfo = '';

    if (context === 'student') {
      const stu = students.find(s => s.id === id);
      if (stu) { found = true; personName = stu.name; extraInfo = `${stu.classGrade} - Section ${stu.section}`; }
    } else {
      const tch = staff.find(s => s.id === id);
      if (tch) { found = true; personName = tch.name; extraInfo = `${tch.designation} - ${tch.department}`; }
    }

    if (!found) {
      setLastScanned({ id, name: 'Not Found', extraInfo: `Scanned ID: ${id}`, time: formatTime(new Date()), date: today, status: 'NOT_FOUND', initials: '?' });
      return;
    }

    const status: 'PRESENT' | 'LATE' = windowStatus as 'PRESENT' | 'LATE';
    const timeStr = formatTime(new Date());

    const newRecords = { ...records };
    if (!newRecords[today]) newRecords[today] = {};
    newRecords[today][dayKey] = { status, time: timeStr };
    newRecords[today][`${dayKey}_name`] = personName;
    setRecords(newRecords);
    saveRecords(newRecords);

    setLastScanned({ id, name: personName, extraInfo, time: timeStr, date: formatDate(new Date()), status, initials: getInitials(personName) });

    const newRecord: ScanRecord = { id, name: personName, extraInfo, time: timeStr, status, initials: getInitials(personName), scanKey: dayKey };
    if (context === 'student') {
      setLast5Student(prev => [newRecord, ...prev].slice(0, 5));
    } else {
      setLast5Teacher(prev => [newRecord, ...prev].slice(0, 5));
    }
  }, [holiday, isClosed, records, context, today, windowStatus, students, staff]);

  // Camera scanner manager with speed optimizations (30 FPS, QR formats only, larger box)
  useEffect(() => {
    let html5QrCode: Html5Qrcode | null = null;
    let isActive = true;

    const startCamera = async () => {
      setCameraError(null);
      // Wait a tiny bit for the DOM element to mount/render
      await new Promise((resolve) => setTimeout(resolve, 150));
      if (!isActive) return;

      const element = document.getElementById("attendance-qr-reader");
      if (!element) return;

      try {
        html5QrCode = new Html5Qrcode("attendance-qr-reader", {
          formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
          verbose: false
        });
        qrCodeRef.current = html5QrCode;

        // Configuration setup - toggle between front camera (user) and back camera (environment)
        const cameraConfig = { facingMode: useFrontCamera ? "user" : "environment" };

        const startScannerWith = async (config: any) => {
          return html5QrCode!.start(
            config,
            {
              fps: 25, // 25 frames per second for ultra-fast response
              qrbox: (width, height) => {
                // 85% scanner boundary window - detects codes from far away / off center
                const size = Math.min(width, height) * 0.85;
                return { width: size, height: size };
              }
            },
            (decodedText) => {
              const now = Date.now();
              if (decodedText === lastScannedIdRef.current && now - lastScanTimeRef.current < 3000) {
                return; // 3 second cooldown for same ID
              }
              lastScannedIdRef.current = decodedText;
              lastScanTimeRef.current = now;
              
              // Visual success feedback
              setJustScanned(true);
              setTimeout(() => setJustScanned(false), 800);
              
              handleScan(decodedText);
            },
            () => {
              // ignore scan failure frames
            }
          );
        };

        try {
          // Attempt 1: Start with configured camera mode (e.g. environment back camera)
          await startScannerWith(cameraConfig);
        } catch (firstErr) {
          console.warn("First scan attempt failed, retrying with User camera...", firstErr);
          try {
            // Attempt 2: Fallback to opposite camera
            await startScannerWith({ facingMode: useFrontCamera ? "environment" : "user" });
          } catch (secondErr) {
            console.warn("Second scan attempt failed, retrying with default constraints...", secondErr);
            // Attempt 3: No camera constraints fallback
            await startScannerWith({});
          }
        }
      } catch (err: any) {
        console.error("Camera scanner start error:", err);
        if (isActive) {
          setCameraError(err?.message || "Camera access failed. Check browser permissions.");
        }
      }
    };

    const stopCamera = async () => {
      if (html5QrCode && html5QrCode.isScanning) {
        try {
          await html5QrCode.stop();
        } catch (err) {
          console.error("Failed to stop scanner:", err);
        }
      }
      qrCodeRef.current = null;
    };

    if (isCameraActive && !holiday && !isClosed) {
      startCamera();
    } else {
      stopCamera();
    }

    return () => {
      isActive = false;
      stopCamera();
    };
  }, [isCameraActive, useFrontCamera, context, holiday, isClosed, handleScan]);

  // When camera scanning is turned off, focus input box
  useEffect(() => {
    if (!isCameraActive) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isCameraActive]);

  // Refs to always have latest values inside global listeners (avoids stale closures)
  const handleScanRef = useRef(handleScan);
  const contextRef = useRef(context);
  const studentsRef = useRef(students);
  const staffRef = useRef(staff);

  useEffect(() => { handleScanRef.current = handleScan; }, [handleScan]);
  useEffect(() => { contextRef.current = context; }, [context]);
  useEffect(() => { studentsRef.current = students; }, [students]);
  useEffect(() => { staffRef.current = staff; }, [staff]);

  // Global keydown listener — works even when scan input has no focus
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      // Skip if camera is on, holiday, window closed, or settings open
      if (isCameraActive || holiday || isClosed || showSettings) return;

      const active = document.activeElement;
      const isInputActive = active && (
        active.tagName === 'INPUT' ||
        active.tagName === 'TEXTAREA' ||
        (active as HTMLElement).isContentEditable
      );

      // If our scan input is focused, let it handle naturally via onChange/onKeyDown
      if (active?.id === 'attendance-scan-input') return;

      // If a different input is focused, don't hijack it
      if (isInputActive) return;

      // Ignore modifier combos
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      // Enter key → fire scan with whatever is in the synchronous buffer
      if (e.key === 'Enter') {
        e.preventDefault();
        const val = scanBufferRef.current.trim().toUpperCase();
        if (val) {
          handleScanRef.current(val);
          scanBufferRef.current = '';
          setScanValue('');
        }
        return;
      }

      // Single printable character → append to synchronous buffer AND React state (for UI display)
      if (e.key.length === 1) {
        const char = e.key.toUpperCase();
        if (/^[A-Z0-9-]$/.test(char)) {
          e.preventDefault();

          const ctx = contextRef.current;
          const stuList = studentsRef.current;
          const stfList = staffRef.current;
          const limit = ctx === 'student' ? 12 : 7;
          const current = scanBufferRef.current;

          // If buffer already has a valid ID, block further input
          const isCurrentValid = ctx === 'student'
            ? stuList.some(s => s.id === current)
            : stfList.some(s => s.id === current);

          if (isCurrentValid) return;

          const next = (current + char).slice(0, limit);
          scanBufferRef.current = next;
          setScanValue(next); // mirrors to UI + triggers auto-scan effect
        }
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown);
    };
  // Only re-register when these flags change — refs handle live values
  }, [isCameraActive, holiday, isClosed, showSettings]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVal = e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '');
    const limit = context === 'student' ? 12 : 7;
    const sanitizedVal = newVal.slice(0, limit);

    // If previous value was already a valid complete ID, don't allow changing it to a longer value
    const prevVal = scanValue;
    const isPrevValid = context === 'student'
      ? students.some(s => s.id === prevVal)
      : staff.some(s => s.id === prevVal);

    if (isPrevValid && sanitizedVal.length > prevVal.length) {
      return;
    }

    setScanValue(sanitizedVal);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleScan(scanValue);
  };

  // Auto-scan when typing
  useEffect(() => {
    const val = scanValue.trim().toUpperCase();
    if (!val) return;

    const isValid = context === 'student' 
      ? students.some(s => s.id === val) 
      : staff.some(s => s.id === val);
      
    const hasLongerMatches = context === 'student'
      ? students.some(s => s.id.startsWith(val) && s.id !== val)
      : staff.some(s => s.id.startsWith(val) && s.id !== val);

    if (isValid && !hasLongerMatches) {
      // Perfect match, no ambiguity, submit quickly
      const timer = setTimeout(() => handleScan(val), 200);
      return () => clearTimeout(timer);
    } else if (isValid && hasLongerMatches) {
      // Match found, but could be a prefix of another ID, wait longer
      const timer = setTimeout(() => handleScan(val), 1200);
      return () => clearTimeout(timer);
    }
    // If not a valid ID yet, wait for user to finish typing or press Enter.
  }, [scanValue, handleScan, context, students, staff]);

  const handleContextSwitch = (ctx: Context) => {
    setContext(ctx);
    setScanValue('');
    setLastScanned(null);
  };

  const handleSaveSettings = (s: AttendanceSettings) => {
    setSettings(s);
    saveSettings(s);
    setShowSettings(false);
  };

  const last5 = context === 'student' ? last5Student : last5Teacher;
  const winStart = context === 'student' ? settings.studentWindowStart : settings.teacherWindowStart;
  const winEnd = context === 'student' ? settings.studentWindowEnd : settings.teacherWindowEnd;
  const winStatusColor = windowStatus === 'PRESENT' ? 'text-emerald-600' : windowStatus === 'LATE' ? 'text-amber-600' : 'text-rose-600';
  const winStatusLabel = windowStatus === 'PRESENT' ? 'PRESENT' : windowStatus === 'LATE' ? 'LATE' : 'CLOSED';

  const cardBorderColor =
    !lastScanned ? 'border-l-slate-300' :
    lastScanned.status === 'PRESENT' ? 'border-l-emerald-500' :
    lastScanned.status === 'LATE' ? 'border-l-amber-500' :
    lastScanned.status === 'ALREADY_MARKED' ? 'border-l-blue-500' :
    lastScanned.status === 'NOT_FOUND' ? 'border-l-rose-500' :
    'border-l-slate-300';

  const cardBg =
    !lastScanned ? 'bg-white' :
    lastScanned.status === 'PRESENT' ? 'bg-[#F2FBF5]' :
    lastScanned.status === 'LATE' ? 'bg-[#FFFBF2]' :
    lastScanned.status === 'ALREADY_MARKED' ? 'bg-[#F2F7FB]' :
    lastScanned.status === 'NOT_FOUND' ? 'bg-[#FCF2F2]' :
    'bg-white';

  const avatarColor = lastScanned ? getAvatarColor(lastScanned.name) : { bg: '#F4F6FB', text: '#1B2D5B' };

  return (
    <div className="space-y-5">
      {/* ── Page Header ─────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#1B2D5B] tracking-tight">Mark Attendance</h2>
          <p className="text-xs text-slate-400 mt-0.5 font-medium">Scan or enter ID to record attendance for today</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-white border border-slate-100 rounded-xl px-4 py-2 shadow-sm">
            <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <div className="font-bold text-[#1B2D5B] text-sm tracking-tight font-mono">{formatTime(currentTime)}</div>
              <div className="text-[10px] text-slate-400 font-medium">{formatDate(currentTime)}</div>
            </div>
          </div>
          <button onClick={() => setShowSettings(true)} title="Attendance Settings"
            className="w-10 h-10 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 flex items-center justify-center text-slate-500 hover:text-[#1B2D5B] transition-all shadow-sm cursor-pointer">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </button>
        </div>
      </div>

      {/* ── Holiday Banner ───────────────────────────────────────────────────── */}
      {holiday && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="bg-rose-50 border border-rose-200 rounded-xl px-5 py-4 flex items-center gap-3">
          <span className="text-2xl">🎉</span>
          <div>
            <p className="font-bold text-rose-700 text-sm">Today is a Holiday</p>
            <p className="text-xs text-rose-500 mt-0.5">
              {checkIsSunday() ? 'Sundays are closed. ' : `${today} is marked as a manual holiday. `}
              Attendance scanning is disabled for today.
            </p>
          </div>
        </motion.div>
      )}

      {/* ── Closed Banner ────────────────────────────────────────────────────── */}
      {!holiday && isClosed && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="bg-slate-50 border border-slate-200 rounded-xl px-5 py-4 flex items-center gap-3">
          <span className="text-2xl">🔒</span>
          <div>
            <p className="font-bold text-slate-700 text-sm">Attendance Window Closed for Today</p>
            <p className="text-xs text-slate-500 mt-0.5">
              The mark-attendance window has passed (after {fmt12(settings.lateUntil)}). No new records can be added.
            </p>
          </div>
        </motion.div>
      )}

      {/* ── Main Grid: Left (Controls) | Right (Result Card) ─────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 items-stretch">

        {/* LEFT COLUMN */}
        <div className="lg:col-span-2 space-y-4">

          {/* Context Toggle */}
          <div className="bg-white border border-slate-100 rounded-xl shadow-sm p-1.5 flex gap-1.5">
            {(['student', 'teacher'] as Context[]).map(ctx => (
              <button key={ctx}
                id={`toggle-${ctx}-btn`}
                onClick={() => handleContextSwitch(ctx)}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold transition-all duration-200 cursor-pointer ${
                  context === ctx ? 'bg-[#1B2D5B] text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'
                }`}>
                {ctx === 'student' ? (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                )}
                {ctx === 'student' ? 'Student' : 'Teacher'}
              </button>
            ))}
          </div>

          {/* Scan Input & Camera Scanner Card */}
          <div className="bg-white border border-slate-100 rounded-xl shadow-sm p-5 space-y-4">
            <style>{`
              @keyframes scan {
                0%, 100% { top: 0%; }
                50% { top: 100%; }
              }
              #attendance-qr-reader video {
                width: 100% !important;
                height: 100% !important;
                object-fit: cover !important;
                border-radius: 12px;
              }
              #attendance-qr-reader__scan_region {
                background: transparent !important;
              }
              #attendance-qr-reader {
                border: none !important;
              }
            `}</style>

            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-800 text-sm">
                  {isCameraActive ? 'Camera QR Scanner' : `Scan ${context === 'student' ? 'Student' : 'Teacher'} ID`}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {isCameraActive
                    ? 'Place QR Code in front of the laptop camera'
                    : 'Use physical USB scanner / type ID below'}
                </p>
              </div>
              
              <div className="flex items-center gap-2">
                {/* Switch Camera Button (always visible if camera is active to toggle front/back facing modes) */}
                {isCameraActive && (
                  <button
                    type="button"
                    onClick={() => {
                      setUseFrontCamera(prev => !prev);
                    }}
                    title={`Switch to ${useFrontCamera ? 'Back/Environment' : 'Front/User'} Camera`}
                    className="flex items-center justify-center p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 hover:text-[#1B2D5B] transition-all cursor-pointer shadow-xs"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 8H18.235" />
                    </svg>
                  </button>
                )}

                {/* Toggle camera button */}
                <button
                  type="button"
                  onClick={() => {
                    if (holiday || isClosed) return;
                    setIsCameraActive(prev => !prev);
                  }}
                  disabled={holiday || isClosed}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    holiday || isClosed
                      ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                      : isCameraActive
                        ? 'bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-100 cursor-pointer'
                        : 'bg-emerald-50 border border-emerald-200 text-emerald-600 hover:bg-emerald-100 cursor-pointer'
                  }`}
                >
                  {/* SVG for Camera */}
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    {isCameraActive ? (
                      <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                    ) : (
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                    )}
                  </svg>
                  <span>{isCameraActive ? 'Close' : 'Camera'}</span>
                </button>
              </div>
            </div>

            {isCameraActive && !holiday && !isClosed ? (
              <div className="space-y-3">
                {/* Scanner container */}
                <div
                  id="scanner-viewport-wrapper"
                  className={`w-full aspect-square max-w-[280px] mx-auto bg-slate-950 rounded-2xl overflow-hidden relative border-4 transition-all duration-300 ${
                    justScanned
                      ? 'border-emerald-500 scale-[1.02] shadow-lg shadow-emerald-200/50'
                      : 'border-slate-800'
                  }`}
                >
                  <div id="attendance-qr-reader" className="w-full h-full object-cover" />
                  
                  {/* Viewfinder crosshairs overlays */}
                  <div className="absolute inset-0 border-[24px] border-slate-950/40 pointer-events-none flex items-center justify-center">
                    <div className="w-full h-full border-2 border-dashed border-white/60 rounded-lg relative">
                      {/* Scanning active line animation */}
                      <div className="absolute left-0 right-0 h-0.5 bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,1)] top-0 animate-[scan_2s_ease-in-out_infinite]"></div>
                    </div>
                  </div>
                </div>

                {cameraError && (
                  <p className="text-[10px] text-rose-500 font-bold bg-rose-50 border border-rose-100 rounded-lg p-2 text-center">
                    {cameraError}
                  </p>
                )}

                {typeof window !== 'undefined' && !window.isSecureContext && (
                  <div className="p-3.5 bg-amber-50 border border-amber-200 text-[#856404] text-[10px] rounded-lg space-y-1 text-center font-medium leading-relaxed">
                    <p className="font-bold flex items-center justify-center gap-1">
                      <span className="text-xs">⚠️</span> Mobile Browser Security Warning
                    </p>
                    <p>Mobile browsers block camera access on insecure (HTTP) pages. Please access the system via <strong>HTTPS</strong> (e.g. using ngrok tunnel) to scan QR codes on your phone.</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative">
                  <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8H3m2 8H3m18-8h.01M5 16H3" />
                    </svg>
                  </div>
                  <input
                    ref={inputRef}
                    id="attendance-scan-input"
                    type="text"
                    value={scanValue}
                    onChange={handleInputChange}
                    onKeyDown={handleKeyDown}
                    onBlur={() => {
                      // Auto-refocus so scanner always works even if user clicks elsewhere on the page
                      if (!holiday && !isClosed && !isCameraActive && !showSettings) {
                        setTimeout(() => inputRef.current?.focus(), 10);
                      }
                    }}
                    disabled={holiday || isClosed}
                    maxLength={context === 'student' ? 12 : 7}
                    placeholder={
                      holiday ? 'Scanning disabled (Holiday)' :
                      isClosed ? 'Window closed' :
                      `Scan or Enter ${context === 'student' ? 'Student' : 'Teacher'} ID...`
                    }
                    className={`w-full pl-10 pr-4 py-3 rounded-xl border text-sm font-mono tracking-wider transition-all focus:outline-none ${
                      holiday || isClosed
                        ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                        : 'border-[#1B2D5B]/30 bg-slate-50 focus:bg-white focus:border-[#1B2D5B] text-slate-800'
                    }`}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Time Info Cards */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white border border-slate-100 rounded-xl shadow-sm p-4">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Current Time</p>
              <p className="font-bold text-[#1B2D5B] text-base font-mono mt-1 tabular-nums">{formatTime(currentTime)}</p>
              <p className="text-[10px] text-slate-400 font-medium mt-0.5">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
            </div>
            <div className="bg-white border border-slate-100 rounded-xl shadow-sm p-4">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Attendance Window</p>
              <p className={`font-bold text-sm mt-1 uppercase ${winStatusColor}`}>{winStatusLabel}</p>
              <p className="text-[10px] text-slate-500 font-medium mt-0.5">{fmt12(winStart)} – {fmt12(winEnd)}</p>
              <p className="text-[10px] text-slate-400 mt-0.5">Late till {fmt12(settings.lateUntil)}</p>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Scan Result Card */}
        <div className="lg:col-span-3 h-full">
          <AnimatePresence mode="wait">
            <motion.div
              key={lastScanned ? `${lastScanned.id}-${lastScanned.time}` : 'empty'}
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.25 }}
              className={`relative border border-slate-100 rounded-2xl shadow-sm overflow-hidden h-full min-h-[300px] flex flex-col border-l-[6px] ${cardBorderColor} ${cardBg}`}
            >
              {/* Background Wave Watermark */}
              <div className="absolute right-0 bottom-0 pointer-events-none opacity-[0.03]">
                <svg width="300" height="300" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
                  <path fill="#000000" d="M43.9,-75.7C57,-69.1,67.8,-57.4,75.4,-44.2C83,-31,87.4,-15.5,88.1,0.4C88.8,16.3,85.8,32.6,77.7,46.5C69.6,60.4,56.4,71.9,41.9,80.5C27.4,89.1,11.6,94.8,-3.7,101.4C-19.1,108,-34.1,115.6,-46.8,109.8C-59.5,104,-69.9,84.8,-79.1,68.4C-88.3,52,-96.3,38.4,-97.7,24.3C-99.1,10.2,-93.9,-4.4,-85.9,-16.3C-77.9,-28.2,-67,-37.4,-56,-45.5C-45,-53.6,-33.9,-60.6,-22.1,-67.2C-10.3,-73.8,2.2,-80,15.1,-79.6C28,-79.2,41,-72.2,43.9,-75.7Z" transform="translate(100 100) scale(1.2)" />
                </svg>
              </div>

              {/* Card Header */}
              <div className="relative z-10 flex items-center justify-between px-8 pt-8 pb-4">
                <div className="flex items-center gap-3">
                  {lastScanned && (lastScanned.status === 'PRESENT' || lastScanned.status === 'LATE') ? (
                    <div className={`flex items-center justify-center w-6 h-6 rounded-full text-white ${lastScanned.status === 'PRESENT' ? 'bg-emerald-500' : 'bg-amber-500'}`}>
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                  ) : lastScanned?.status === 'NOT_FOUND' ? (
                    <div className="flex items-center justify-center w-6 h-6 rounded-full bg-rose-500 text-white font-bold text-sm">!</div>
                  ) : (
                    <div className="flex items-center justify-center w-6 h-6 rounded-full bg-slate-300 text-white">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                  )}
                  <span className="text-sm font-black text-slate-800 tracking-wider">LAST SCANNED PERSON</span>
                </div>
                {lastScanned && (
                  <>
                    {(lastScanned.status === 'PRESENT' || lastScanned.status === 'LATE') && (
                      <span className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest ${
                        lastScanned.status === 'PRESENT'
                          ? 'bg-emerald-100/50 text-emerald-600'
                          : 'bg-amber-100/50 text-amber-600'
                      }`}>{lastScanned.status}</span>
                    )}
                    {lastScanned.status === 'NOT_FOUND' && (
                      <span className="px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest bg-rose-100/50 text-rose-600">Not Found</span>
                    )}
                    {lastScanned.status === 'ALREADY_MARKED' && (
                      <span className="px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest bg-blue-100/50 text-blue-600">Already Marked</span>
                    )}
                  </>
                )}
              </div>

              {/* Card Body */}
              <div className="relative z-10 flex-1 flex items-center px-8 pt-4 pb-10 gap-10">
                {!lastScanned ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center py-10 gap-4">
                    <div className="w-24 h-24 rounded-full bg-slate-100/50 border-4 border-white flex items-center justify-center shadow-sm">
                      <svg className="w-10 h-10 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8H3m2 8H3m18-8h.01M5 16H3" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-slate-500 font-bold text-base">Awaiting Scan</p>
                      <p className="text-slate-400 text-sm mt-1">Scan an ID card or type an ID above</p>
                    </div>
                  </div>
                ) : lastScanned.status === 'NOT_FOUND' ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center py-10 gap-4">
                    <div className="w-24 h-24 rounded-full bg-rose-100/50 border-4 border-white flex items-center justify-center text-4xl font-black text-rose-500 shadow-sm">?</div>
                    <div>
                      <p className="font-black text-slate-800 text-2xl">ID Not Found</p>
                      <p className="text-rose-500 text-base font-mono font-bold mt-2">{lastScanned.id}</p>
                      <p className="text-slate-500 text-sm mt-1">This ID is not registered in the system</p>
                    </div>
                  </div>
                ) : lastScanned.status === 'ALREADY_MARKED' ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center py-10 gap-4">
                    <div className="w-24 h-24 rounded-full bg-blue-100/50 border-4 border-white flex items-center justify-center shadow-sm">
                      <svg className="w-12 h-12 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <p className="font-black text-slate-800 text-2xl">Already Marked</p>
                      <p className="text-blue-500 text-base font-mono font-bold mt-2">{lastScanned.id}</p>
                      <p className="text-slate-500 text-sm mt-1">Attendance already recorded for today</p>
                    </div>
                  </div>
                ) : lastScanned.status === 'HOLIDAY' || lastScanned.status === 'CLOSED' ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center py-10 gap-4">
                    <div className="w-24 h-24 rounded-full bg-slate-100/50 border-4 border-white flex items-center justify-center text-4xl shadow-sm">
                      {lastScanned.status === 'HOLIDAY' ? '🎉' : '🔒'}
                    </div>
                    <p className="font-black text-slate-800 text-2xl">
                      {lastScanned.status === 'HOLIDAY' ? 'Holiday — Scanning Disabled' : 'Window Closed'}
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="shrink-0 flex items-center justify-center">
                      <div className="w-[140px] h-[140px] rounded-full bg-[#1B2D5B]/10 border-[6px] border-white flex flex-col items-center justify-end overflow-hidden shadow-sm relative pt-4">
                        <div className="w-12 h-12 rounded-full bg-[#1B2D5B] mb-1 z-10"></div>
                        <div className="w-[120px] h-16 bg-[#1B2D5B] rounded-t-full z-10"></div>
                      </div>
                    </div>
                    <div className="flex-1 space-y-4 pt-2">
                      <h3 className="font-black text-[#1B2D5B] text-2xl tracking-tight">{lastScanned.name}</h3>
                      <div className="space-y-3 text-sm text-slate-700">
                        <div className="flex items-center gap-2">
                          <span className="w-24">ID:</span>
                          <span className="font-mono text-slate-600">{lastScanned.id}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="w-24">{context === 'student' ? 'Class:' : 'Role:'}</span>
                          <span className="text-slate-600">{lastScanned.extraInfo.split('-')[0].trim()}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="w-24">Scan Time:</span>
                          <span className="font-bold text-slate-800">{lastScanned.time}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="w-24">Date:</span>
                          <span className="text-slate-600">{lastScanned.date}</span>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* ── Last 5 Scanned List ──────────────────────────────────────────────── */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <h4 className="font-bold text-slate-700 text-sm uppercase tracking-wider">Last 5 Scanned (Today)</h4>
          </div>
          <span className="text-xs font-semibold text-slate-400">
            {context === 'student' ? 'Student' : 'Teacher'} Session · {last5.length} record{last5.length !== 1 ? 's' : ''}
          </span>
        </div>

        {last5.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center text-center gap-2">
            <svg className="w-8 h-8 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <p className="text-sm text-slate-400 font-semibold">No scans yet for this session</p>
            <p className="text-xs text-slate-300">Scan an ID to see records appear here</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-100">
                  <th className="px-5 py-3 font-bold text-slate-400 uppercase tracking-widest w-10">#</th>
                  <th className="px-5 py-3 font-bold text-slate-400 uppercase tracking-widest w-16">Photo</th>
                  <th className="px-5 py-3 font-bold text-slate-400 uppercase tracking-widest">Name</th>
                  <th className="px-5 py-3 font-bold text-slate-400 uppercase tracking-widest">
                    {context === 'student' ? 'ID / Class' : 'ID / Role'}
                  </th>
                  <th className="px-5 py-3 font-bold text-slate-400 uppercase tracking-widest">Time</th>
                  <th className="px-5 py-3 font-bold text-slate-400 uppercase tracking-widest text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                <AnimatePresence initial={false}>
                  {last5.map((rec, idx) => {
                    const col = getAvatarColor(rec.name);
                    return (
                      <motion.tr
                        key={rec.scanKey}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        transition={{ duration: 0.2 }}
                        className="hover:bg-slate-50/50 transition-colors"
                      >
                        <td className="px-5 py-3.5 font-bold text-slate-400">{idx + 1}</td>
                        <td className="px-5 py-3.5">
                          <div
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[11px] font-black"
                            style={{ backgroundColor: col.bg, color: col.text }}
                          >
                            {rec.initials}
                          </div>
                        </td>
                        <td className="px-5 py-3.5 font-semibold text-slate-800">{rec.name}</td>
                        <td className="px-5 py-3.5">
                          <span className="font-mono font-bold text-slate-700">{rec.id}</span>
                          <span className="mx-1.5 text-slate-300">•</span>
                          <span className="text-slate-500">{rec.extraInfo.split('-')[0].trim()}</span>
                        </td>
                        <td className="px-5 py-3.5 font-mono font-semibold text-slate-600">{rec.time}</td>
                        <td className="px-5 py-3.5 text-right">
                          <StatusBadge status={rec.status} />
                        </td>
                      </motion.tr>
                    );
                  })}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Settings Modal ───────────────────────────────────────────────────── */}
      <AnimatePresence>
        {showSettings && (
          <SettingsModal
            settings={settings}
            onClose={() => setShowSettings(false)}
            onSave={handleSaveSettings}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
