import React from 'react';
import { motion } from 'framer-motion';
import { type Artist } from '../data';
import { Tooltip } from './Tooltip';
import { BookOpen, Map, Zap, Heart } from 'lucide-react';

interface ArtistCardProps {
  artist: Artist;
  onClick: () => void;
  isFavorite?: boolean;
  onToggleFavorite?: (e: React.MouseEvent) => void;
}

export const ArtistCard: React.FC<ArtistCardProps> = ({ 
  artist, 
  onClick, 
  isFavorite, 
  onToggleFavorite 
}) => {
  return (
    <motion.div
      layoutId={artist.id}
      onClick={onClick}
      className="group relative cursor-pointer overflow-hidden border-b border-ink/10 py-12 sm:py-20 transition-all sm:hover:bg-ink sm:hover:text-paper px-6 md:px-12"
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 sm:gap-12 relative z-10">
        <div className="space-y-4 sm:space-y-6 max-w-2xl relative">
          <Tooltip content={isFavorite ? "Remove from Favorites" : "Save as Favorite"}>
            <button 
              onClick={onToggleFavorite}
              className={`absolute -top-2 -left-2 p-2 rounded-full transition-all md:opacity-0 md:group-hover:opacity-100 ${isFavorite ? 'opacity-100' : 'opacity-40 hover:opacity-100'} z-20`}
            >
              <Heart size={18} className={isFavorite ? "fill-accent stroke-accent" : "hover:scale-110 transition-transform"} />
            </button>
          </Tooltip>

          <div className="flex items-center gap-3">
            <span className="text-[10px] uppercase tracking-[0.2em] font-bold opacity-60 group-hover:opacity-100">
              {artist.category}
            </span>
            <div className="h-[1px] w-8 bg-ink/20 group-hover:bg-paper/40 transition-colors" />
          </div>
          
          <h2 className="text-4xl sm:text-6xl md:text-8xl font-serif tracking-tighter leading-none transition-transform group-hover:translate-x-2">
            {artist.name}
          </h2>
          
          <p className="text-lg sm:text-xl md:text-2xl font-serif italic italic text-ink/80 group-hover:text-paper/90 max-w-xl leading-relaxed">
             "{artist.book}"
          </p>
        </div>

        <div className="flex flex-col sm:flex-row md:flex-col gap-8 sm:gap-4 justify-between items-start sm:items-end">
             <div className="space-y-2 order-2 sm:order-1 md:order-none">
                <p className="text-[10px] uppercase font-bold tracking-widest opacity-40 group-hover:opacity-60 md:text-right">Mood Palette</p>
                <div className="flex gap-1.5 md:justify-end">
                   {artist.palette.map((color, i) => (
                     <div 
                       key={i} 
                       className="w-4 h-4 sm:w-5 sm:h-5 rounded-sm border border-ink/10 group-hover:border-paper/20 transition-colors" 
                       style={{ backgroundColor: color }}
                     />
                   ))}
                </div>
             </div>
             
             <div className="flex flex-wrap gap-2 order-1 sm:order-2 md:order-none">
                {artist.keyConcepts.slice(0, 3).map((concept, i) => {
                  const pillar = artist.pillars.find(p => p.name === concept);
                  return (
                    <Tooltip key={i} content={pillar?.description || concept}>
                      <span className="px-3 py-1.5 sm:py-1 border border-ink/20 group-hover:border-paper/40 rounded-full text-[10px] uppercase tracking-widest whitespace-nowrap transition-colors">
                        {concept}
                      </span>
                    </Tooltip>
                  );
                })}
             </div>
        </div>
      </div>

      {/* Decorative large number/initial */}
      <div className="absolute top-1/2 -translate-y-1/2 right-0 pointer-events-none select-none opacity-[0.03] group-hover:opacity-[0.07] transition-opacity overflow-hidden">
        <span className="text-[20rem] font-serif font-black leading-none -mr-12">
            {artist.name.charAt(0)}
        </span>
      </div>
    </motion.div>
  );
};
