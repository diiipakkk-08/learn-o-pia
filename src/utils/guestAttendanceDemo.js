export const GUEST_DEMO_ROUTINE = {
  Monday: [
    { id: 'guest-demo-mon-dsa', subject: 'Data Structures', startTime24: '09:30', durationHours: 1, durationMins: 30, startTime: '09:30 AM', endTime: '11:00 AM', room: 'Lab 3', isLab: true, points: 2, minTarget: 75 },
    { id: 'guest-demo-mon-dbms', subject: 'Database Systems', startTime24: '11:15', durationHours: 1, durationMins: 0, startTime: '11:15 AM', endTime: '12:15 PM', room: 'Room 402', isLab: false, points: 1, minTarget: 75 },
  ],
  Tuesday: [
    { id: 'guest-demo-tue-networks', subject: 'Computer Networks', startTime24: '10:00', durationHours: 1, durationMins: 0, startTime: '10:00 AM', endTime: '11:00 AM', room: 'Room 201', isLab: false, points: 1, minTarget: 75 },
    { id: 'guest-demo-tue-math', subject: 'Discrete Mathematics', startTime24: '13:00', durationHours: 1, durationMins: 0, startTime: '01:00 PM', endTime: '02:00 PM', room: 'Room 105', isLab: false, points: 1, minTarget: 75 },
  ],
  Wednesday: [
    { id: 'guest-demo-wed-os', subject: 'Operating Systems', startTime24: '09:00', durationHours: 1, durationMins: 30, startTime: '09:00 AM', endTime: '10:30 AM', room: 'Room 304', isLab: false, points: 1, minTarget: 75 },
  ],
  Thursday: [
    { id: 'guest-demo-thu-oop', subject: 'Object Oriented Programming', startTime24: '10:30', durationHours: 1, durationMins: 30, startTime: '10:30 AM', endTime: '12:00 PM', room: 'Software Lab', isLab: true, points: 2, minTarget: 75 },
    { id: 'guest-demo-thu-design', subject: 'Software Design', startTime24: '13:00', durationHours: 1, durationMins: 0, startTime: '01:00 PM', endTime: '02:00 PM', room: 'Room 302', isLab: false, points: 1, minTarget: 75 },
  ],
  Friday: [
    { id: 'guest-demo-fri-web', subject: 'Web Development', startTime24: '11:00', durationHours: 2, durationMins: 0, startTime: '11:00 AM', endTime: '01:00 PM', room: 'Web Lab 1', isLab: true, points: 2, minTarget: 75 },
  ],
  Saturday: [],
  Sunday: [],
};

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const formatLocalDate = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export function createGuestAttendanceDemo(now = new Date()) {
  const logs = {};
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const firstDate = new Date(today);
  firstDate.setDate(firstDate.getDate() - 35);
  let sessionNumber = 0;

  for (let date = firstDate; date < today; date.setDate(date.getDate() + 1)) {
    const day = DAY_NAMES[date.getDay()];
    const classes = GUEST_DEMO_ROUTINE[day] || [];
    if (!classes.length) continue;

    const recordedClasses = {};
    for (const item of classes) {
      sessionNumber += 1;
      if (sessionNumber % 17 === 0) {
        recordedClasses[item.id] = 'cancelled';
      } else if (sessionNumber % 13 === 0) {
        recordedClasses[item.id] = 'massbunk';
      } else if (sessionNumber % 9 === 0) {
        recordedClasses[item.id] = 'absent';
      } else {
        recordedClasses[item.id] = 'attended';
      }
    }

    logs[formatLocalDate(date)] = { isHoliday: false, classes: recordedClasses, extraClasses: [] };
  }

  return { routine: GUEST_DEMO_ROUTINE, logs };
}

const LEGACY_SAMPLE_IDS = new Set([
  'cls-mon-0', 'cls-mon-1', 'cls-tue-0', 'cls-tue-1', 'cls-wed-0', 'cls-wed-1',
  'cls-thu-0', 'cls-thu-1', 'cls-fri-0', 'cls-fri-1',
]);

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function ensureGuestAttendanceDemo() {
  if (typeof window === 'undefined') return createGuestAttendanceDemo();

  const routineKey = 'learnopia_attendance_routine_guest';
  const logsKey = 'learnopia_attendance_logs_guest';
  const seededKey = 'learnopia_guest_attendance_demo_seeded_v1';
  const savedRoutine = readJson(routineKey, null);
  const savedLogs = readJson(logsKey, {});
  const hasStudentClasses = savedRoutine && Object.values(savedRoutine).some((classes) =>
    Array.isArray(classes) && classes.some((item) => item && !LEGACY_SAMPLE_IDS.has(item.id))
  );
  const hasSavedSessions = savedLogs && typeof savedLogs === 'object' && Object.keys(savedLogs).length > 0;

  if (localStorage.getItem(seededKey) !== 'true' && !hasStudentClasses && !hasSavedSessions) {
    const demo = createGuestAttendanceDemo();
    localStorage.setItem(routineKey, JSON.stringify(demo.routine));
    localStorage.setItem(logsKey, JSON.stringify(demo.logs));
    localStorage.setItem(seededKey, 'true');
    return demo;
  }

  if (localStorage.getItem(seededKey) !== 'true') {
    localStorage.setItem(seededKey, 'true');
  }

  return {
    routine: savedRoutine || GUEST_DEMO_ROUTINE,
    logs: savedLogs || {},
  };
}
