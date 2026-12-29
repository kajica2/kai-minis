import React from 'react';
import { motion } from 'framer-motion';
import { type Artist } from '../data';
import { type Theme } from '../themes';
import { ThemeSelector } from './ThemeSelector';
import { Tooltip } from './Tooltip';
import { X, ArrowRight, Heart, ChevronDown } from 'lucide-react';

interface ArtistDetailProps {
  artist: Artist;
  onClose: () => void;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  currentTheme: Theme;
  onThemeSelect: (theme: Theme) => void;
}

export const ArtistDetail: React.FC<ArtistDetailProps> = ({ 
  artist, 
  onClose, 
  isFavorite, 
  onToggleFavorite,
  currentTheme,
  onThemeSelect
}) => {
  const [expandedPillar, setExpandedPillar] = React.useState<number | null>(null);
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 md:p-12 bg-ink/60 transition-colors duration-700 backdrop-blur-md"
      onClick={onClose}
    >
      <motion.div 
        initial={{ y: '100%', opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: '100%', opacity: 0 }}
        transition={{ type: 'spring', damping: 30, stiffness: 150 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-6xl h-[92vh] sm:h-auto sm:max-h-[90vh] bg-paper text-ink transition-colors duration-700 rounded-t-[2.5rem] sm:rounded-3xl overflow-hidden relative z-10 flex flex-col md:flex-row shadow-2xl"
      >
        <div className="absolute top-6 right-6 sm:top-8 sm:right-8 flex gap-2 items-center z-50">
          <ThemeSelector 
            currentTheme={currentTheme}
            onSelect={onThemeSelect}
            id="detail-theme-selector"
          />
          <Tooltip content={isFavorite ? "Remove Favorite" : "Add Favorite"}>
            <button 
              onClick={onToggleFavorite}
              className="p-3 hover:bg-ink hover:text-paper rounded-full transition-colors bg-paper/50 backdrop-blur-sm sm:bg-transparent"
            >
              <Heart size={20} className={isFavorite ? "fill-accent stroke-accent" : ""} />
            </button>
          </Tooltip>
          <Tooltip content="Close Viewer">
            <button 
              onClick={onClose}
              className="p-3 hover:bg-ink hover:text-paper rounded-full transition-colors bg-paper/50 backdrop-blur-sm sm:bg-transparent"
            >
              <X size={20} />
            </button>
          </Tooltip>
        </div>

        <div className="flex flex-col md:flex-row w-full overflow-y-auto">
          {/* Artistic Representation */}
          <div className="w-full md:w-1/2 aspect-square bg-white border-b md:border-b-0 md:border-r border-ink/10 flex items-center justify-center relative overflow-hidden shrink-0">
            {/* Categorical Abstract Patterns */}
            <div className="absolute inset-0 p-8 sm:p-12 overflow-hidden">
              {artist.category === 'Bauhaus' && (
                <div className="w-full h-full relative">
                    {/* Primary Color Blocks */}
                    <motion.div 
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute top-0 left-0 w-24 h-24 sm:w-32 sm:h-32" 
                      style={{ backgroundColor: artist.palette[0] }} 
                    />
                    <motion.div 
                      initial={{ x: 100, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      className="absolute bottom-10 right-10 w-32 h-32 sm:w-48 sm:h-48 rounded-full" 
                      style={{ backgroundColor: artist.palette[1] }} 
                    />
                    
                    {/* Structural Lines */}
                    <div className="absolute inset-0 grid grid-cols-6 grid-rows-6 pointer-events-none">
                      {[...Array(36)].map((_, i) => (
                        <div key={i} className="border-[0.5px] border-ink/5" />
                      ))}
                    </div>

                    {/* Accents */}
                    <motion.div 
                      initial={{ height: 0 }}
                      animate={{ height: '60%' }}
                      transition={{ delay: 0.2 }}
                      className="absolute top-10 left-1/2 w-1" 
                      style={{ backgroundColor: artist.palette[2] }} 
                    />
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: '80%' }}
                      transition={{ delay: 0.3 }}
                      className="absolute bottom-24 left-4 h-4" 
                      style={{ backgroundColor: artist.palette[3] || artist.palette[0] }} 
                    />
                    <div className="absolute top-1/2 left-4 w-10 h-10 sm:w-12 sm:h-12 border-2 border-ink rotate-45" />
                </div>
              )}
              
              {artist.category === 'Modernist' && (
                <div className="w-full h-full flex items-center justify-center relative">
                   <motion.div 
                     animate={{ 
                       scale: [1, 1.1, 1],
                       rotate: [0, 5, 0]
                     }}
                     transition={{ duration: 10, repeat: Infinity }}
                     className="w-64 h-64 sm:w-80 sm:h-80 rounded-full blur-2xl mix-blend-multiply opacity-40 absolute" 
                     style={{ backgroundColor: artist.palette[0] }} 
                   />
                   <motion.div 
                     animate={{ 
                       scale: [1.2, 1, 1.2],
                       rotate: [0, -5, 0]
                     }}
                     transition={{ duration: 12, repeat: Infinity }}
                     className="w-48 h-72 sm:w-64 sm:h-96 rounded-[100px] blur-xl mix-blend-multiply opacity-50 absolute left-0" 
                     style={{ backgroundColor: artist.palette[1] }} 
                   />
                   <motion.div 
                     className="relative z-10 w-full h-full flex items-center justify-center"
                   >
                      <div className="w-32 h-32 sm:w-48 sm:h-48 border-4 border-ink/20 rounded-full" />
                      <div className="w-24 h-24 sm:w-32 sm:h-32 absolute border-2 border-ink/40 rounded-full rotate-45" />
                      <div className="absolute text-[64px] sm:text-[80px] font-serif tracking-tighter mix-blend-difference" style={{ color: artist.palette[2] }}>
                        {artist.name.charAt(0)}
                      </div>
                   </motion.div>
                </div>
              )}
              
               {artist.category === 'Symbolism' && (
                <div className="w-full h-full relative">
                    <div className="absolute inset-0 bg-gradient-to-tr opacity-30 blur-3xl" 
                      style={{ backgroundImage: `radial-gradient(circle at 20% 20%, ${artist.palette[0]}, transparent), radial-gradient(circle at 80% 80%, ${artist.palette[1]}, transparent)` }} 
                    />
                    
                    <div className="absolute inset-0 flex items-center justify-center">
                      <svg viewBox="0 0 200 200" className="w-full h-full opacity-30">
                        <motion.path 
                          initial={{ pathLength: 0 }}
                          animate={{ pathLength: 1 }}
                          transition={{ duration: 2 }}
                          d="M100,20 Q150,100 100,180 Q50,100 100,20" 
                          fill="none" 
                          stroke="currentColor" 
                          strokeWidth="0.5"
                        />
                        <motion.circle 
                          cx="100" cy="100" r="40" 
                          fill="none" 
                          stroke="currentColor" 
                          strokeWidth="0.5"
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                        />
                      </svg>
                    </div>

                    {[...Array(20)].map((_, i) => (
                      <motion.div 
                        key={i}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: [0, 0.4, 0] }}
                        transition={{ duration: Math.random() * 5 + 3, repeat: Infinity, delay: Math.random() * 5 }}
                        className="absolute w-1 h-1 rounded-full"
                        style={{ 
                          backgroundColor: artist.palette[i % artist.palette.length],
                          top: `${Math.random() * 100}%`,
                          left: `${Math.random() * 100}%`
                        }}
                      />
                    ))}
                </div>
              )}
              
              {artist.category === 'Renaissance' && (
                <div className="w-full h-full relative font-mono text-[8px] opacity-40">
                    <div className="absolute inset-0 grid grid-cols-12 grid-rows-12 border-[0.5px] border-ink/10" />
                    
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-[80%] aspect-square border border-ink/20 relative">
                         <div className="absolute inset-0 border border-ink/20 rounded-full" />
                         <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-full h-[0.5px] bg-ink/20" />
                            <div className="w-[0.5px] h-full bg-ink/20 absolute" />
                         </div>
                         <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full overflow-visible">
                           <path d="M 50,50 A 25,25 0 0 1 75,75 A 12,12 0 0 1 63,87" fill="none" stroke="currentColor" strokeWidth="0.2" />
                           <text x="52" y="48" className="fill-ink/40">1.618</text>
                         </svg>
                      </div>
                    </div>

                    <div className="absolute top-4 left-4 space-y-1">
                        <p>FIG. 01</p>
                        <p>PERSPECTIVA ARTIFICIALIS</p>
                    </div>
                </div>
              )}
            </div>
            
            <div className="absolute bottom-6 left-6 flex flex-col gap-1">
               <span className="text-[10px] uppercase font-mono tracking-widest opacity-40">Representation</span>
               <span className="text-xs italic italic font-serif">A composition in the style of {artist.name}</span>
            </div>
          </div>

          {/* Textual Content */}
          <div className="flex-1 flex flex-col justify-center space-y-6 sm:space-y-8 p-8 sm:p-12 md:p-16">
            <div className="space-y-4">
               <span className="text-[10px] sm:text-xs uppercase font-bold tracking-[0.4em] opacity-40">{artist.category}</span>
               <h2 className="text-4xl sm:text-5xl md:text-7xl font-serif tracking-tighter leading-tight">{artist.name}</h2>
               <p className="text-lg sm:text-2xl font-serif italic italic text-ink/70 leading-snug">"{artist.book}"</p>
            </div>

            <div className="h-[1px] w-24 bg-ink" />

            <p className="text-base sm:text-xl leading-relaxed text-ink/90 font-serif">
              {artist.description}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8 pt-4">
               <div className="space-y-4">
                  <h4 className="text-[10px] uppercase font-bold tracking-widest opacity-60">Theoretical Pillars</h4>
                  <ul className="space-y-2">
                     {artist.pillars.map((pillar, i) => (
                       <li key={i} className="flex flex-col gap-1">
                         <Tooltip content={pillar.description}>
                           <button 
                             onClick={() => setExpandedPillar(expandedPillar === i ? null : i)}
                             className="flex items-center gap-2 text-xs sm:text-sm text-left hover:text-accent transition-colors group"
                           >
                              <div className={`p-1 rounded-sm transition-colors ${expandedPillar === i ? 'bg-accent/10' : 'group-hover:bg-ink/5'}`}>
                                <ArrowRight 
                                  size={10} 
                                  className={`opacity-40 transition-transform ${expandedPillar === i ? 'rotate-90 text-accent opacity-100' : ''}`} 
                                />
                              </div>
                              <span className={expandedPillar === i ? 'font-bold' : ''}>{pillar.name}</span>
                           </button>
                         </Tooltip>
                          <motion.div
                            initial={false}
                            animate={{ height: expandedPillar === i ? 'auto' : 0, opacity: expandedPillar === i ? 1 : 0 }}
                            className="overflow-hidden"
                          >
                             <p className="text-[10px] sm:text-xs pl-6 py-2 opacity-60 italic leading-relaxed border-l border-ink/10 ml-2">
                               {pillar.description}
                             </p>
                          </motion.div>
                       </li>
                     ))}
                  </ul>
               </div>
               <div className="space-y-4">
                  <h4 className="text-[10px] uppercase font-bold tracking-widest opacity-60">Aesthetic Focus</h4>
                  <p className="text-xs sm:text-sm font-mono leading-relaxed opacity-70">
                      {artist.styleDescription}
                  </p>
               </div>
               <div className="space-y-4 col-span-1 sm:col-span-2 md:col-span-1">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[10px] uppercase font-bold tracking-widest opacity-60">The Palette</h4>
                    <Tooltip content="Adopt this vision as global theme">
                      <button 
                        onClick={() => onThemeSelect({
                          id: `custom-${artist.id}`,
                          name: `${artist.name} Vision`,
                          paper: artist.palette[0],
                          ink: artist.palette[artist.palette.length - 1],
                          accent: artist.palette[1] || artist.palette[0]
                        })}
                        className="text-[8px] uppercase font-bold tracking-widest px-2 py-1 border border-ink/20 rounded hover:bg-ink hover:text-paper transition-all"
                      >
                        Apply to Site
                      </button>
                    </Tooltip>
                  </div>
                  <div className="flex flex-wrap gap-3">
                     {artist.palette.map((color, i) => (
                       <Tooltip key={i} content={color}>
                         <div className="group relative">
                            <div 
                              className="w-10 h-10 sm:w-12 sm:h-12 border border-ink/10 rounded-lg shadow-sm" 
                              style={{ backgroundColor: color }} 
                            />
                         </div>
                       </Tooltip>
                     ))}
                  </div>
               </div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
