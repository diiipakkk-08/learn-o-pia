import React from 'react';
import { BookOpen, GraduationCap, CalendarCheck2, FolderOpen, Layers } from 'lucide-react';

/**
 * Mobile bottom navigation bar: frequent study destinations with >= 44px touch targets
 * and safe-area clearance.
 */
export default function MobileBottomNav({ currentView, setCurrentView, cinemaMode = false }) {
  const items = [
    { id: 'my-learning', label: 'Dashboard', icon: GraduationCap, match: ['my-learning'] },
    { id: 'learning', label: 'Courses', icon: BookOpen, match: ['learning', 'learning-player'] },
    { id: 'attendance', label: 'Attendance', icon: CalendarCheck2, match: ['attendance'] },
    { id: 'resources', label: 'Resources', icon: FolderOpen, match: ['resources'] },
    { id: 'studio', label: 'Studio', icon: Layers, match: ['studio'] },
  ];

  return (
    <nav
      aria-label="Primary mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-surface shadow-[0_-5px_18px_rgba(20,20,22,0.08)] px-1.5 pt-1 pb-[max(4px,env(safe-area-inset-bottom))]"
    >
      <div className="grid grid-cols-5 gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = item.match.includes(currentView);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setCurrentView?.(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[48px] px-0.5 py-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                isActive
                  ? (cinemaMode ? 'bg-accent-plum text-ink font-semibold' : 'bg-caution text-ink font-semibold')
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <Icon size={18} strokeWidth={isActive ? 2.25 : 1.75} aria-hidden="true" />
              <span className="text-[10.5px] tracking-[-0.02em] leading-tight whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
