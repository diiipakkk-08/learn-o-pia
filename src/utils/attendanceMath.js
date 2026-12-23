/**
 * Predictive Attendance Math
 * Strictly matches SRS.md and DESIGN.md specifications
 */

export function calculateAttendanceMetrics(attended, total, targetRatio = 0.75) {
  if (total === 0) {
    return {
      percentage: '—',
      isSafe: null,
      status: 'neutral',
      canMiss: 0,
      needToAttend: 0,
      pillText: 'No classes logged yet',
      detailText: 'Log your classes in Attendance to track your 75% target'
    };
  }

  const currentRatio = attended / total;
  const percentage = (currentRatio * 100).toFixed(1);

  if (currentRatio >= targetRatio) {
    // Formula: floor((Attended - (Target * Total)) / Target)
    const canMiss = Math.floor((attended - targetRatio * total) / targetRatio);
    return {
      percentage,
      isSafe: true,
      status: 'safe',
      canMiss,
      needToAttend: 0,
      pillText: `${percentage}% Safe • Can miss ${canMiss} ${canMiss === 1 ? 'class' : 'classes'}`,
      detailText: `Currently above ${(targetRatio * 100).toFixed(0)}% attendance threshold`
    };
  } else {
    // Formula: ceil(((Target * Total) - Attended) / (1 - Target))
    const needToAttend = Math.max(1, Math.ceil((targetRatio * total - attended) / (1 - targetRatio)));
    return {
      percentage,
      isSafe: false,
      status: 'alert',
      canMiss: 0,
      needToAttend,
      pillText: `${percentage}% Alert • Attend next ${needToAttend}`,
      detailText: `Attend next ${needToAttend} consecutive ${needToAttend === 1 ? 'class' : 'classes'} to hit ${(targetRatio * 100).toFixed(0)}%`
    };
  }
}

/**
 * Get synchronized live attendance analytics snapshot from localStorage
 * so that Dashboard, Tracker, and Analytics ALWAYS report identical values.
 */
export function getLiveAttendanceSummary(userId = 'guest') {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`learnopia_attendance_analytics_${userId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.percentage !== 'undefined') {
        const attended = Number(parsed.attended) || 0;
        const total = Number(parsed.total) || 0;
        if (total <= 0) {
          return calculateAttendanceMetrics(0, 0, 0.75);
        }
        const pctNum = parseFloat(parsed.percentage);
        const math = calculateAttendanceMetrics(attended, total, 0.75);
        return {
          ...math,
          percentage: !isNaN(pctNum) ? pctNum.toFixed(1) : math.percentage,
          attended,
          total,
          isSafe: !isNaN(pctNum) ? pctNum >= 75 : math.isSafe
        };
      }
    }
  } catch {}
  return null;
}
