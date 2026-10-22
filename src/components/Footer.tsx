import React from 'react';
import { Film, ShieldCheck } from 'lucide-react';

interface FooterProps {
  onOpenSecurityInfo: () => void;
  onOpenAuth: () => void;
  onNavigate: (section: string) => void;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenSecurityInfo,
  onOpenAuth,
  onNavigate,
}) => {
  return (
    <footer className="bg-[#101418] border-t border-[#1f262e] py-12 text-xs text-[#788a99]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-8 border-b border-[#1b222a]">
          {/* Brand mark with logo */}
          <div className="flex items-center gap-3 text-left">
            <div className="w-8 h-8 rounded-md bg-[#182026] border border-[#2b3540] flex items-center justify-center overflow-hidden">
              <img
                src="/src/assets/images/bencinema_logo_1792204632814.jpg"
                alt="Logo BENCINEMA"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <span className="font-display text-base font-black text-[#ffffff] tracking-wider block">
                BENCINEMA
              </span>
              <span className="text-[10px] text-[#8a9aa8]">
                Tu Diario y Red Social Cinéfila estilo Letterboxd
              </span>
            </div>
          </div>

          {/* Quick links */}
          <div className="flex flex-wrap items-center gap-6 text-[#9ab]">
            <button
              onClick={() => onNavigate('peliculas')}
              className="hover:text-[#00e054] transition-colors"
            >
              Películas
            </button>
            <button
              onClick={() => onNavigate('diario')}
              className="hover:text-[#00e054] transition-colors"
            >
              Diario & Críticas
            </button>
            <button
              onClick={() => onNavigate('watchlist')}
              className="hover:text-[#00e054] transition-colors"
            >
              Mi Watchlist
            </button>
            <button
              onClick={onOpenSecurityInfo}
              className="hover:text-[#00e054] transition-colors flex items-center gap-1.5"
            >
              <ShieldCheck className="w-4 h-4 text-[#00e054]" />
              <span>Seguridad & API (.env)</span>
            </button>
            <button
              onClick={onOpenAuth}
              className="hover:text-[#00e054] transition-colors font-bold text-[#00e054]"
            >
              Registro
            </button>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#556677]">
          <p>© 2026 BENCINEMA. Hecho por y para amantes del cine.</p>
          <p>Películas, calificaciones y reseñas protegidas con arquitectura de servicios web segura.</p>
        </div>
      </div>
    </footer>
  );
};
