import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Download, Book as BookIcon, Printer, ArrowRight } from 'lucide-react';
import { artists } from '../data';
import { Tooltip } from './Tooltip';

interface BookViewProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BookView: React.FC<BookViewProps> = ({ isOpen, onClose }) => {
  const categories = ['Bauhaus', 'Modernist', 'Symbolism', 'Renaissance'] as const;

  const handlePrint = () => {
    window.print();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] bg-paper text-ink overflow-y-auto selection:bg-ink selection:text-paper"
        >
          {/* Controls Bar */}
          <div className="sticky top-0 z-50 bg-paper/80 backdrop-blur-md border-b border-ink/10 px-6 py-4 flex items-center justify-between print:hidden">
            <div className="flex items-center gap-3">
              <BookIcon size={18} className="opacity-60" />
              <span className="text-[10px] uppercase font-bold tracking-[0.3em]">Manuscript v1.0</span>
            </div>
            <div className="flex items-center gap-4">
              <Tooltip content="Print to PDF">
                <button 
                  onClick={handlePrint}
                  className="p-2 hover:bg-ink hover:text-paper rounded-full transition-all"
                >
                  <Printer size={18} />
                </button>
              </Tooltip>
              <Tooltip content="Close Reading Mode">
                <button 
                  onClick={onClose}
                  className="p-2 hover:bg-ink hover:text-paper rounded-full transition-all"
                >
                  <X size={18} />
                </button>
              </Tooltip>
            </div>
          </div>

          {/* Book Content */}
          <div className="max-w-3xl mx-auto px-8 py-24 sm:py-32 space-y-32">
            {/* Title Page */}
            <section className="text-center space-y-12 min-h-[70vh] flex flex-col justify-center border-b border-ink/10 pb-24">
              <div className="space-y-4">
                <p className="text-[10px] uppercase font-bold tracking-[0.5em] opacity-40">A Visual Theory Study Guide</p>
                <h1 className="text-6xl sm:text-8xl font-serif tracking-tighter leading-none italic">
                  The Artist's Script
                </h1>
              </div>
              <div className="w-16 h-[1px] bg-ink/20 mx-auto" />
              <p className="text-lg font-serif max-w-md mx-auto opacity-70 italic">
                Independent summaries and interactive studies of visual theory. Not a reproduction of the books named in this guide.
              </p>
              <div className="pt-12 text-[10px] uppercase font-bold tracking-widest opacity-40">
                KAI Minis · Study edition
              </div>
            </section>

            {/* Table of Contents */}
            <section className="space-y-12 py-12 page-break-after">
              <h2 className="text-xs uppercase font-bold tracking-[0.4em] border-b border-ink/10 pb-4">Index of Movements</h2>
              <div className="space-y-4">
                {categories.map((cat, idx) => (
                  <div key={cat} className="flex items-baseline justify-between group">
                    <div className="flex items-center gap-4">
                      <span className="text-[10px] font-mono opacity-40">0{idx + 1}</span>
                      <span className="text-xl font-serif">{cat} Masters</span>
                    </div>
                    <div className="flex-1 mx-4 border-b border-dotted border-ink/20" />
                    <span className="text-[10px] font-mono opacity-40">SEC.{cat.toUpperCase()}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Content per Category */}
            {categories.map((category, idx) => (
              <div key={category} className="space-y-24 pt-12">
                <div className="space-y-4 border-b border-ink/10 pb-8">
                  <span className="text-[10px] uppercase font-bold tracking-[0.4em] opacity-30">Movement 0{idx + 1}</span>
                  <h2 className="text-5xl font-serif italic tracking-tight">{category}</h2>
                </div>

                <div className="space-y-32">
                  {artists
                    .filter((a) => a.category === category)
                    .map((artist) => (
                      <article key={artist.id} className="space-y-12 page-break-inside-avoid">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                          <div className="col-span-1">
                            <h3 className="text-2xl font-serif leading-tight">{artist.name}</h3>
                            <p className="text-[10px] uppercase font-bold tracking-widest opacity-40 mt-2">
                              {artist.book}
                            </p>
                          </div>
                          <div className="col-span-3 space-y-8">
                            <p className="text-xl font-serif leading-relaxed text-ink/80">
                              {artist.description}
                            </p>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-8 border-t border-ink/5">
                              <div className="space-y-4">
                                <h4 className="text-[10px] uppercase font-bold tracking-widest opacity-40">Theoretical Core</h4>
                                <ul className="space-y-6">
                                  {artist.pillars.map((pillar, i) => (
                                    <li key={i} className="space-y-1">
                                      <span className="text-xs font-bold uppercase tracking-wider block">{pillar.name}</span>
                                      <p className="text-sm font-serif opacity-60 leading-relaxed italic">{pillar.description}</p>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                              <div className="space-y-4">
                                <h4 className="text-[10px] uppercase font-bold tracking-widest opacity-40">The Visual Lexicon</h4>
                                <p className="text-sm font-serif leading-relaxed italic opacity-60">
                                  {artist.styleDescription}
                                </p>
                                <div className="flex gap-2 pt-2">
                                  {artist.palette.map((color, i) => (
                                    <div 
                                      key={i} 
                                      className="w-8 h-8 rounded border border-ink/10" 
                                      style={{ backgroundColor: color }} 
                                    />
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </article>
                    ))}
                </div>
              </div>
            ))}

            {/* Colophon */}
            <section className="pt-48 pb-12 text-center space-y-8 border-t border-ink/10">
              <div className="inline-block p-4 border border-ink/10 bg-ink/5 rounded-full">
                <BookIcon size={32} className="opacity-20" />
              </div>
              <div className="space-y-2">
                <p className="text-[10px] uppercase font-bold tracking-[0.5em] opacity-40">The End</p>
                <p className="text-sm font-serif italic opacity-60 max-w-sm mx-auto leading-relaxed">
                  "Art does not reproduce the visible; rather, it makes visible."
                </p>
              </div>
            </section>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
