export interface MovieItem {
  id: string;
  title: string;
  originalTitle: string;
  year: number;
  decade: string;
  director: string;
  cast: string[];
  genre: string[];
  duration: string;
  rating: number; // 0 to 5 or 0 to 10 scale
  posterUrl: string;
  backdropUrl: string;
  synopsis: string;
  tagline?: string;
  hall?: string;
  showtimes?: string[];
  vintageClassification?: string;
  awards?: string;
  featured: boolean;
  likesCount?: number;
  reviewsCount?: number;
}

export interface Review {
  id: string;
  movieId: string;
  movieTitle?: string;
  userId: string;
  userName: string;
  rating: number; // 1 to 5 stars
  vintageScoreText?: string;
  comment: string;
  liked?: boolean;
  createdAt: string;
}

export interface LoggedFilmEntry {
  movieId: string;
  movieTitle: string;
  posterUrl: string;
  year: number;
  rating: number;
  liked: boolean;
  loggedAt: string;
  reviewSnippet?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'cinefilo' | 'critico' | 'administrador';
  favoriteGenres: string[];
  registeredAt: string;
  avatarColor?: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  message: string;
}
