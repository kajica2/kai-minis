import React from 'react';
import { motion } from 'framer-motion';

interface CategoryBackgroundProps {
  category: 'Bauhaus' | 'Modernist' | 'Symbolism' | 'Renaissance';
}

export const CategoryBackground: React.FC<CategoryBackgroundProps> = ({ category }) => {
  return (
    <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden opacity-[0.04] md:opacity-[0.08]">
      {category === 'Bauhaus' && (
        <div className="w-full h-full relative">
          <div className="absolute top-0 left-0 w-full h-full grid grid-cols-12 grid-rows-12 opacity-20 md:opacity-30">
            {[...Array(144)].map((_, i) => (
              <div key={i} className="border-[0.5px] border-ink/40" />
            ))}
          </div>
          <div className="absolute top-[5%] left-[5%] w-[80vw] h-[80vh] border-[1px] border-[#B45B44] opacity-30 md:opacity-40" />
          <motion.div 
            animate={{ rotate: [0, 90, 180, 270, 360] }}
            transition={{ duration: 120, repeat: Infinity, ease: "linear" }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120vw] h-[120vw] border-[0.5px] border-ink/20 opacity-40 rounded-full" 
          />
          <div className="absolute top-[10%] left-[5%] w-64 h-64 border-[1px] border-[#B45B44] rounded-full" />
          <div className="absolute bottom-[20%] right-[10%] w-96 h-96 border-[1px] border-[#5B7C8D]" />
          <div className="absolute top-[40%] right-[30%] w-64 h-64 border-[1px] border-ink rotate-45" />
          <div className="absolute top-[25%] left-[40%] w-24 h-24 bg-accent opacity-30" />
          <div className="absolute bottom-[10%] left-[10%] w-48 h-4 bg-[#B45B44]/40" />
        </div>
      )}

      {category === 'Modernist' && (
        <div className="w-full h-full relative">
          <motion.div 
            animate={{ 
              scale: [1, 1.2, 1],
              rotate: [12, 15, 12]
            }}
            transition={{ duration: 30, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -top-32 -left-32 w-[100vw] h-[100vh] border border-[#CF0A0A] rounded-[300px] rotate-12 opacity-40" 
          />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[150vw] h-[0.5px] bg-accent/30 rotate-[35deg]" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[150vw] h-[0.5px] bg-accent/30 rotate-[-35deg]" />
          <div className="absolute top-1/4 right-0 w-[40vw] h-[40vw] bg-[#2980B9]/15 rounded-full blur-[120px]" />
          <div className="absolute bottom-1/3 left-1/4 w-96 h-96 border-2 border-[#FFCC00] rounded-full opacity-30 blur-sm" />
          <motion.div 
            animate={{ scale: [1, 1.15, 1] }}
            transition={{ duration: 20, repeat: Infinity }}
            className="absolute top-[60%] right-[15%] w-96 h-[120vh] border border-ink/40 rounded-full" 
          />
        </div>
      )}

      {category === 'Symbolism' && (
        <div className="w-full h-full relative">
          <div className="absolute inset-0 bg-gradient-to-br from-[#F98404]/5 to-[#005F99]/5" />
          <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'radial-gradient(circle, currentColor 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
          <motion.div 
            animate={{ 
              opacity: [0.1, 0.4, 0.1],
              scale: [1, 1.1, 1]
            }}
            transition={{ duration: 15, repeat: Infinity }}
            className="absolute top-1/4 left-1/4 w-[80vw] h-[80vw] rounded-full bg-[#7D5A50]/15 blur-[150px]" 
          />
          <div className="absolute top-0 left-0 w-full h-full opacity-30 text-[#005F99]">
             <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
                <path d="M0,50 Q25,0 50,50 T100,50" fill="none" stroke="currentColor" strokeWidth="0.05" />
                <path d="M0,60 Q25,10 50,60 T100,60" fill="none" stroke="currentColor" strokeWidth="0.05" />
                <path d="M0,40 Q25,-10 50,40 T100,40" fill="none" stroke="currentColor" strokeWidth="0.05" />
                <path d="M0,30 Q25,-20 50,30 T100,30" fill="none" stroke="currentColor" strokeWidth="0.05" />
             </svg>
          </div>
          <div className="absolute bottom-[10%] right-[10%] w-64 h-64 border border-[#B4846C] rounded-full blur-[2px]" />
        </div>
      )}

      {category === 'Renaissance' && (
        <div className="w-full h-full relative font-mono text-[10px]">
          <div className="absolute inset-0 grid grid-cols-24 grid-rows-24 border-[0.1px] border-[#5C4033]/15" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1200px] h-[1200px] border-[0.2px] border-[#D2B48C]" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[900px] border-[0.2px] border-[#D2B48C] rounded-full" />
          <div className="absolute top-1/4 left-1/4 w-[50vw] h-[50vw] border-[0.1px] border-ink/20 opacity-20" style={{ transform: 'rotate(15deg)' }} />
          {[...Array(8)].map((_, i) => (
            <div 
              key={i} 
              className="absolute top-1/2 left-1/2 w-full h-[0.5px] bg-[#D2B48C]/20" 
              style={{ transform: `translate(-50%, -50%) rotate(${i * 22.5}deg)` }} 
            />
          ))}
          <svg className="absolute inset-0 w-full h-full opacity-40 text-[#D2B48C]" viewBox="0 0 1000 1000">
             <circle cx="500" cy="500" r="450" fill="none" stroke="currentColor" strokeWidth="0.1" />
             <path d="M 500,50 L 500,950 M 50,500 L 950,500" stroke="currentColor" strokeWidth="0.1" />
             <rect x="250" y="250" width="500" height="500" fill="none" stroke="currentColor" strokeWidth="0.1" />
          </svg>
        </div>
      )}
    </div>
  );
};
