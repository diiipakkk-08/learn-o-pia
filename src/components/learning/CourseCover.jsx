import React from 'react';

function getSubjectStyle(title = '', category = '') {
  const classify = (subject) => {
    if (/math|calculus|algebra|statistics|probability|geometry/.test(subject)) return 'math';
    if (/physics|chemistry|biology|science|optics/.test(subject)) return 'science';
    if (/computer|computing|program|algorithm|data structure|web|software|network|database|java|operating/.test(subject)) return 'computing';
    if (/electr|circuit|mechanic|civil|engineering|drawing|cad|microprocessor/.test(subject)) return 'engineering';
    return null;
  };
  return classify(title.toLowerCase()) || classify((category || '').toLowerCase()) || 'general';
}

const SUBJECT_LABELS = {
  math: 'Mathematics',
  science: 'Science',
  engineering: 'Engineering',
  computing: 'Computing',
  general: 'Academic studies'
};

function getDiagram(subject, title) {
  const name = (title || '').toLowerCase();
  if (/web|frontend|javascript|react|html|css/.test(name)) return 'code';
  if (/database|sql|dbms/.test(name)) return 'database';
  if (/network|communication/.test(name)) return 'network';
  if (/linear algebra|matrix|matrices/.test(name) && !/calculus/.test(name)) return 'matrix';
  if (/discrete|graph theory/.test(name)) return 'network';
  if (/chemistry|chemical/.test(name)) return 'flask';
  if (/circuit|electr|microprocessor|digital logic/.test(name)) return 'circuit';
  return subject;
}

function SubjectDiagram({ subject, nodeFill }) {
  if (subject === 'code') return (
    <g fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <rect x="25" y="25" width="142" height="92" rx="8" />
      <path d="M25 43h142M68 62L53 79l15 17m56-34 15 17-15 17m-20-39-16 46" />
      <g fill="currentColor" stroke="none"><circle cx="36" cy="34" r="2.5" /><circle cx="45" cy="34" r="2.5" /><circle cx="54" cy="34" r="2.5" /></g>
    </g>
  );
  if (subject === 'database') return (
    <g fill="none" stroke="currentColor" strokeWidth="2.4">
      <ellipse cx="96" cy="35" rx="48" ry="17" />
      <path d="M48 35v67c0 23 96 23 96 0V35M48 57c0 23 96 23 96 0M48 80c0 23 96 23 96 0" />
    </g>
  );
  if (subject === 'network') return (
    <g fill="none" stroke="currentColor" strokeWidth="2.3">
      <path d="M50 39l49-16 45 33-25 52-63 1-6-70 69 69m-63 1 43-86 45 33-88 53" opacity=".75" />
      {[[50, 39], [99, 23], [144, 56], [119, 108], [56, 109]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="7" fill={nodeFill} />
      ))}
    </g>
  );
  if (subject === 'matrix') return (
    <g fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
      <path d="M49 25H38v94h11m94-94h11v94h-11" />
      {[[68, 49], [96, 49], [124, 49], [68, 73], [96, 73], [124, 73], [68, 97], [96, 97], [124, 97]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="4" fill="currentColor" />
      ))}
    </g>
  );
  if (subject === 'flask') return (
    <g fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M75 18h42m-34 0v38L49 108c-4 7 0 13 8 13h78c8 0 12-6 8-13l-34-52V18M65 89h62" />
      <circle cx="88" cy="100" r="4" /><circle cx="108" cy="80" r="3" />
    </g>
  );
  if (subject === 'circuit') return (
    <g fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <rect x="60" y="36" width="72" height="68" rx="7" />
      <rect x="76" y="51" width="40" height="38" rx="3" />
      <path d="M72 24v12m16-12v12m16-12v12m16-12v12M72 104v12m16-12v12m16-12v12m16-12v12M48 48h12m-12 16h12m-12 16h12m-12 16h12m72-48h12m-12 16h12m-12 16h12m-12 16h12" />
    </g>
  );
  if (subject === 'math') return (
    <g fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
      <path d="M28 111H166M48 128V17" opacity=".55" />
      <path d="M30 100C57 100 63 87 78 62S113 19 155 24" />
      <path d="M48 96H142V111H48Z" fill="currentColor" opacity=".12" stroke="none" />
      <circle cx="78" cy="62" r="4" fill="currentColor" />
      <circle cx="125" cy="27" r="4" fill="currentColor" />
    </g>
  );
  if (subject === 'science') return (
    <g fill="none" stroke="currentColor" strokeWidth="2.2">
      <ellipse cx="96" cy="70" rx="60" ry="23" />
      <ellipse cx="96" cy="70" rx="60" ry="23" transform="rotate(60 96 70)" />
      <ellipse cx="96" cy="70" rx="60" ry="23" transform="rotate(120 96 70)" />
      <circle cx="96" cy="70" r="6" fill="currentColor" />
      <circle cx="150" cy="60" r="4" fill="currentColor" />
    </g>
  );
  if (subject === 'engineering') return (
    <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round">
      <path d="M46 43L98 18l52 25-52 26zM46 43v53l52 26 52-26V43M98 69v53" />
      <path d="M36 104l62 31 62-31M39 31l58-28 62 31" strokeDasharray="4 5" opacity=".65" />
      <path d="M70 55v52M123 55v52" opacity=".45" />
    </g>
  );
  if (subject === 'computing') return (
    <g fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M95 33L58 72m37-39 37 39M58 72l-20 30m20-30 21 30m53-30 21 30" opacity=".75" />
      {[[95, 25], [58, 70], [132, 70], [38, 109], [79, 109], [153, 109]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="8" fill={nodeFill} />
      ))}
    </g>
  );
  return (
    <g fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round">
      <path d="M35 37c25-7 43-3 61 9 18-12 36-16 61-9v68c-24-5-44-2-61 10-17-12-37-15-61-10zM96 46v69" />
      <path d="M48 52c15-3 28 0 38 6m-38 8c15-3 28 0 38 6m-38 8c15-3 28 0 38 6m20-28c10-6 23-9 38-6m-38 20c10-6 23-9 38-6m-38 20c10-6 23-9 38-6" opacity=".6" />
    </g>
  );
}

/**
 * Editorial monochrome course subject cover rendered purely with approved CSS palette tokens.
 */
export default function CourseCover({ title, category, thumbnailUrl, compact = false }) {
  const subject = getSubjectStyle(title, category);
  const usesPageBg = subject === 'science' || subject === 'engineering';
  const nodeFill = usesPageBg ? 'var(--bg-canvas)' : 'var(--bg-surface)';

  return (
    <div
      className={`course-cover course-cover--${subject} ${compact ? 'course-cover--compact' : ''}`}
      aria-hidden="true"
    >
      {thumbnailUrl && <img src={thumbnailUrl} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" onError={(event) => { event.currentTarget.style.display = 'none'; }} />}
      {!compact && <span className="course-cover__label">{SUBJECT_LABELS[subject]}</span>}
      {!thumbnailUrl && <svg viewBox="0 0 192 140" className="course-cover__diagram">
        <SubjectDiagram subject={getDiagram(subject, title)} nodeFill={nodeFill} />
      </svg>}
    </div>
  );
}
