import React, { useEffect, useState } from 'react';
import LucideIcon from '@/components/react/LucideIcon';

const THEME_KEY = 'tsb:theme';

export default function TopBarControls() {
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));
  }, []);

  const toggleTheme = () => {
    const dark = document.documentElement.classList.toggle('dark');
    setIsDark(dark);
    window.localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="size-10 inline-grid place-items-center text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-green-400 hover:bg-gray-300 dark:hover:bg-[#222] transition-colors cursor-pointer"
      title={isDark ? '切换至浅色' : '切换至深色'}
      aria-label="Toggle Theme"
      aria-pressed={isDark}
    >
      <LucideIcon name={isDark ? 'sun' : 'moon'} size={18} />
    </button>
  );
}
