import React from 'react';
import { Star, Heart, Clock, Film } from 'lucide-react';
import { Review, MovieItem } from '../types';

interface ActivityFeedProps {
  reviews: Review[];
  movies: MovieItem[];
  onSelectMovie: (movie: MovieItem) => void;
}

export const ActivityFeed: React.FC<ActivityFeedProps> = ({
  reviews,
  movies,
  onSelectMovie,
}) => {
  return (
    <section id="diario-section" className="py-12 sm:py-16 bg-[#181e24] border-t border-[#242c34]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pb-4 border-b border-[#242c34]">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#00e054] mb-1">
              <span>Comunidad Cinéfila</span>
              <span aria-hidden="true">·</span>
              <span>Diario & Reseñas</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#ffffff]">
              Últimas Críticas en BENCINEMA
            </h2>
          </div>
          <p className="text-xs text-[#8a9aa8]">
            Lo que los cinéfilos están viendo y opinando ahora mismo
          </p>
        </div>

        {reviews.length === 0 ? (
          <div className="text-center py-12 text-sm text-[#788a99]">
            Aún no hay reseñas registradas. ¡Sé el primero en calificar una película!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {reviews.map((rev) => {
              const matchedMovie = movies.find((m) => m.id === rev.movieId);

              return (
                <div
                  key={rev.id}
                  className="p-5 rounded-lg bg-[#14181c] border border-[#26303a] hover:border-[#00e054]/50 transition-all flex flex-col justify-between"
                >
                  <div>
                    {/* Header: User avatar and movie title */}
                    <div className="flex items-start gap-3 mb-3">
                      {matchedMovie && (
                        <div
                          className="w-12 h-16 rounded overflow-hidden bg-[#242c34] shrink-0 cursor-pointer lb-poster-card"
                          onClick={() => matchedMovie && onSelectMovie(matchedMovie)}
                        >
                          <img
                            src={matchedMovie.posterUrl}
                            alt={matchedMovie.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <h4
                          onClick={() => matchedMovie && onSelectMovie(matchedMovie)}
                          className="font-display text-sm font-bold text-[#ffffff] hover:text-[#00e054] cursor-pointer truncate"
                        >
                          {rev.movieTitle || matchedMovie?.title || 'Película'}
                        </h4>

                        <div className="flex items-center gap-2 text-xs text-[#788a99] mt-0.5">
                          <span className="font-semibold text-[#8a9aa8]">{rev.userName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-[11px]">
                            {new Date(rev.createdAt).toLocaleDateString('es-ES', {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </span>
                        </div>

                        {/* Letterboxd Green Star Rating */}
                        <div className="flex items-center gap-1.5 mt-1.5">
                          <div className="flex items-center gap-0.5">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`w-3.5 h-3.5 ${
                                  i < rev.rating
                                    ? 'fill-[#00e054] text-[#00e054]'
                                    : 'text-[#2c3844]'
                                }`}
                              />
                            ))}
                          </div>
                          {rev.liked && (
                            <Heart className="w-3.5 h-3.5 fill-[#ff8000] text-[#ff8000]" />
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Review Commentary */}
                    <p className="text-xs text-[#cad4df] leading-relaxed line-clamp-4 mt-2">
                      "{rev.comment}"
                    </p>
                  </div>

                  <div className="pt-3 mt-4 border-t border-[#222b34] flex items-center justify-between text-[11px] text-[#788a99]">
                    <span>BENCINEMA Log</span>
                    <button
                      onClick={() => matchedMovie && onSelectMovie(matchedMovie)}
                      className="text-[#00e054] hover:underline font-semibold"
                    >
                      Ver Ficha →
                    </button>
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
