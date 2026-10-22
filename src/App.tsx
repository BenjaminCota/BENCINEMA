/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { MovieCatalog } from './components/MovieCatalog';
import { ActivityFeed } from './components/ActivityFeed';
import { MovieDetailModal } from './components/MovieDetailModal';
import { AuthModal } from './components/AuthModal';
import { SecurityBadgeModal } from './components/SecurityBadgeModal';
import { Footer } from './components/Footer';
import { Toast } from './components/Toast';
import { MovieItem, User, Review, ToastMessage } from './types';

export default function App() {
  const [movies, setMovies] = useState<MovieItem[]>([]);
  const [genres, setGenres] = useState<string[]>(['Todos']);
  const [decades, setDecades] = useState<string[]>(['Todas']);
  const [isLoadingMovies, setIsLoadingMovies] = useState(true);

  // Modals & Navigation state
  const [selectedMovie, setSelectedMovie] = useState<MovieItem | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isSecurityModalOpen, setIsSecurityModalOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<'peliculas' | 'favoritos' | 'watchlist' | 'diario'>('peliculas');

  // User state
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [watchedIds, setWatchedIds] = useState<string[]>([]);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [watchlistIds, setWatchlistIds] = useState<string[]>([]);

  // Feed reviews
  const [recentReviews, setRecentReviews] = useState<Review[]>([]);

  // Toast feedback state
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = (type: 'success' | 'error' | 'info', title: string, message: string) => {
    const newToast: ToastMessage = {
      id: 'toast-' + Date.now() + Math.random(),
      type,
      title,
      message,
    };
    setToasts((prev) => [...prev, newToast]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // 1. Load movies & activity feed from server web service
  const fetchMoviesAndActivity = async () => {
    setIsLoadingMovies(true);
    try {
      const [moviesRes, activityRes] = await Promise.all([
        fetch('/api/movies'),
        fetch('/api/activity'),
      ]);

      const moviesData = await moviesRes.json();
      if (moviesData.success && moviesData.movies) {
        setMovies(moviesData.movies);
        if (moviesData.genres) setGenres(moviesData.genres);
        if (moviesData.decades) setDecades(moviesData.decades);
      }

      const activityData = await activityRes.json();
      if (activityData.success && activityData.reviews) {
        setRecentReviews(activityData.reviews);
      }
    } catch {
      addToast('error', 'Error de Conexión', 'No se pudo cargar el catálogo de BENCINEMA.');
    } finally {
      setIsLoadingMovies(false);
    }
  };

  // 2. Check session on load
  const checkSession = async () => {
    const token = localStorage.getItem('cine_token');
    if (!token) {
      // Default demo state for guests
      setWatchedIds(['casablanca-1942', 'metropolis-1927']);
      setLikedIds(['casablanca-1942', 'the-godfather-1972']);
      setWatchlistIds(['rear-window-1954', 'singin-in-the-rain-1952', 'pulp-fiction-1994']);
      return;
    }

    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success && data.user) {
        setCurrentUser(data.user);
        if (data.watched) setWatchedIds(data.watched);
        if (data.liked) setLikedIds(data.liked);
        if (data.watchlist) setWatchlistIds(data.watchlist);
      } else {
        localStorage.removeItem('cine_token');
      }
    } catch {
      localStorage.removeItem('cine_token');
    }
  };

  useEffect(() => {
    fetchMoviesAndActivity();
    checkSession();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('cine_token');
    setCurrentUser(null);
    setWatchedIds([]);
    setLikedIds([]);
    setWatchlistIds([]);
    addToast('info', 'Sesión Finalizada', 'Has cerrado tu cuenta en BENCINEMA.');
  };

  // Handle Letterboxd toggles (Watched, Liked / Favorito, Watchlist)
  const handleToggleInteract = async (
    movie: MovieItem,
    action: 'watched' | 'liked' | 'watchlist'
  ) => {
    const token = localStorage.getItem('cine_token');

    // If not authenticated, prompt or use local guest state
    if (!token) {
      if (action === 'watched') {
        setWatchedIds((prev) =>
          prev.includes(movie.id) ? prev.filter((id) => id !== movie.id) : [...prev, movie.id]
        );
        addToast(
          'success',
          watchedIds.includes(movie.id) ? 'Desmarcada' : '¡Película Vista!',
          `"${movie.title}" actualizada en tu diario.`
        );
      } else if (action === 'liked') {
        const isCurrentlyLiked = likedIds.includes(movie.id);
        setLikedIds((prev) =>
          isCurrentlyLiked ? prev.filter((id) => id !== movie.id) : [...prev, movie.id]
        );
        addToast(
          'success',
          isCurrentlyLiked ? 'Removida de Favoritos' : '¡Agregada a Favoritos!',
          isCurrentlyLiked
            ? `"${movie.title}" se quitó de tus favoritos.`
            : `"${movie.title}" se agregó a tu apartado de Favoritos.`
        );
      } else if (action === 'watchlist') {
        const isInWatchlist = watchlistIds.includes(movie.id);
        setWatchlistIds((prev) =>
          isInWatchlist ? prev.filter((id) => id !== movie.id) : [...prev, movie.id]
        );
        addToast(
          'info',
          isInWatchlist ? 'Removida de Watchlist' : '¡Agregada a Watchlist!',
          `"${movie.title}" guardada en tu lista de pendientes.`
        );
      }
      return;
    }

    try {
      const res = await fetch(`/api/movies/${movie.id}/interact`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action }),
      });

      const data = await res.json();
      if (data.success) {
        if (action === 'watched') {
          setWatchedIds((prev) =>
            data.active ? [...prev, movie.id] : prev.filter((id) => id !== movie.id)
          );
          addToast(
            'success',
            data.active ? '¡Película Vista!' : 'Removida de Vistas',
            `"${movie.title}" actualizada en tu diario.`
          );
        } else if (action === 'liked') {
          setLikedIds((prev) =>
            data.active ? [...prev, movie.id] : prev.filter((id) => id !== movie.id)
          );
          addToast(
            'success',
            data.active ? '¡Agregada a Favoritos!' : 'Removida de Favoritos',
            data.active
              ? `"${movie.title}" ahora está en tu apartado de Favoritos.`
              : `"${movie.title}" fue quitada de Favoritos.`
          );
        } else if (action === 'watchlist') {
          setWatchlistIds((prev) =>
            data.active ? [...prev, movie.id] : prev.filter((id) => id !== movie.id)
          );
          addToast(
            'info',
            data.active ? 'Agregada a Watchlist' : 'Removida de Watchlist',
            `"${movie.title}" guardada para ver luego.`
          );
        }
      }
    } catch {
      addToast('error', 'Error', 'No se pudo actualizar tu interacción.');
    }
  };

  // Submit Review / Star Log (Letterboxd Style)
  const handleAddReview = async (
    movieId: string,
    userName: string,
    rating: number,
    comment: string,
    liked: boolean
  ): Promise<boolean> => {
    try {
      const res = await fetch(`/api/movies/${movieId}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userName, rating, comment, liked }),
      });

      const data = await res.json();
      if (data.success && data.review) {
        // Mark as watched automatically when reviewed
        setWatchedIds((prev) => (prev.includes(movieId) ? prev : [...prev, movieId]));
        if (liked) {
          setLikedIds((prev) => (prev.includes(movieId) ? prev : [...prev, movieId]));
        }

        // Prepend to activity feed
        setRecentReviews((prev) => [data.review, ...prev]);

        addToast(
          'success',
          '¡Reseña Publicada!',
          `Calificaste con ${rating} estrellas verdes en tu diario de BENCINEMA.`
        );
        return true;
      } else {
        addToast('error', 'Error', data.error || 'No se pudo registrar la reseña.');
        return false;
      }
    } catch {
      addToast('error', 'Error', 'Falla en el servicio de reseñas.');
      return false;
    }
  };

  const handleNavigate = (section: string) => {
    if (section === 'peliculas') {
      setActiveSection('peliculas');
      const el = document.getElementById('peliculas-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    } else if (section === 'favoritos') {
      setActiveSection('favoritos');
      const el = document.getElementById('peliculas-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    } else if (section === 'watchlist') {
      setActiveSection('watchlist');
      const el = document.getElementById('peliculas-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    } else if (section === 'diario') {
      setActiveSection('diario');
      const el = document.getElementById('diario-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[#14181c] text-[#9ab] flex flex-col font-sans selection:bg-[#00e054] selection:text-[#14181c]">
      {/* 1. Header with Favoritos and Watchlist tabs */}
      <Header
        currentUser={currentUser}
        watchedCount={watchedIds.length}
        likedCount={likedIds.length}
        watchlistCount={watchlistIds.length}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onOpenSecurityInfo={() => setIsSecurityModalOpen(true)}
        onLogout={handleLogout}
        activeSection={activeSection}
        onNavigate={handleNavigate}
      />

      {/* 2. Main Body */}
      <main className="flex-1">
        {/* Hero Section */}
        <HeroSection
          onExploreMovies={() => handleNavigate('peliculas')}
          onOpenAuth={() => setIsAuthModalOpen(true)}
          isLoggedIn={Boolean(currentUser)}
        />

        {/* Movie Catalog (All, Favoritos or Watchlist Filter) */}
        <MovieCatalog
          movies={movies}
          genres={genres}
          decades={decades}
          watchedIds={watchedIds}
          likedIds={likedIds}
          watchlistIds={watchlistIds}
          onSelectMovie={(movie) => setSelectedMovie(movie)}
          onToggleInteract={handleToggleInteract}
          isLoading={isLoadingMovies}
          filterMode={
            activeSection === 'favoritos'
              ? 'favoritos'
              : activeSection === 'watchlist'
              ? 'watchlist'
              : 'all'
          }
          onResetFilterMode={() => setActiveSection('peliculas')}
        />

        {/* Social Activity Feed / Recent Reviews */}
        <ActivityFeed
          reviews={recentReviews}
          movies={movies}
          onSelectMovie={(movie) => setSelectedMovie(movie)}
        />
      </main>

      {/* 3. Footer */}
      <Footer
        onOpenSecurityInfo={() => setIsSecurityModalOpen(true)}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onNavigate={handleNavigate}
      />

      {/* 4. Film Detail & Letterboxd Action Modal with Regresar Button */}
      {selectedMovie && (
        <MovieDetailModal
          movie={selectedMovie}
          onClose={() => setSelectedMovie(null)}
          isWatched={watchedIds.includes(selectedMovie.id)}
          isLiked={likedIds.includes(selectedMovie.id)}
          inWatchlist={watchlistIds.includes(selectedMovie.id)}
          onToggleInteract={handleToggleInteract}
          onAddReview={handleAddReview}
          currentUser={currentUser}
        />
      )}

      {/* 5. User Registration & Login Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          fetchMoviesAndActivity();
        }}
        onNotify={addToast}
      />

      {/* 6. Security & Movie API Modal (Only Movie API information) */}
      <SecurityBadgeModal
        isOpen={isSecurityModalOpen}
        onClose={() => setIsSecurityModalOpen(false)}
      />

      {/* 7. Toast Feedback */}
      <Toast toasts={toasts} onDismiss={removeToast} />
    </div>
  );
}
