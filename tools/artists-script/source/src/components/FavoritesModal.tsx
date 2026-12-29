import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X as CloseIcon, Heart } from 'lucide-react';
import type { Artist } from '../data';
import { ArtistCard } from './ArtistCard';

interface FavoritesModalProps {
  isOpen: boolean;
  onClose: () => void;
  favorites: Artist[];
  onToggleFavorite: (artistId: string) => void;
  onSelectArtist: (artist: Artist) => void;
}

export const FavoritesModal: React.FC<FavoritesModalProps> = ({
  isOpen,
  onClose,
  favorites,
  onToggleFavorite,
  onSelectArtist
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-ink/20 backdrop-blur-sm z-50 pointer-events-auto"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed top-[10%] left-[5%] w-[90%] max-w-4xl max-h-[80vh] bg-paper shadow-2xl z-50 rounded-2xl overflow-hidden flex flex-col border border-ink/10"
          >
            <div className="flex justify-between items-center p-6 border-b border-ink/10">
              <div className="flex items-center gap-3">
                <Heart size={20} className="text-accent" />
                <h2 className="text-2xl font-serif">Saved Manifestos</h2>
              </div>
              <button
                onClick={onClose}
                className="p-2 hover:bg-ink/5 rounded-full transition-colors"
              >
                <CloseIcon size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto no-scrollbar p-6">
              {favorites.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-ink/40 space-y-4 py-20">
                  <Heart size={48} className="opacity-20" />
                  <p className="font-serif italic text-xl">No saved manifestos yet.</p>
                  <p className="text-sm font-mono uppercase tracking-widest text-[10px]">Explore the archives to save</p>
                </div>
              ) : (
                <div className="divide-y divide-ink/10 border border-ink/10 rounded-xl overflow-hidden bg-paper/5 shadow-inner">
                  {favorites.map((artist) => (
                    <ArtistCard
                      key={artist.id}
                      artist={artist}
                      isFavorite={true}
                      onToggleFavorite={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(artist.id);
                      }}
                      onClick={() => {
                        onSelectArtist(artist);
                        onClose();
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
