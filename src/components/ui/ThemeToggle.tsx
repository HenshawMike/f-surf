import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../app/ThemeContext';

interface ThemeToggleProps {
  compact?: boolean;
}

export function ThemeToggle({ compact = true }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';

  if (compact) {
    return (
      <button
        type="button"
        className="icon-btn"
        aria-label={label}
        aria-pressed={isDark}
        onClick={toggleTheme}
        title={label}
      >
        {isDark ? <Sun size={18} strokeWidth={2.5} aria-hidden="true" /> : <Moon size={18} strokeWidth={2.5} aria-hidden="true" />}
      </button>
    );
  }

  return (
    <button
      type="button"
      className="btn btn-secondary"
      aria-label={label}
      aria-pressed={isDark}
      onClick={toggleTheme}
    >
      {isDark ? <Sun size={16} strokeWidth={2.5} aria-hidden="true" /> : <Moon size={16} strokeWidth={2.5} aria-hidden="true" />}
      {isDark ? 'Light mode' : 'Dark mode'}
    </button>
  );
}
