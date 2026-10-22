import React, { useState, useEffect } from 'react';
import { X, ArrowLeft, Star, Eye, Heart, Bookmark, Clock, CheckCircle2, MessageSquare, Send } from 'lucide-react';
import { MovieItem, Review } from '../types';

interface MovieDetailModalProps {
  movie: MovieItem | null;
  onClose: () => void;
  isWatched: boolean;
  isLiked: boolean;
  inWatchlist: boolean;
  onToggleInteract: (movie: MovieItem, action: 'watched' | 'liked' | 'watchlist') => void;
  onAddReview: (movieId: string, userName: string, rating: number, comment: string, liked: boolean) => Promise<boolean>;
  currentUser: { name: string } | null;
}

export const MovieDetailModal: React.FC<MovieDetailModalProps> = ({
  movie,
  onClose,
  isWatched,
  isLiked,
  inWatchlist,
  onToggleInteract,
  onAddReview,
  currentUser,
}) => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoadingReviews, setIsLoadingReviews] = useState(false);

  // Review & Rating state
  const [reviewerName, setReviewerName] = useState(currentUser?.name || '');
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [comment, setComment] = useState<string>('');
  const [likedWithReview, setLikedWithReview] = useState<boolean>(isLiked);
  const [reviewError, setReviewError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState(false);

  useEffect(() => {
    if (movie) {
      fetchReviews(movie.id);
    }
  }, [movie]);

  useEffect(() => {
    if (currentUser?.name && !reviewerName) {
      setReviewerName(currentUser.name);
    }
  }, [currentUser]);

  const fetchReviews = async (movieId: string) => {
    setIsLoadingReviews(true);
    try {
      const res = await fetch(`/api/movies/${movieId}/reviews`);
      const data = await res.json();
      if (data.success && data.reviews) {
        setReviews(data.reviews);
      }
    } catch {
      // Keep existing
    } finally {
      setIsLoadingReviews(false);
    }
  };

  if (!movie) return null;

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError('');

    if (!reviewerName.trim()) {
      setReviewError('Por favor ingresa tu nombre de usuario para firmar la reseña.');
      return;
    }

    if (comment.trim().length < 4) {
      setReviewError('La reseña debe tener al menos 4 caracteres.');
      return;
    }

    setIsSubmitting(true);
    const success = await onAddReview(
      movie.id,
      reviewerName.trim(),
      rating,
      comment.trim(),
      likedWithReview
    );
    setIsSubmitting(false);

    if (success) {
      setComment('');
      setReviewSuccess(true);
      setTimeout(() => setReviewSuccess(false), 4000);
      fetchReviews(movie.id);
    } else {
      setReviewError('No se pudo guardar la reseña. Intenta nuevamente.');
    }
  };

  const activeStarCount = hoverRating ?? rating;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl bg-[#181e24] border border-[#2b3540] rounded-xl overflow-hidden shadow-2xl my-6">
        {/* Back Button (Regresar) requested by user */}
        <button
          onClick={onClose}
          className="absolute top-4 left-4 z-20 px-3.5 py-1.5 rounded-full bg-[#14181c]/90 border border-[#2c3844] hover:border-[#00e054] text-[#cad4df] hover:text-[#00e054] text-xs font-bold transition-all flex items-center gap-1.5 shadow-lg backdrop-blur-sm"
          aria-label="Regresar a películas"
        >
          <ArrowLeft className="w-4 h-4 text-[#00e054]" />
          <span>Regresar</span>
        </button>

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-[#14181c]/90 border border-[#2c3844] flex items-center justify-center text-[#8a9aa8] hover:text-[#ffffff] hover:border-[#00e054] transition-colors shadow-lg backdrop-blur-sm"
          aria-label="Cerrar ficha"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Backdrop Banner */}
        <div className="relative h-48 sm:h-64 bg-[#14181c] overflow-hidden">
          <img
            src={movie.backdropUrl || movie.posterUrl}
            alt={movie.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center filter brightness-50 contrast-125"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#181e24] via-[#181e24]/70 to-transparent" />
          <div className="absolute bottom-4 left-6 right-16">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider uppercase text-[#00e054] mb-1">
              <span>{movie.year}</span>
              <span aria-hidden="true">·</span>
              <span>{movie.duration}</span>
              <span aria-hidden="true">·</span>
              <span>{movie.genre.join(', ')}</span>
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-black text-[#ffffff]">
              {movie.title}
            </h2>
            {movie.tagline && (
              <p className="text-xs sm:text-sm text-[#9ab] italic mt-1 line-clamp-1">
                "{movie.tagline}"
              </p>
            )}
          </div>
        </div>

        {/* Modal Main Content */}
        <div className="p-6 sm:p-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Left: Poster & Technical credits */}
            <div className="space-y-4">
              <div className="aspect-[2/3] rounded-md overflow-hidden border border-[#26303a] shadow-lg bg-[#14181c]">
                <img
                  src={movie.posterUrl}
                  alt={movie.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-4 rounded-md bg-[#14181c] border border-[#26303a] space-y-2 text-xs">
                <div>
                  <span className="text-[#788a99] block font-semibold">Dirección:</span>
                  <span className="font-bold text-[#ffffff]">{movie.director}</span>
                </div>
                <div>
                  <span className="text-[#788a99] block font-semibold">Reparto:</span>
                  <span className="text-[#cad4df]">{movie.cast.join(', ')}</span>
                </div>
                <div className="pt-2 border-t border-[#222b34] flex items-center justify-between text-[#8a9aa8]">
                  <span>Calificación Media:</span>
                  <div className="flex items-center gap-1 text-[#00e054] font-bold tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-[#00e054] text-[#00e054]" />
                    <span>{movie.rating} / 5</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Center/Right: Synopsis & Letterboxd Action Panel */}
            <div className="md:col-span-2 space-y-6">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#00e054] mb-2">
                  Sinopsis
                </h3>
                <p className="text-sm text-[#cad4df] leading-relaxed">
                  {movie.synopsis}
                </p>
              </div>

              {/* Letterboxd Action Bar (Watched, Like, Watchlist) */}
              <div className="p-5 rounded-lg bg-[#14181c] border border-[#26303a] space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#ffffff]">
                    Tu Actividad con esta Película
                  </span>
                  <span className="text-xs text-[#788a99]">BENCINEMA Log</span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => onToggleInteract(movie, 'watched')}
                    className={`py-3 px-2 rounded-md border text-xs font-bold flex flex-col items-center justify-center gap-1.5 transition-all ${
                      isWatched
                        ? 'border-[#00e054] bg-[#00e054]/15 text-[#00e054]'
                        : 'border-[#2c3844] bg-[#1c242c] text-[#8a9aa8] hover:text-[#ffffff] hover:border-[#3d4f60]'
                    }`}
                  >
                    <Eye className="w-4 h-4" />
                    <span>{isWatched ? 'Vista' : 'Marcar Vista'}</span>
                  </button>

                  <button
                    onClick={() => onToggleInteract(movie, 'liked')}
                    className={`py-3 px-2 rounded-md border text-xs font-bold flex flex-col items-center justify-center gap-1.5 transition-all ${
                      isLiked
                        ? 'border-[#ff8000] bg-[#ff8000]/15 text-[#ff8000]'
                        : 'border-[#2c3844] bg-[#1c242c] text-[#8a9aa8] hover:text-[#ffffff] hover:border-[#3d4f60]'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${isLiked ? 'fill-[#ff8000]' : ''}`} />
                    <span>{isLiked ? 'Te Gusta' : 'Me Gusta'}</span>
                  </button>

                  <button
                    onClick={() => onToggleInteract(movie, 'watchlist')}
                    className={`py-3 px-2 rounded-md border text-xs font-bold flex flex-col items-center justify-center gap-1.5 transition-all ${
                      inWatchlist
                        ? 'border-[#40bcf4] bg-[#40bcf4]/15 text-[#40bcf4]'
                        : 'border-[#2c3844] bg-[#1c242c] text-[#8a9aa8] hover:text-[#ffffff] hover:border-[#3d4f60]'
                    }`}
                  >
                    <Bookmark className={`w-4 h-4 ${inWatchlist ? 'fill-[#40bcf4]' : ''}`} />
                    <span>{inWatchlist ? 'En Watchlist' : 'Watchlist'}</span>
                  </button>
                </div>
              </div>

              {/* Log & Review Form (Letterboxd Style) */}
              <form onSubmit={handleReviewSubmit} className="p-5 rounded-lg bg-[#14181c] border border-[#26303a] space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#00e054] flex items-center gap-1.5">
                    <MessageSquare className="w-4 h-4" />
                    <span>Registrar o Calificar en tu Diario</span>
                  </h4>

                  {/* 5 Green Stars Picker */}
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(null)}
                        className="p-1 hover:scale-110 transition-transform focus:outline-none"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= activeStarCount
                              ? 'fill-[#00e054] text-[#00e054]'
                              : 'text-[#2b3844]'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="text-xs font-bold text-[#00e054] ml-2 tabular-nums">
                      {rating} / 5
                    </span>
                  </div>
                </div>

                {reviewSuccess && (
                  <div className="p-3 bg-[#00e054]/15 border border-[#00e054]/40 rounded text-xs text-[#00e054] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>¡Reseña registrada con éxito en BENCINEMA!</span>
                  </div>
                )}

                {reviewError && (
                  <div className="p-3 bg-[#ef4444]/15 border border-[#ef4444]/40 rounded text-xs text-[#fca5a5]">
                    {reviewError}
                  </div>
                )}

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#8a9aa8] mb-1">Tu Nombre:</label>
                    <input
                      type="text"
                      value={reviewerName}
                      onChange={(e) => setReviewerName(e.target.value)}
                      placeholder="Ej. Benja López"
                      className="w-full px-3 py-2 text-xs bg-[#181e24] border border-[#2c3844] rounded text-[#ffffff] focus:outline-none focus:border-[#00e054]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#8a9aa8] mb-1">Tu Crítica / Reseña:</label>
                    <textarea
                      rows={3}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Escribe qué te pareció la dirección, actuaciones, música o ritmo..."
                      className="w-full px-3 py-2 text-xs bg-[#181e24] border border-[#2c3844] rounded text-[#ffffff] focus:outline-none focus:border-[#00e054] resize-none"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <label className="flex items-center gap-2 text-xs text-[#8a9aa8] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={likedWithReview}
                        onChange={(e) => setLikedWithReview(e.target.checked)}
                        className="rounded border-[#2c3844] text-[#ff8000] focus:ring-[#ff8000]"
                      />
                      <span>Dar "Me Gusta" a esta película</span>
                    </label>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="px-5 py-2 text-xs font-bold uppercase tracking-wider text-[#14181c] bg-[#00e054] hover:bg-[#00c549] rounded-md transition-colors disabled:opacity-50 flex items-center gap-1.5 shadow"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isSubmitting ? 'Guardando...' : 'Guardar Log'}</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>

          {/* Reviews List */}
          <div className="pt-6 border-t border-[#242c34] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#ffffff]">
                Críticas de la Comunidad ({reviews.length})
              </h3>
            </div>

            {isLoadingReviews ? (
              <div className="text-center py-6 text-xs text-[#788a99]">
                Cargando opiniones de cinéfilos...
              </div>
            ) : reviews.length === 0 ? (
              <div className="text-center py-6 text-xs text-[#788a99]">
                Aún no hay críticas para esta película. ¡Sé el primero en calificarla!
              </div>
            ) : (
              <div className="space-y-3">
                {reviews.map((rev) => (
                  <div key={rev.id} className="p-4 rounded-md bg-[#14181c] border border-[#242c34]">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-[#00e054] text-[#14181c] flex items-center justify-center text-[10px] font-bold">
                          {rev.userName.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-xs font-bold text-[#ffffff]">{rev.userName}</span>
                        {rev.liked && (
                          <Heart className="w-3 h-3 fill-[#ff8000] text-[#ff8000]" />
                        )}
                      </div>

                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3 h-3 ${
                              i < rev.rating
                                ? 'fill-[#00e054] text-[#00e054]'
                                : 'text-[#2b3844]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-[#cad4df] leading-relaxed">
                      "{rev.comment}"
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bottom Regresar button */}
          <div className="pt-4 border-t border-[#242c34] flex justify-start">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-md bg-[#14181c] border border-[#2b3540] hover:border-[#00e054] text-xs font-bold text-[#8a9aa8] hover:text-[#00e054] transition-all flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4 text-[#00e054]" />
              <span>Regresar a la Cartelera</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
