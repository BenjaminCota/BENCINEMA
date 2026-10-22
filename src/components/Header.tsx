import React from 'react';
import { Eye, Bookmark, Heart, User as UserIcon, Film } from 'lucide-react';
import { User } from '../types';

interface HeaderProps {
  currentUser: User | null;
  watchedCount: number;
  likedCount: number;
  watchlistCount: number;
  onOpenAuth: () => void;
  onOpenSecurityInfo: () => void;
  onLogout: () => void;
  activeSection: string;
  onNavigate: (section: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  watchedCount,
  likedCount,
  watchlistCount,
  onOpenAuth,
  onOpenSecurityInfo,
  onLogout,
  activeSection,
  onNavigate,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-[#14181c]/95 backdrop-blur-md border-b border-[#242c34] transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark & Logo */}
        <button
          onClick={() => onNavigate('peliculas')}
          className="flex items-center gap-3 text-left group whitespace-nowrap shrink-0 focus:outline-none"
        >
          {/* Logo mark */}
          <div className="relative w-9 h-9 rounded-lg overflow-hidden bg-[#1c2228] border border-[#2c3440] flex items-center justify-center group-hover:border-[#00e054] transition-colors">
            <img
              src="/src/assets/images/bencinema_logo_1792204632814.jpg"
              alt="Logo BENCINEMA"
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLElement).style.display = 'none';
              }}
            />
            <div className="absolute inset-0 flex items-center justify-center gap-0.5 pointer-events-none -z-10">
              <span className="w-2.5 h-2.5 rounded-full bg-[#00e054]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#40bcf4]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#ff8000]" />
            </div>
          </div>

          <div>
            <span className="font-display text-xl sm:text-2xl font-black tracking-wider text-[#ffffff] block leading-none">
              BENCINEMA
            </span>
            <span className="text-[10px] tracking-widest uppercase text-[#00e054] font-semibold">
              El Diario de Cine
            </span>
          </div>
        </button>

        {/* Zone 2: Navigation Links (Clean single-line links with hover underline) */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#8a9aa8]">
          <button
            onClick={() => onNavigate('peliculas')}
            className={`whitespace-nowrap shrink-0 transition-colors py-1 ${
              activeSection === 'peliculas'
                ? 'text-[#ffffff] border-b-2 border-[#00e054]'
                : 'hover:text-[#ffffff]'
            }`}
          >
            Películas
          </button>

          {/* Favoritos (Apartado dedicado solicitado) */}
          <button
            onClick={() => onNavigate('favoritos')}
            className={`whitespace-nowrap shrink-0 transition-colors py-1 flex items-center gap-1.5 ${
              activeSection === 'favoritos'
                ? 'text-[#ffffff] border-b-2 border-[#ff8000]'
                : 'hover:text-[#ffffff]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${likedCount > 0 ? 'fill-[#ff8000] text-[#ff8000]' : 'text-[#8a9aa8]'}`} />
            <span>Favoritos</span>
            {likedCount > 0 && (
              <span className="text-[11px] px-1.5 py-0.2 rounded bg-[#242c34] text-[#ff8000] font-bold">
                {likedCount}
              </span>
            )}
          </button>

          {/* Watchlist */}
          <button
            onClick={() => onNavigate('watchlist')}
            className={`whitespace-nowrap shrink-0 transition-colors py-1 flex items-center gap-1.5 ${
              activeSection === 'watchlist'
                ? 'text-[#ffffff] border-b-2 border-[#40bcf4]'
                : 'hover:text-[#ffffff]'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${watchlistCount > 0 ? 'fill-[#40bcf4] text-[#40bcf4]' : 'text-[#8a9aa8]'}`} />
            <span>Watchlist</span>
            {watchlistCount > 0 && (
              <span className="text-[11px] px-1.5 py-0.2 rounded bg-[#242c34] text-[#40bcf4] font-bold">
                {watchlistCount}
              </span>
            )}
          </button>

          <button
            onClick={() => onNavigate('diario')}
            className={`whitespace-nowrap shrink-0 transition-colors py-1 ${
              activeSection === 'diario'
                ? 'text-[#ffffff] border-b-2 border-[#00e054]'
                : 'hover:text-[#ffffff]'
            }`}
          >
            Diario & Críticas
          </button>

          <button
            onClick={onOpenSecurityInfo}
            className="whitespace-nowrap shrink-0 transition-colors py-1 flex items-center gap-1.5 hover:text-[#ffffff]"
          >
            <Film className="w-3.5 h-3.5 text-[#00e054]" />
            <span>API de Películas</span>
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action Area */}
        <div className="flex items-center gap-3 shrink-0">
          {currentUser ? (
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-3 pr-2 border-r border-[#242c34] text-xs font-medium">
                <span className="flex items-center gap-1 text-[#8a9aa8]" title="Películas vistas">
                  <Eye className="w-3.5 h-3.5 text-[#00e054]" />
                  <span className="text-[#ffffff] font-semibold">{watchedCount}</span>
                </span>
                <span
                  onClick={() => onNavigate('favoritos')}
                  className="flex items-center gap-1 text-[#8a9aa8] cursor-pointer hover:text-[#ffffff]"
                  title="Ver tus películas favoritas"
                >
                  <Heart className="w-3.5 h-3.5 text-[#ff8000] fill-[#ff8000]" />
                  <span className="text-[#ffffff] font-semibold">{likedCount}</span>
                </span>
                <span
                  onClick={() => onNavigate('watchlist')}
                  className="flex items-center gap-1 text-[#8a9aa8] cursor-pointer hover:text-[#ffffff]"
                  title="En Watchlist"
                >
                  <Bookmark className="w-3.5 h-3.5 text-[#40bcf4]" />
                  <span className="text-[#ffffff] font-semibold">{watchlistCount}</span>
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-[#14181c]"
                  style={{ backgroundColor: currentUser.avatarColor || '#00e054' }}
                >
                  {currentUser.name.charAt(0).toUpperCase()}
                </div>
                <span className="text-xs font-bold text-[#ffffff] hidden lg:inline">
                  {currentUser.name}
                </span>
              </div>

              <button
                onClick={onLogout}
                className="px-2.5 py-1.5 text-xs text-[#8a9aa8] hover:text-[#ff8000] transition-colors whitespace-nowrap"
              >
                Salir
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="px-5 py-2 text-xs font-bold uppercase tracking-wider text-[#14181c] bg-[#00e054] hover:bg-[#00c549] active:scale-[0.98] rounded-md shadow-sm transition-all whitespace-nowrap flex items-center gap-1.5"
            >
              <UserIcon className="w-3.5 h-3.5" />
              <span>Registro</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
