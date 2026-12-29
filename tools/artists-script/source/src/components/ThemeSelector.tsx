import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Palette, Check } from 'lucide-react';
import { themes, type Theme } from '../themes';
import { Tooltip } from './Tooltip';

interface ThemeSelectorProps {
  currentTheme: Theme;
  onSelect: (theme: Theme) => void;
  id?: string;
  align?: 'left' | 'right';
}

export const ThemeSelector: React.FC<ThemeSelectorProps> = ({ 
  currentTheme, 
  onSelect, 
  id = 'theme-palette-button',
  align = 'right'
}) => {
  const [isOpen, setIsOpen] = React.useState(false);

  return (
    <div className="relative">
      <Tooltip content="Change Palette">
        <Palette 
          id={id}
          size={20} 
          className={`cursor-pointer hover:opacity-50 transition-opacity ${isOpen ? 'opacity-50' : ''}`} 
          onClick={() => setIsOpen(!isOpen)}
        />
      </Tooltip>
      
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className={`absolute top-12 ${align === 'right' ? '-right-4 sm:right-0' : '-left-4' } bg-paper border border-ink/10 shadow-2xl p-4 rounded-2xl min-w-[240px] space-y-4 z-[100]`}
          >
            <p className="text-[10px] font-bold uppercase tracking-widest opacity-40 px-2 text-ink">Select Mood</p>
            <div className="space-y-1">
              {themes.map((theme) => (
                <button
                  key={theme.id}
                  onClick={() => {
                    onSelect(theme);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between p-2 rounded-lg text-xs font-serif transition-colors hover:bg-ink/5 text-ink ${currentTheme.id === theme.id ? 'bg-ink/5' : ''}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex gap-0.5">
                      <div className="w-3 h-3 rounded-full border border-ink/10" style={{ backgroundColor: theme.paper }} />
                      <div className="w-3 h-3 rounded-full border border-ink/10" style={{ backgroundColor: theme.ink }} />
                    </div>
                    <span>{theme.name}</span>
                  </div>
                  {currentTheme.id === theme.id && <Check size={12} />}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
