import React, { useState, useMemo } from 'react';
import { Search, Star, Eye, Heart, Bookmark, Film, X, Sparkles } from 'lucide-react';
import { MovieItem } from '../types';

interface MovieCatalogProps {
  movies: MovieItem[];
  genres: string[];
  decades: string[];
  watchedIds: string[];
  likedIds: string[];
  watchlistIds: string[];
  onSelectMovie: (movie: MovieItem) => void;
  onToggleInteract: (movie: MovieItem, action: 'watched' | 'liked' | 'watchlist') => void;
  isLoading: boolean;
  filterMode?: 'all' | 'favoritos' | 'watchlist';
  onResetFilterMode?: () => void;
}

export const MovieCatalog: React.FC<MovieCatalogProps> = ({
  movies,
  genres,
  decades,
  watchedIds,
  likedIds,
  watchlistIds,
  onSelectMovie,
  onToggleInteract,
  isLoading,
  filterMode = 'all',
  onResetFilterMode,
}) => {
  const [selectedGenre, setSelectedGenre] = useState<string>('Todos');
  const [selectedDecade, setSelectedDecade] = useState<string>('Todas');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredMovies = useMemo(() => {
    return movies.filter((movie) => {
      if (filterMode === 'watchlist' && !watchlistIds.includes(movie.id)) {
        return false;
      }
      if (filterMode === 'favoritos' && !likedIds.includes(movie.id)) {
        return false;
      }
      const matchGenre =
        selectedGenre === 'Todos' ||
        movie.genre.some((g) => g.toLowerCase() === selectedGenre.toLowerCase());
      const matchDecade = selectedDecade === 'Todas' || movie.decade === selectedDecade;
      const matchSearch =
        searchQuery.trim() === '' ||
        movie.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        movie.originalTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
        movie.director.toLowerCase().includes(searchQuery.toLowerCase()) ||
        movie.cast.some((actor) => actor.toLowerCase().includes(searchQuery.toLowerCase()));

      return matchGenre && matchDecade && matchSearch;
    });
  }, [movies, selectedGenre, selectedDecade, searchQuery, filterMode, watchlistIds, likedIds]);

  const sectionTitles = {
    all: {
      kicker: 'Catálogo de Películas · BENCINEMA',
      title: 'Películas Populares & Clásicas',
      accentColor: 'text-[#00e054]',
    },
    favoritos: {
      kicker: 'Tu Colección Personal · Me Gusta',
      title: 'Tus Películas Favoritas',
      accentColor: 'text-[#ff8000]',
    },
    watchlist: {
      kicker: 'Tu Lista de Pendientes · Por Ver',
      title: 'Tu Watchlist de Películas',
      accentColor: 'text-[#40bcf4]',
    },
  };

  const currentInfo = sectionTitles[filterMode];

  return (
    <section id="peliculas-section" className="py-12 sm:py-16 bg-[#14181c]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pb-4 border-b border-[#242c34]">
          <div>
            <div className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider ${currentInfo.accentColor} mb-1`}>
              <span>{currentInfo.kicker}</span>
            </div>
            <div className="flex items-center gap-3">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#ffffff]">
                {currentInfo.title}
              </h2>
              {filterMode === 'favoritos' && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#ff8000]/20 text-[#ff8000] border border-[#ff8000]/40 text-xs font-bold flex items-center gap-1">
                  <Heart className="w-3.5 h-3.5 fill-[#ff8000]" />
                  <span>{filteredMovies.length}</span>
                </span>
              )}
              {filterMode === 'watchlist' && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#40bcf4]/20 text-[#40bcf4] border border-[#40bcf4]/40 text-xs font-bold flex items-center gap-1">
                  <Bookmark className="w-3.5 h-3.5 fill-[#40bcf4]" />
                  <span>{filteredMovies.length}</span>
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs text-[#8a9aa8]">
            {filterMode !== 'all' && onResetFilterMode && (
              <button
                onClick={onResetFilterMode}
                className="text-xs text-[#00e054] hover:underline font-semibold flex items-center gap-1"
              >
                <span>← Ver catálogo completo</span>
              </button>
            )}
            <span>
              Mostrando <strong className="text-[#ffffff]">{filteredMovies.length}</strong> películas
            </span>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="space-y-4 mb-10">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#788a99] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar película, director o actor..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-10 py-2.5 text-sm bg-[#1b2228] border border-[#2b3540] rounded-md text-[#ffffff] placeholder-[#788a99] focus:outline-none focus:border-[#00e054] transition-colors"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#788a99] hover:text-[#ffffff]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Decade Selector */}
            <div className="flex items-center gap-1.5 p-1 bg-[#1b2228] border border-[#242c34] rounded-md self-start sm:self-auto overflow-x-auto max-w-full">
              {decades.map((dec) => (
                <button
                  key={dec}
                  onClick={() => setSelectedDecade(dec)}
                  className={`px-3 py-1 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                    selectedDecade === dec
                      ? 'bg-[#00e054] text-[#14181c] font-bold'
                      : 'text-[#8a9aa8] hover:text-[#ffffff]'
                  }`}
                >
                  {dec}
                </button>
              ))}
            </div>
          </div>

          {/* Genre Segmented Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {genres.map((g) => (
              <button
                key={g}
                onClick={() => setSelectedGenre(g)}
                className={`px-3 py-1 text-xs font-semibold rounded-full border transition-colors whitespace-nowrap ${
                  selectedGenre === g
                    ? 'border-[#00e054] bg-[#00e054]/10 text-[#00e054]'
                    : 'border-[#242c34] text-[#8a9aa8] hover:border-[#3b4754] hover:text-[#ffffff]'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        {/* Letterboxd Movie Grid */}
        {isLoading ? (
          <div className="py-24 text-center">
            <Film className="w-8 h-8 text-[#00e054] animate-spin mx-auto mb-3 opacity-70" />
            <p className="text-sm text-[#8a9aa8]">Cargando catálogo cinematográfico...</p>
          </div>
        ) : filteredMovies.length === 0 ? (
          <div className="py-20 text-center rounded-lg border border-dashed border-[#242c34] p-8 max-w-xl mx-auto">
            {filterMode === 'favoritos' ? (
              <>
                <Heart className="w-12 h-12 text-[#ff8000]/60 mx-auto mb-3" />
                <h3 className="font-display text-lg text-[#ffffff] mb-1 font-bold">
                  Aún no tienes películas favoritas
                </h3>
                <p className="text-sm text-[#788a99] mb-5">
                  Toca el ícono de corazón <span className="text-[#ff8000] font-semibold">"Me Gusta"</span> en el póster de cualquier película o dentro de su ficha para guardarla en este apartado de Favoritos.
                </p>
                {onResetFilterMode && (
                  <button
                    onClick={onResetFilterMode}
                    className="px-5 py-2.5 text-xs font-bold text-[#14181c] bg-[#00e054] hover:bg-[#00c549] rounded-md"
                  >
                    Explorar Catálogo de Películas
                  </button>
                )}
              </>
            ) : filterMode === 'watchlist' ? (
              <>
                <Bookmark className="w-12 h-12 text-[#40bcf4]/60 mx-auto mb-3" />
                <h3 className="font-display text-lg text-[#ffffff] mb-1 font-bold">
                  Tu Watchlist está vacía
                </h3>
                <p className="text-sm text-[#788a99] mb-5">
                  Agrega películas a tu lista de pendientes tocando el marcador de cualquier cinta.
                </p>
                {onResetFilterMode && (
                  <button
                    onClick={onResetFilterMode}
                    className="px-5 py-2.5 text-xs font-bold text-[#14181c] bg-[#00e054] hover:bg-[#00c549] rounded-md"
                  >
                    Explorar Catálogo de Películas
                  </button>
                )}
              </>
            ) : (
              <>
                <Film className="w-10 h-10 text-[#556677] mx-auto mb-3" />
                <h3 className="font-display text-lg text-[#ffffff] mb-1 font-bold">
                  No se encontraron películas
                </h3>
                <p className="text-sm text-[#788a99] mb-4">
                  Intenta cambiar los términos de búsqueda o filtros de género.
                </p>
                <button
                  onClick={() => {
                    setSelectedGenre('Todos');
                    setSelectedDecade('Todas');
                    setSearchQuery('');
                  }}
                  className="px-4 py-2 text-xs font-semibold text-[#00e054] border border-[#00e054]/40 rounded hover:bg-[#00e054]/10"
                >
                  Restablecer Filtros
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
            {filteredMovies.map((movie) => {
              const isWatched = watchedIds.includes(movie.id);
              const isLiked = likedIds.includes(movie.id);
              const inWatchlist = watchlistIds.includes(movie.id);

              return (
                <div
                  key={movie.id}
                  className="group flex flex-col cursor-pointer"
                  onClick={() => onSelectMovie(movie)}
                >
                  {/* Poster Card with Letterboxd Hover Overlay */}
                  <div className="lb-poster-card aspect-[2/3] bg-[#1b2228] relative">
                    <img
                      src={movie.posterUrl}
                      alt={movie.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover filter brightness-95 group-hover:brightness-105 transition-all"
                      onError={(e) => {
                        (e.currentTarget as HTMLElement).style.display = 'none';
                      }}
                    />

                    {/* Fallback frame */}
                    <div className="absolute inset-0 -z-10 bg-[#1b2228] flex flex-col items-center justify-center p-3 text-center">
                      <Film className="w-8 h-8 text-[#40bcf4]/50 mb-1" />
                      <span className="text-xs font-bold text-[#ffffff] line-clamp-2">
                        {movie.title}
                      </span>
                    </div>

                    {/* Quick status icons top-right */}
                    <div className="absolute top-2 right-2 flex flex-col gap-1 z-10">
                      {isLiked && (
                        <div
                          className="w-6 h-6 rounded-full bg-[#14181c]/90 border border-[#ff8000] flex items-center justify-center text-[#ff8000] shadow"
                          title="En tus Favoritos"
                        >
                          <Heart className="w-3.5 h-3.5 fill-[#ff8000]" />
                        </div>
                      )}
                      {isWatched && (
                        <div
                          className="w-6 h-6 rounded-full bg-[#14181c]/90 border border-[#00e054] flex items-center justify-center text-[#00e054] shadow"
                          title="Vista"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </div>
                      )}
                      {inWatchlist && (
                        <div
                          className="w-6 h-6 rounded-full bg-[#14181c]/90 border border-[#40bcf4] flex items-center justify-center text-[#40bcf4] shadow"
                          title="En Watchlist"
                        >
                          <Bookmark className="w-3.5 h-3.5 fill-[#40bcf4]" />
                        </div>
                      )}
                    </div>

                    {/* Interactive quick action overlay on hover */}
                    <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-[#14181c] via-[#14181c]/90 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-around z-20">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleInteract(movie, 'watched');
                        }}
                        className={`p-1.5 rounded-full hover:scale-110 transition-transform ${
                          isWatched ? 'text-[#00e054]' : 'text-[#8a9aa8] hover:text-[#00e054]'
                        }`}
                        title={isWatched ? 'Quitar de vistas' : 'Marcar como vista'}
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      {/* Favorito / Like button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleInteract(movie, 'liked');
                        }}
                        className={`p-1.5 rounded-full hover:scale-110 transition-transform ${
                          isLiked
                            ? 'text-[#ff8000] fill-[#ff8000]'
                            : 'text-[#8a9aa8] hover:text-[#ff8000]'
                        }`}
                        title={isLiked ? 'Quitar de Favoritos' : 'Agregar a Favoritos'}
                      >
                        <Heart className={`w-4 h-4 ${isLiked ? 'fill-[#ff8000]' : ''}`} />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleInteract(movie, 'watchlist');
                        }}
                        className={`p-1.5 rounded-full hover:scale-110 transition-transform ${
                          inWatchlist
                            ? 'text-[#40bcf4] fill-[#40bcf4]'
                            : 'text-[#8a9aa8] hover:text-[#40bcf4]'
                        }`}
                        title={inWatchlist ? 'Quitar de Watchlist' : 'Agregar a Watchlist'}
                      >
                        <Bookmark className={`w-4 h-4 ${inWatchlist ? 'fill-[#40bcf4]' : ''}`} />
                      </button>
                    </div>
                  </div>

                  {/* Movie Info Beneath Poster */}
                  <div className="pt-2">
                    <h3 className="font-display text-sm font-bold text-[#ffffff] group-hover:text-[#00e054] transition-colors truncate">
                      {movie.title}
                    </h3>
                    <div className="flex items-center justify-between text-xs text-[#788a99] mt-0.5">
                      <span>{movie.year}</span>
                      <div className="flex items-center gap-1 text-[#00e054] font-semibold tabular-nums">
                        <Star className="w-3 h-3 fill-[#00e054] text-[#00e054]" />
                        <span>{movie.rating}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
