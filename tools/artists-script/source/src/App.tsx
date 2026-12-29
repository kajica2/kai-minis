import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import { artists, type Artist } from './data';
import { themes, type Theme } from './themes';
import { ArtistCard } from './components/ArtistCard';
import { ArtistDetail } from './components/ArtistDetail';
import { AlbersLab } from './components/AlbersLab';
import { KandinskyLab } from './components/KandinskyLab';
import { DaVinciLab } from './components/DaVinciLab';
import { SymbolismLab } from './components/SymbolismLab';
import { CategoryBackground } from './components/CategoryBackground';
import { ThemeSelector } from './components/ThemeSelector';
import { BookView } from './components/BookView';
import { Tooltip } from './components/Tooltip';
import { FavoritesModal } from './components/FavoritesModal';
import { Info, ChevronDown, Check, Heart, BookOpen, X as CloseIcon } from 'lucide-react';

export default function App() {
  const [selectedArtist, setSelectedArtist] = useState<Artist | null>(null);
  const [currentTheme, setCurrentTheme] = useState<Theme>(themes[0]);
  const [sectionThemes, setSectionThemes] = useState<Record<string, Theme>>({});
  const [favorites, setFavorites] = useState<string[]>([]);
  const [isBookOpen, setIsBookOpen] = useState(false);
  const [isFavoritesOpen, setIsFavoritesOpen] = useState(false);
  
  const { scrollYProgress } = useScroll();

  const toggleFavorite = (artistId: string) => {
    setFavorites(prev => 
      prev.includes(artistId) 
        ? prev.filter(id => id !== artistId) 
        : [...prev, artistId]
    );
  };

  const favoriteArtists = artists.filter(artist => favorites.includes(artist.id));

  useEffect(() => {
    document.documentElement.style.setProperty('--paper', currentTheme.paper);
    document.documentElement.style.setProperty('--ink', currentTheme.ink);
    document.documentElement.style.setProperty('--accent', currentTheme.accent);
  }, [currentTheme]);
  const opacity = useTransform(scrollYProgress, [0, 0.2], [1, 0]);
  const scale = useTransform(scrollYProgress, [0, 0.2], [1, 0.95]);

  return (
    <div className="min-h-screen selection:bg-accent selection:text-paper" style={{ '--paper': currentTheme.paper, '--ink': currentTheme.ink, '--accent': currentTheme.accent } as React.CSSProperties}>
      {/* Navigation */}
      <nav className="fixed top-0 left-0 w-full z-40 px-6 py-8 flex justify-between items-center pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-4">
          <span className="text-xs font-bold uppercase tracking-[0.5em] mix-blend-difference">The Artist's Script</span>
          <span className="text-[10px] font-mono border border-ink/20 px-2 py-0.5 rounded-full text-ink opacity-60 mix-blend-difference">v3.0</span>
        </div>
        <div className="flex gap-4 sm:gap-8 pointer-events-auto mix-blend-difference relative">
          <Tooltip content="Saved Manifestos">
            <button 
              onClick={() => setIsFavoritesOpen(true)}
              className="p-1 hover:opacity-50 transition-opacity"
            >
              <Heart size={20} className={favorites.length > 0 ? "fill-current" : ""} />
            </button>
          </Tooltip>
          <Tooltip content="Read Manuscript">
            <button 
              onClick={() => setIsBookOpen(true)}
              className="p-1 hover:opacity-50 transition-opacity"
            >
              <BookOpen size={20} />
            </button>
          </Tooltip>
          <ThemeSelector 
            currentTheme={currentTheme}
            onSelect={setCurrentTheme}
          />
        </div>
      </nav>

      {/* Hero Section v3 */}
      <section className="relative h-screen flex flex-col md:flex-row items-center justify-between text-left px-6 md:px-24 overflow-hidden border-b border-ink/10">
        <motion.div style={{ opacity, scale }} className="w-full md:w-1/2 space-y-12 z-10 pt-24 md:pt-0">
          <div className="space-y-6">
            <motion.div 
               initial={{ width: 0 }}
               animate={{ width: "3rem" }}
               transition={{ duration: 1.5, ease: "easeInOut" }}
               className="h-px bg-ink"
            />
            <motion.p 
              initial={{ opacity: 0, tracking: '0.2em' }}
              animate={{ opacity: 0.5, tracking: '0.6em' }}
              transition={{ duration: 2 }}
              className="text-[10px] md:text-sm uppercase font-bold tracking-[0.6em]"
            >
              Seminal Texts of Vision
            </motion.p>
            <h1 className="text-6xl sm:text-8xl md:text-[8rem] font-serif leading-[0.8] tracking-tighter">
              Grammar <br /> 
              <span className="italic font-light">of Form</span>
            </h1>
          </div>
          
          <motion.p 
             initial={{ opacity: 0, y: 20 }}
             animate={{ opacity: 1, y: 0 }}
             transition={{ delay: 1 }}
             className="text-lg md:text-2xl font-serif max-w-lg italic text-ink/80 leading-relaxed border-l border-ink/20 pl-6"
          >
            A curated exploration of the intellectual and practical frameworks used by history's greatest artists to build universal sciences of visual elements. v3 Extended Edition.
          </motion.p>
        </motion.div>

        {/* Dynamic V3 Aesthetic Background Elements */}
        <div className="absolute right-0 top-0 w-1/2 h-full z-0 pointer-events-none hidden md:flex items-center justify-center perspective-1000">
            <motion.div 
               animate={{ rotateY: 360, rotateX: 360 }}
               transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
               className="w-[30vw] h-[30vw] border-[1px] border-ink/20 rounded-full preserve-3d"
               style={{ borderLeftColor: 'transparent', borderRightColor: 'transparent' }}
            >
               <div className="absolute inset-4 border-[1px] border-accent/30 rounded-full rotate-45 transform" />
               <div className="absolute inset-8 border-[1px] border-ink/10 rounded-full -rotate-45 transform" />
               <div className="absolute inset-24 border border-ink/40 bg-ink/5 backdrop-blur-3xl transform rotate-90" />
            </motion.div>
        </div>
        
        {/* Mobile Background Elements */}
        <div className="absolute inset-0 z-0 opacity-10 pointer-events-none md:hidden">
            <div className="absolute top-1/4 left-1/4 w-[60vw] h-[60vw] border border-ink/40 rounded-full animate-float" />
        </div>

        <motion.div 
          animate={{ y: [0, 10, 0] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="absolute bottom-12 left-6 md:left-24 opacity-30 cursor-pointer pointer-events-auto"
          onClick={() => {
            const el = document.getElementById('bauhaus');
            el?.scrollIntoView({ behavior: 'smooth' });
          }}
        >
          <div className="flex items-center gap-4">
             <span className="text-[10px] uppercase font-bold tracking-[0.4em] transform -rotate-90 origin-left inline-block w-8">Scroll</span>
             <ChevronDown size={24} />
          </div>
        </motion.div>
      </section>

      {/* Categories & Artists */}
      <section className="bg-paper border-t border-ink/10 relative z-10">
        <div className="sticky top-0 bg-paper/80 backdrop-blur-md z-30 border-b border-ink/10 px-6 py-4 flex gap-4 overflow-x-auto no-scrollbar">
          {['Bauhaus', 'Modernist', 'Symbolism', 'Renaissance'].map((cat) => (
            <Tooltip key={cat} content={`Jump to ${cat}`}>
              <button 
                className="px-6 py-2 border border-ink/10 rounded-full text-[10px] uppercase font-bold tracking-[0.2em] hover:bg-accent hover:text-paper transition-all shrink-0"
                onClick={() => {
                  const el = document.getElementById(cat.toLowerCase());
                  el?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                {cat}
              </button>
            </Tooltip>
          ))}
        </div>

        {/* Categories Sections */}
        {(['Bauhaus', 'Modernist', 'Symbolism', 'Renaissance'] as const).map((category, idx) => {
          const sectionTheme = sectionThemes[category] || currentTheme;
          return (
            <div 
              key={category} 
              id={category.toLowerCase()} 
              className="relative transition-colors duration-700"
              style={{ 
                '--paper': sectionTheme.paper, 
                '--ink': sectionTheme.ink, 
                '--accent': sectionTheme.accent 
              } as React.CSSProperties}
            >
              {/* Background Pattern Layer */}
              <div className="relative min-h-screen">
                <CategoryBackground category={category} />
                
                <div className="px-6 py-12 md:px-12 md:py-24 border-b border-ink/10 flex flex-col md:flex-row justify-between items-baseline gap-8 relative z-10 bg-paper/5 sm:bg-paper/20 backdrop-blur-[2px]">
                  <div className="space-y-4">
                    <span className="text-[10px] uppercase font-bold tracking-widest opacity-50 md:opacity-40">Movement 0{idx + 1} — Curated</span>
                    <h2 className="text-4xl md:text-8xl font-serif tracking-tighter text-ink">The {category} Masters</h2>
                  </div>
                  <div className="flex items-center gap-6">
                    <p className="text-xs font-mono uppercase tracking-widest opacity-50 md:opacity-40 text-ink">Scientific Perspectives on Vision</p>
                    <ThemeSelector 
                      currentTheme={sectionTheme}
                      onSelect={(theme) => setSectionThemes(prev => ({ ...prev, [category]: theme }))}
                      id={`theme-selector-${category}`}
                    />
                  </div>
                </div>
                
                {/* Contextual Interactive for Bauhaus */}
                {category === 'Bauhaus' && (
                  <div className="px-6 md:px-12 py-12 border-b border-ink/10 relative z-10 backdrop-blur-sm bg-paper/10">
                    <AlbersLab />
                  </div>
                )}
                {/* Contextual Interactive for Modernist */}
                {category === 'Modernist' && (
                  <div className="px-6 md:px-12 py-12 border-b border-ink/10 relative z-10 backdrop-blur-sm bg-paper/10">
                    <KandinskyLab />
                  </div>
                )}
                {/* Contextual Interactive for Renaissance */}
                {category === 'Renaissance' && (
                  <div className="px-6 md:px-12 py-12 border-b border-ink/10 relative z-10 backdrop-blur-sm bg-paper/10">
                    <DaVinciLab />
                  </div>
                )}
                {/* Contextual Interactive for Symbolism */}
                {category === 'Symbolism' && (
                  <div className="px-6 md:px-12 py-12 border-b border-ink/10 relative z-10 backdrop-blur-sm bg-paper/10">
                    <SymbolismLab />
                  </div>
                )}

                <div className="divide-y divide-ink/10 relative z-10 bg-paper/5 shadow-inner">
                  {artists
                    .filter((a) => a.category === category)
                    .map((artist) => (
                      <ArtistCard 
                        key={artist.id} 
                        artist={artist} 
                        isFavorite={favorites.includes(artist.id)}
                        onToggleFavorite={(e) => {
                          e.stopPropagation();
                          toggleFavorite(artist.id);
                        }}
                        onClick={() => setSelectedArtist(artist)} 
                      />
                    ))}
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Footer */}
      <footer className="bg-ink text-paper py-24 px-6 md:px-12 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
           <div className="space-y-6">
              <h2 className="text-4xl font-serif">The Universal Science of Seeing</h2>
              <div className="h-[1px] w-12 bg-paper/40" />
              <p className="text-paper/60 max-w-md font-serif text-lg">
                Art theory is not merely a collection of personal mythologies, but a rigorous investigation into how light, form, and emotion interact to create visual meaning.
              </p>
           </div>
           
           <div className="flex flex-col gap-8 md:text-right">
              <div className="space-y-2">
                 <p className="text-[10px] uppercase font-bold tracking-widest text-paper/40">Sources</p>
                 <ul className="text-sm space-y-1 opacity-80">
                    <li>Pedagogical Sketchbook (1925)</li>
                    <li>Interaction of Color (1963)</li>
                    <li>The Art of Color (1961)</li>
                    <li>Notes of a Painter (1908)</li>
                    <li>Concerning the Spiritual in Art (1911)</li>
                 </ul>
              </div>
              <div className="flex gap-4 md:justify-end">
                <Info size={16} className="text-paper/20" />
              </div>
           </div>
        </div>

        <div className="pt-12 border-t border-paper/10 flex flex-col md:flex-row justify-between gap-4 text-[10px] uppercase tracking-widest font-bold opacity-40">
           <span>The Artist's Script © 2026</span>
           <span>Curated Analysis of Visual Theory</span>
        </div>
      </footer>

      {/* Detail View */}
      <AnimatePresence>
        {selectedArtist && (
          <ArtistDetail 
            artist={selectedArtist} 
            isFavorite={favorites.includes(selectedArtist.id)}
            onToggleFavorite={() => toggleFavorite(selectedArtist.id)}
            currentTheme={currentTheme}
            onThemeSelect={setCurrentTheme}
            onClose={() => setSelectedArtist(null)} 
          />
        )}
      </AnimatePresence>

      {/* Manuscript Mode (eBook) */}
      <BookView 
        isOpen={isBookOpen} 
        onClose={() => setIsBookOpen(false)} 
      />

      {/* Favorites Modal */}
      <FavoritesModal 
        isOpen={isFavoritesOpen}
        onClose={() => setIsFavoritesOpen(false)}
        favorites={favoriteArtists}
        onToggleFavorite={toggleFavorite}
        onSelectArtist={setSelectedArtist}
      />
    </div>
  );
}
