import React from 'react';
import { Eye, Heart, Bookmark, Star, Sparkles, TrendingUp } from 'lucide-react';

interface HeroSectionProps {
  onExploreMovies: () => void;
  onOpenAuth: () => void;
  isLoggedIn: boolean;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onExploreMovies,
  onOpenAuth,
  isLoggedIn,
}) => {
  return (
    <section className="relative overflow-hidden bg-[#14181c] border-b border-[#242c34]">
      {/* Background with cinematic backdrop */}
      <div className="absolute inset-0 z-0">
        <img
          src="/src/assets/images/hero_vintage_theatre_1792119054778.jpg"
          alt="Sala de cine BENCINEMA"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-25 filter brightness-50 contrast-125"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#14181c] via-[#14181c]/80 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#14181c] via-[#14181c]/70 to-transparent" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-16 lg:pt-20 lg:pb-24">
        <div className="max-w-3xl">
          {/* Subtle kicker without pill enclosure */}
          <div className="flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-[#00e054] mb-4">
            <span>La red social para amantes del cine</span>
            <span aria-hidden="true">·</span>
            <span>Estilo Letterboxd</span>
          </div>

          {/* Main Headline in modern Outfit font */}
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#ffffff] leading-[1.08] mb-5">
            Lleva el control de cada película que ves.
          </h1>

          <p className="text-base sm:text-lg text-[#9ab] leading-relaxed mb-8 max-w-2xl font-normal">
            Califica películas con estrellas, guarda tu diario cinéfilo personal, construye tu Watchlist y comparte críticas con la comunidad en <strong className="text-[#ffffff]">BENCINEMA</strong>.
          </p>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-4">
            <button
              onClick={onExploreMovies}
              className="px-6 py-3.5 text-sm font-bold uppercase tracking-wider text-[#14181c] bg-[#00e054] hover:bg-[#00c549] active:scale-[0.98] rounded-md shadow-lg transition-all whitespace-nowrap flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-[#14181c]" />
              <span>Explorar Películas</span>
            </button>

            {!isLoggedIn && (
              <button
                onClick={onOpenAuth}
                className="px-6 py-3.5 text-sm font-bold text-[#ffffff] bg-[#242c34] hover:bg-[#2e3842] border border-[#3b4754] rounded-md transition-all whitespace-nowrap"
              >
                Crear Cuenta Gratis
              </button>
            )}
          </div>
        </div>

        {/* Letterboxd-style 3 Feature Highlights Strip */}
        <div className="mt-14 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-lg bg-[#1b2228]/90 border border-[#26303a] flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-[#242c34] flex items-center justify-center text-[#00e054] shrink-0">
              <Eye className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#ffffff]">Diario de Visionado</div>
              <div className="text-xs text-[#788a99]">Registra cada cinta que disfrutas</div>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-[#1b2228]/90 border border-[#26303a] flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-[#242c34] flex items-center justify-center text-[#40bcf4] shrink-0">
              <Bookmark className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#ffffff]">Watchlist Personal</div>
              <div className="text-xs text-[#788a99]">Guarda cintas para no olvidarlas</div>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-[#1b2228]/90 border border-[#26303a] flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-[#242c34] flex items-center justify-center text-[#ff8000] shrink-0">
              <Star className="w-5 h-5 fill-[#ff8000]" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#ffffff]">Críticas & 5 Estrellas</div>
              <div className="text-xs text-[#788a99]">Comparte tu opinión cinematográfica</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
