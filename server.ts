import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';
import { Pool } from 'pg';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Falta ${name} en el entorno.`);
  }
  return value;
}

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET = requireEnv('SESSION_SECRET');
const MOVIE_API_KEY = process.env.MOVIE_API_KEY;

// When running the Docker Compose stack, only /api/* is mounted here — the
// frontend is a separate container serving the Vite dev server.
const SERVE_FRONTEND = process.env.SERVE_FRONTEND !== 'false';

// Local PostgreSQL Connection (used by the Docker Compose "db" container so the
// app does not depend on Supabase cloud to demonstrate volume persistence).
const DATABASE_URL = process.env.DATABASE_URL;
const pgPool = DATABASE_URL ? new Pool({ connectionString: DATABASE_URL }) : null;

// Supabase Connection Configuration
const rawSupabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const rawSupabaseAnonKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!DATABASE_URL && (!rawSupabaseUrl || !rawSupabaseAnonKey)) {
  throw new Error('Debe configurar DATABASE_URL (PostgreSQL local) o SUPABASE_URL/SUPABASE_ANON_KEY en el entorno.');
}

// Placeholder values let the Supabase client construct without crashing when
// only the local Postgres container (DATABASE_URL) is configured; every call
// site already falls back gracefully if these requests fail.
const SUPABASE_URL = rawSupabaseUrl || 'http://localhost:54321';
const SUPABASE_ANON_KEY = rawSupabaseAnonKey || 'local-docker-placeholder-key';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Body parsers
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Security headers middleware
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.removeHeader('X-Powered-By');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Simple in-memory rate limiter for auth endpoints
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute
const MAX_ATTEMPTS = 20;

function rateLimiter(req: Request, res: Response, next: NextFunction) {
  const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const record = rateLimitMap.get(ip);

  if (!record || now > record.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
    return next();
  }

  if (record.count >= MAX_ATTEMPTS) {
    return res.status(429).json({
      success: false,
      error: 'Demasiadas solicitudes. Por motivos de seguridad, intente nuevamente en un minuto.',
    });
  }

  record.count += 1;
  next();
}

// Security: Hash password with salt (PBKDF2 SHA-512)
function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const generatedSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, generatedSalt, 1000, 64, 'sha512').toString('hex');
  return { hash, salt: generatedSalt };
}

function verifyPassword(password: string, hash: string, salt: string): boolean {
  const calculatedHash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(calculatedHash, 'hex'));
}

// Generate secure session token
function generateToken(userId: string): string {
  const payload = `${userId}:${Date.now()}`;
  const hmac = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
  return Buffer.from(`${payload}:${hmac}`).toString('base64');
}

function verifyToken(token: string): string | null {
  try {
    const decoded = Buffer.from(token, 'base64').toString('ascii');
    const [userId, timestampStr, hmac] = decoded.split(':');
    if (!userId || !timestampStr || !hmac) return null;

    const payload = `${userId}:${timestampStr}`;
    const expectedHmac = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
    if (hmac !== expectedHmac) return null;

    // Check expiration (7 days)
    const timestamp = parseInt(timestampStr, 10);
    if (Date.now() - timestamp > 7 * 24 * 60 * 60 * 1000) return null;

    return userId;
  } catch {
    return null;
  }
}

// Resolve a stored user profile by email, preferring the local Postgres
// container (Docker persistence demo), then Supabase, then the in-memory map.
async function findProfileByEmail(normalizedEmail: string): Promise<User | null> {
  if (pgPool) {
    try {
      const { rows } = await pgPool.query(
        'SELECT id, name, email, password_hash, salt, role, favorite_genres, avatar_color, created_at FROM profiles WHERE email = $1',
        [normalizedEmail]
      );
      if (rows[0]) return mapDbRowToUser(rows[0]);
    } catch (err) {
      console.warn('[Postgres Profile Lookup Warn]', err);
    }
  } else {
    try {
      const { data } = await supabase.from('profiles').select('*').eq('email', normalizedEmail).maybeSingle();
      if (data) return mapDbRowToUser(data);
    } catch {
      // Fall through to in-memory check below
    }
  }

  for (const u of users.values()) {
    if (u.email.toLowerCase() === normalizedEmail) return u;
  }
  return null;
}

async function insertProfile(user: User): Promise<void> {
  if (pgPool) {
    try {
      await pgPool.query(
        `INSERT INTO profiles (id, name, email, password_hash, salt, role, avatar_color, favorite_genres, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (id) DO NOTHING`,
        [user.id, user.name, user.email, user.passwordHash, user.salt, user.role, user.avatarColor, user.favoriteGenres, user.registeredAt]
      );
    } catch (err) {
      console.warn('[Postgres Profile Insert Warn]', err);
    }
    return;
  }

  try {
    await supabase.from('profiles').insert([
      {
        id: user.id,
        name: user.name,
        email: user.email,
        password_hash: user.passwordHash,
        salt: user.salt,
        role: user.role,
        avatar_color: user.avatarColor,
        favorite_genres: user.favoriteGenres,
        created_at: user.registeredAt,
      },
    ]);
  } catch (supabaseError) {
    console.warn('[Supabase Profiles Insert Warn]', supabaseError);
  }
}

function mapDbRowToUser(row: any): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    salt: row.salt,
    role: row.role || 'cinefilo',
    favoriteGenres: row.favorite_genres || ['Cine General'],
    registeredAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
    avatarColor: row.avatar_color || '#00e054',
  };
}

// Types
export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  salt: string;
  role: 'cinefilo' | 'critico' | 'administrador';
  favoriteGenres: string[];
  registeredAt: string;
  avatarColor: string;
}

export interface Review {
  id: string;
  movieId: string;
  movieTitle: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  liked: boolean;
  createdAt: string;
}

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
  rating: number;
  posterUrl: string;
  backdropUrl: string;
  synopsis: string;
  tagline: string;
  curatorNote: string;
  featured: boolean;
  likesCount: number;
  reviewsCount: number;
}

// In-Memory Fallback Collections (Guarantees zero-downtime if Supabase tables haven't been run yet)
const users: Map<string, User> = new Map();
const reviews: Review[] = [];
const watchedMap: Map<string, Set<string>> = new Map();
const likedMap: Map<string, Set<string>> = new Map();
const watchlistMap: Map<string, Set<string>> = new Map();

// Seed initial demo user for BENCINEMA
const demoSalt = crypto.randomBytes(16).toString('hex');
const demoPassword = process.env.DEMO_USER_PASSWORD || crypto.randomBytes(32).toString('hex');
const demoHash = crypto.pbkdf2Sync(demoPassword, demoSalt, 1000, 64, 'sha512').toString('hex');
const demoUser: User = {
  id: 'user_benja_01',
  name: 'Benja López',
  email: 'benja@bencinema.com',
  passwordHash: demoHash,
  salt: demoSalt,
  role: 'cinefilo',
  favoriteGenres: ['Cine Negro', 'Ciencia Ficción', 'Suspense'],
  registeredAt: new Date('2024-01-15').toISOString(),
  avatarColor: '#00e054',
};
users.set(demoUser.id, demoUser);
watchedMap.set(demoUser.id, new Set(['casablanca-1942', 'metropolis-1927', 'rear-window-1954']));
likedMap.set(demoUser.id, new Set(['casablanca-1942', 'metropolis-1927']));
watchlistMap.set(demoUser.id, new Set(['citizen-kane-1941', 'singin-in-the-rain-1952']));

// Letterboxd-style Curated Film Catalog
const moviesCatalog: MovieItem[] = [
  {
    id: 'casablanca-1942',
    title: 'Casablanca',
    originalTitle: 'Casablanca',
    year: 1942,
    decade: 'Años 40',
    director: 'Michael Curtiz',
    cast: ['Humphrey Bogart', 'Ingrid Bergman', 'Paul Henreid', 'Claude Rains'],
    genre: ['Cine Negro', 'Drama', 'Romance'],
    duration: '102 min',
    rating: 4.8,
    posterUrl: '/src/assets/images/vintage_film_casablanca_1792119055483.jpg',
    backdropUrl: '/src/assets/images/hero_vintage_theatre_1792119054778.jpg',
    synopsis: 'En la convulsa ciudad marroquí de Casablanca durante la Segunda Guerra Mundial, Rick Blaine, un expatriado cínico que regenta el club nocturno más concurrido, se enfrenta al dilema de su vida cuando su antiguo amor vuelve a cruzarse en su camino.',
    tagline: 'De todos los bares de todas las ciudades del mundo, ella tenía que entrar en el mío.',
    curatorNote: 'Una de las películas más amadas de la historia del cine. Guion impecable y química legendaria entre Bogart y Bergman.',
    featured: true,
    likesCount: 1420,
    reviewsCount: 382,
  },
  {
    id: 'metropolis-1927',
    title: 'Metrópolis',
    originalTitle: 'Metropolis',
    year: 1927,
    decade: 'Años 20',
    director: 'Fritz Lang',
    cast: ['Brigitte Helm', 'Alfred Abel', 'Gustav Fröhlich', 'Rudolf Klein-Rogge'],
    genre: ['Ciencia Ficción', 'Expresionismo', 'Mudo'],
    duration: '153 min',
    rating: 4.7,
    posterUrl: '/src/assets/images/vintage_film_metropolis_1792119056265.jpg',
    backdropUrl: '/src/assets/images/hero_vintage_theatre_1792119054778.jpg',
    synopsis: 'En una megalópolis del siglo XXI dividida entre gobernantes en las alturas y obreros en las profundidades, el mediador entre el cerebro y las manos debe ser el corazón.',
    tagline: 'No puede haber entendimiento entre las manos y el cerebro a menos que el corazón sea su mediador.',
    curatorNote: 'Monumento del expresionismo alemán y pilar fundacional de la ciencia ficción cinematográfica.',
    featured: true,
    likesCount: 980,
    reviewsCount: 245,
  },
  {
    id: 'singin-in-the-rain-1952',
    title: "Cantando bajo la Lluvia (Singin' in the Rain)",
    originalTitle: "Singin' in the Rain",
    year: 1952,
    decade: 'Años 50',
    director: 'Gene Kelly & Stanley Donen',
    cast: ['Gene Kelly', 'Debbie Reynolds', 'Donald O’Connor', 'Jean Hagen'],
    genre: ['Musical', 'Comedia', 'Romance'],
    duration: '103 min',
    rating: 4.9,
    posterUrl: '/src/assets/images/vintage_film_singing_rain_1792119056833.jpg',
    backdropUrl: '/src/assets/images/hero_vintage_theatre_1792119054778.jpg',
    synopsis: 'Hollywood, 1927. La transición del cine mudo al sonoro sacude a las grandes estrellas de los estudios mientras una comedia musical nace en medio de la lluvia.',
    tagline: '¡Qué gloriosa sensación, vuelvo a ser feliz otra vez!',
    curatorNote: 'La cúspide del musical en Technicolor. Alegre, brillante y con una coreografía insuperable.',
    featured: true,
    likesCount: 1640,
    reviewsCount: 410,
  },
  {
    id: 'citizen-kane-1941',
    title: 'Ciudadano Kane',
    originalTitle: 'Citizen Kane',
    year: 1941,
    decade: 'Años 40',
    director: 'Orson Welles',
    cast: ['Orson Welles', 'Joseph Cotten', 'Dorothy Comingore', 'Agnes Moorehead'],
    genre: ['Drama', 'Misterio'],
    duration: '119 min',
    rating: 4.6,
    posterUrl: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&auto=format&fit=crop&q=80',
    backdropUrl: '/src/assets/images/hero_vintage_theatre_1792119054778.jpg',
    synopsis: 'Tras la solitaria muerte del magnate de la prensa Charles Foster Kane murmurando la palabra "Rosebud", un periodista emprende una investigación a fondo en el rompecabezas de su vida.',
    tagline: 'Es una leyenda... una incógnita... un misterio.',
    curatorNote: 'Revolucionó para siempre el lenguaje técnico del cine: profundidad de campo, montaje no lineal y techos visibles.',
    featured: false,
    likesCount: 1210,
    reviewsCount: 312,
  },
  {
    id: 'rear-window-1954',
    title: 'La Ventana Indiscreta (Rear Window)',
    originalTitle: 'Rear Window',
    year: 1954,
    decade: 'Años 50',
    director: 'Alfred Hitchcock',
    cast: ['James Stewart', 'Grace Kelly', 'Wendell Corey', 'Thelma Ritter'],
    genre: ['Suspense', 'Misterio'],
    duration: '112 min',
    rating: 4.8,
    posterUrl: 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=800&auto=format&fit=crop&q=80',
    backdropUrl: '/src/assets/images/hero_vintage_theatre_1792119054778.jpg',
    synopsis: 'Un fotógrafo en silla de ruedas con una pierna enyesada pasa el tiempo observando a sus vecinos por la ventana de su patio, hasta convencerse de que uno de ellos ha cometido un asesinato.',
    tagline: '¿Alguna vez has visto algo que desearías no haber visto jamás?',
    curatorNote: 'Una obra cumbre del suspense puro sobre el propio acto de mirar cine.',
    featured: false,
    likesCount: 1530,
    reviewsCount: 395,
  },
  {
    id: 'sunset-boulevard-1950',
    title: 'El Crepúsculo de los Dioses (Sunset Boulevard)',
    originalTitle: 'Sunset Boulevard',
    year: 1950,
    decade: 'Años 50',
    director: 'Billy Wilder',
    cast: ['William Holden', 'Gloria Swanson', 'Erich von Stroheim'],
    genre: ['Cine Negro', 'Drama'],
    duration: '110 min',
    rating: 4.7,
    posterUrl: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=800&auto=format&fit=crop&q=80',
    backdropUrl: '/src/assets/images/hero_vintage_theatre_1792119054778.jpg',
    synopsis: 'Un guionista en dificultades se refugia en la decadente mansión de una antigua estrella del cine mudo que sueña con un triunfal regreso a la pantalla.',
    tagline: 'Yo soy grande. Son las películas las que se han vuelto pequeñas.',
    curatorNote: 'Retrato cínico e inolvidable de la fábrica de sueños de Hollywood.',
    featured: false,
    likesCount: 1140,
    reviewsCount: 288,
  },
  {
    id: 'pulp-fiction-1994',
    title: 'Pulp Fiction',
    originalTitle: 'Pulp Fiction',
    year: 1994,
    decade: 'Años 90',
    director: 'Quentin Tarantino',
    cast: ['John Travolta', 'Samuel L. Jackson', 'Uma Thurman', 'Bruce Willis'],
    genre: ['Crimen', 'Drama'],
    duration: '154 min',
    rating: 4.9,
    posterUrl: 'https://images.unsplash.com/photo-1594909122845-11baa439b7bf?w=800&auto=format&fit=crop&q=80',
    backdropUrl: '/src/assets/images/hero_vintage_theatre_1792119054778.jpg',
    synopsis: 'Las vidas de dos matones de la mafia, la esposa de su jefe, un boxeador en decadencia y una pareja de atracadores de poca monta se entrelazan en cuatro historias de violencia y redención en Los Ángeles.',
    tagline: 'No sabrás los hechos hasta que hayas visto la ficción.',
    curatorNote: 'Hito absoluto del cine independiente de los 90. Diálogos magistrales y banda sonora inmortal.',
    featured: true,
    likesCount: 2310,
    reviewsCount: 654,
  },
  {
    id: 'the-godfather-1972',
    title: 'El Padrino (The Godfather)',
    originalTitle: 'The Godfather',
    year: 1972,
    decade: 'Años 70',
    director: 'Francis Ford Coppola',
    cast: ['Marlon Brando', 'Al Pacino', 'James Caan', 'Robert Duvall'],
    genre: ['Crimen', 'Drama'],
    duration: '175 min',
    rating: 4.9,
    posterUrl: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&auto=format&fit=crop&q=80',
    backdropUrl: '/src/assets/images/hero_vintage_theatre_1792119054778.jpg',
    synopsis: 'Don Vito Corleone, patriarca de una poderosa dinastía mafiosa en Nueva York, debe transferir el control de su imperio clandestino a su reacio hijo menor, Michael.',
    tagline: 'Le haré una oferta que no podrá rechazar.',
    curatorNote: 'Ampliamente considerada una de las mayores obras de arte del cine mundial.',
    featured: true,
    likesCount: 2890,
    reviewsCount: 780,
  },
  {
    id: 'space-odyssey-1968',
    title: '2001: Una Odisea del Espacio',
    originalTitle: '2001: A Space Odyssey',
    year: 1968,
    decade: 'Años 60',
    director: 'Stanley Kubrick',
    cast: ['Keir Dullea', 'Gary Lockwood', 'William Sylvester', 'Douglas Rain'],
    genre: ['Ciencia Ficción', 'Misterio'],
    duration: '149 min',
    rating: 4.8,
    posterUrl: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?w=800&auto=format&fit=crop&q=80',
    backdropUrl: '/src/assets/images/hero_vintage_theatre_1792119054778.jpg',
    synopsis: 'La humanidad descubre un misterioso monolito enterrado bajo la superficie lunar. Años más tarde, una tripulación es enviada a Júpiter asistida por la supercomputadora HAL 9000.',
    tagline: 'El viaje definitivo hacia lo desconocido.',
    curatorNote: 'El cenit visual y filosófico de la ciencia ficción cinematográfica.',
    featured: false,
    likesCount: 1980,
    reviewsCount: 520,
  },
  {
    id: 'blade-runner-1982',
    title: 'Blade Runner',
    originalTitle: 'Blade Runner',
    year: 1982,
    decade: 'Años 80',
    director: 'Ridley Scott',
    cast: ['Harrison Ford', 'Rutger Hauer', 'Sean Young', 'Edward James Olmos'],
    genre: ['Ciencia Ficción', 'Cine Negro', 'Suspense'],
    duration: '117 min',
    rating: 4.8,
    posterUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&auto=format&fit=crop&q=80',
    backdropUrl: '/src/assets/images/hero_vintage_theatre_1792119054778.jpg',
    synopsis: 'En un Los Ángeles distópico y lluvioso de 2019, el ex policía Rick Deckard es contratado para retirar a cuatro replicantes fugitivos que han regresado a la Tierra en busca de su creador.',
    tagline: 'Todos esos momentos se perderán en el tiempo, como lágrimas en la lluvia.',
    curatorNote: 'Cine negro cyberpunk visionario con la inolvidable música sintetizada de Vangelis.',
    featured: false,
    likesCount: 1870,
    reviewsCount: 460,
  },
  {
    id: 'cinema-paradiso-1988',
    title: 'Cinema Paradiso',
    originalTitle: 'Nuovo Cinema Paradiso',
    year: 1988,
    decade: 'Años 80',
    director: 'Giuseppe Tornatore',
    cast: ['Philippe Noiret', 'Salvatore Cascio', 'Marco Leonardi', 'Jacques Perrin'],
    genre: ['Drama', 'Romance'],
    duration: '155 min',
    rating: 4.9,
    posterUrl: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&auto=format&fit=crop&q=80',
    backdropUrl: '/src/assets/images/hero_vintage_theatre_1792119054778.jpg',
    synopsis: 'Un célebre cineasta recuerda su infancia en un pueblo siciliano y su profunda amistad con Alfredo, el entrañable proyeccionista del cine local Cinema Paradiso.',
    tagline: 'Una celebración apasionada del poder del cine para transformar nuestras vidas.',
    curatorNote: 'La carta de amor más conmovedora jamás filmada al proyeccionista y al público de cine.',
    featured: true,
    likesCount: 2150,
    reviewsCount: 590,
  },
  {
    id: 'vertigo-1958',
    title: 'Vértigo (De entre los Muertos)',
    originalTitle: 'Vertigo',
    year: 1958,
    decade: 'Años 50',
    director: 'Alfred Hitchcock',
    cast: ['James Stewart', 'Kim Novak', 'Barbara Bel Geddes', 'Tom Helmore'],
    genre: ['Suspense', 'Misterio', 'Romance'],
    duration: '128 min',
    rating: 4.8,
    posterUrl: 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=800&auto=format&fit=crop&q=80',
    backdropUrl: '/src/assets/images/hero_vintage_theatre_1792119054778.jpg',
    synopsis: 'Un detective retirado de San Francisco que padece acrofobia es contratado para seguir a la esposa de un viejo amigo, desarrollando una obsesión psicológica peligrosa.',
    tagline: 'Te arrastra hacia un vórtice vertiginoso de obsesión y engaño.',
    curatorNote: 'Elegida repetidamente como una de las mejores películas de todos los tiempos en la encuesta de Sight & Sound.',
    featured: false,
    likesCount: 1620,
    reviewsCount: 430,
  },
  {
    id: 'taxi-driver-1976',
    title: 'Taxi Driver',
    originalTitle: 'Taxi Driver',
    year: 1976,
    decade: 'Años 70',
    director: 'Martin Scorsese',
    cast: ['Robert De Niro', 'Jodie Foster', 'Cybill Shepherd', 'Harvey Keitel'],
    genre: ['Drama', 'Cine Negro', 'Crimen'],
    duration: '114 min',
    rating: 4.7,
    posterUrl: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=800&auto=format&fit=crop&q=80',
    backdropUrl: '/src/assets/images/hero_vintage_theatre_1792119054778.jpg',
    synopsis: 'Travis Bickle, un veterano insomne y solitario, trabaja de noche conduciendo un taxi por las calles decadentes de Nueva York, mientras su alienación mental crece.',
    tagline: 'En cada ciudad hay un hombre que no soporta más.',
    curatorNote: 'Palma de Oro en el Festival de Cannes 1976 y actuación icónica de Robert De Niro.',
    featured: false,
    likesCount: 1740,
    reviewsCount: 480,
  },
  {
    id: 'modern-times-1936',
    title: 'Tiempos Modernos',
    originalTitle: 'Modern Times',
    year: 1936,
    decade: 'Años 30',
    director: 'Charles Chaplin',
    cast: ['Charles Chaplin', 'Paulette Goddard', 'Henry Bergman', 'Tiny Sandford'],
    genre: ['Comedia', 'Drama'],
    duration: '87 min',
    rating: 4.8,
    posterUrl: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&auto=format&fit=crop&q=80',
    backdropUrl: '/src/assets/images/hero_vintage_theatre_1792119054778.jpg',
    synopsis: 'El vagabundo lucha por sobrevivir en el mundo industrializado moderno, entre engranajes de fábricas gigantescas, el desempleo y las protestas obreras.',
    tagline: 'La comedia de la máquina contra el hombre.',
    curatorNote: 'Genialidad satírica y la despedida del icónico personaje del Vagabundo de Chaplin.',
    featured: false,
    likesCount: 1390,
    reviewsCount: 310,
  },
];

// Initial reviews
reviews.push(
  {
    id: 'rev-01',
    movieId: 'casablanca-1942',
    movieTitle: 'Casablanca',
    userId: 'user_benja_01',
    userName: 'Benja López',
    rating: 5,
    liked: true,
    comment: 'No importa cuántas veces la vea, el final en la pista de aterrizaje envuelta en niebla sigue siendo el mejor cierre de la historia del cine. Una obra maestra absoluta.',
    createdAt: '2026-10-14T20:15:00.000Z',
  },
  {
    id: 'rev-02',
    movieId: 'metropolis-1927',
    movieTitle: 'Metrópolis',
    userId: 'user_benja_01',
    userName: 'Benja López',
    rating: 5,
    liked: true,
    comment: 'La arquitectura Art Déco futurista y los efectos visuales prácticos de 1927 superan a la gran mayoría del CGI moderno. Fritz Lang era un visionario adelantado a su tiempo.',
    createdAt: '2026-10-15T18:40:00.000Z',
  },
  {
    id: 'rev-03',
    movieId: 'singin-in-the-rain-1952',
    movieTitle: "Cantando bajo la Lluvia",
    userId: 'user_critic_02',
    userName: 'Sofía Valenzuela',
    rating: 5,
    liked: true,
    comment: 'La secuencia bajo la lluvia con Gene Kelly contagia una euforia que solo el verdadero cine puede lograr. 10/10 en diseño de producción y música.',
    createdAt: '2026-10-16T12:20:00.000Z',
  }
);

// -----------------------------------------------------------------------------
// WEB SERVICES & REST APIS (Connected to Supabase PostgreSQL)
// -----------------------------------------------------------------------------

// Security & API Status endpoint
app.get('/api/health', async (_req: Request, res: Response) => {
  let dbConnected = false;
  let dbMessage = 'Conectado a cliente Supabase';
  let dbProvider = 'Supabase PostgreSQL';
  let dbTarget: string = SUPABASE_URL;

  if (pgPool) {
    dbProvider = 'PostgreSQL (contenedor Docker local)';
    dbTarget = DATABASE_URL!.replace(/:[^:@]+@/, ':****@');
    try {
      await pgPool.query('SELECT 1');
      dbConnected = true;
      dbMessage = 'Conectado al contenedor de PostgreSQL y tabla profiles lista.';
    } catch (err: any) {
      dbMessage = `No se pudo conectar a PostgreSQL local (${err.message || 'error desconocido'})`;
    }
  } else {
    try {
      const { error } = await supabase.from('movies').select('id').limit(1);
      if (!error) {
        dbConnected = true;
        dbMessage = 'Tablas de Supabase activas y sincronizadas';
      } else {
        dbMessage = `Cliente listo (${error.message || 'Tablas pendientes de ejecutar en SQL Editor'})`;
      }
    } catch {
      dbMessage = 'Esperando ejecución del script SQL en Supabase';
    }
  }

  res.json({
    status: 'online',
    app: 'BENCINEMA — Plataforma Cinéfila',
    database: {
      provider: dbProvider,
      url: dbTarget,
      connected: dbConnected,
      message: dbMessage,
    },
    security: {
      headersActive: true,
      rateLimiter: 'enabled',
      passwordHashing: 'pbkdf2_sha512',
      envKeysProtected: true,
    },
    externalApiConfigured: Boolean(MOVIE_API_KEY),
    serverTime: new Date().toISOString(),
  });
});

// Supabase Status and Table Verification Endpoint
app.get('/api/supabase/status', async (_req: Request, res: Response) => {
  const tableCheck = {
    movies: false,
    reviews: false,
    profiles: false,
    user_interactions: false,
  };

  try {
    const [m, r, p, i] = await Promise.all([
      supabase.from('movies').select('id').limit(1),
      supabase.from('reviews').select('id').limit(1),
      supabase.from('profiles').select('id').limit(1),
      supabase.from('user_interactions').select('id').limit(1),
    ]);

    tableCheck.movies = !m.error;
    tableCheck.reviews = !r.error;
    tableCheck.profiles = !p.error;
    tableCheck.user_interactions = !i.error;

    const allConfigured = Object.values(tableCheck).every(Boolean);

    res.json({
      success: true,
      url: SUPABASE_URL,
      tablesReady: allConfigured,
      tables: tableCheck,
      details: allConfigured
        ? 'Todas las tablas de Supabase están creadas y respondiendo correctamente.'
        : 'Copia el archivo supabase-schema.sql y ejecútalo en el SQL Editor de tu panel de Supabase.',
    });
  } catch (err: any) {
    res.json({
      success: false,
      url: SUPABASE_URL,
      tablesReady: false,
      tables: tableCheck,
      error: err.message,
    });
  }
});

// Endpoint to fetch the SQL schema text
app.get('/api/supabase/schema', (_req: Request, res: Response) => {
  try {
    const schemaPath = path.resolve(__dirname, 'supabase-schema.sql');
    if (fs.existsSync(schemaPath)) {
      const sqlContent = fs.readFileSync(schemaPath, 'utf-8');
      return res.type('text/plain').send(sqlContent);
    }
    return res.status(404).send('-- supabase-schema.sql not found');
  } catch (error) {
    return res.status(500).send('-- Error loading supabase-schema.sql');
  }
});

// Middleware to extract and verify user from Bearer header
function authenticate(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: 'Autenticación requerida. Inicie sesión en BENCINEMA.' });
  }

  const token = authHeader.split(' ')[1];
  const userId = verifyToken(token);
  if (!userId) {
    return res.status(401).json({ success: false, error: 'Token de sesión vencido o inválido. Inicie sesión nuevamente.' });
  }

  const user = users.get(userId);
  if (!user) {
    return res.status(401).json({ success: false, error: 'Usuario no encontrado.' });
  }

  (req as any).user = user;
  next();
}

// 1. REGISTRO DE USUARIO (Con guardado en Supabase profiles + Fallback seguro)
app.post('/api/auth/register', rateLimiter, async (req: Request, res: Response) => {
  const { name, email, password, confirmPassword, favoriteGenre, termsAccepted } = req.body;

  const errors: Record<string, string> = {};

  if (!name || typeof name !== 'string' || name.trim().length < 3) {
    errors.name = 'El nombre completo debe tener al menos 3 caracteres.';
  } else if (name.trim().length > 60) {
    errors.name = 'El nombre no puede exceder los 60 caracteres.';
  }

  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!email || typeof email !== 'string' || !emailRegex.test(email.trim())) {
    errors.email = 'Ingrese un correo electrónico válido (ejemplo: usuario@bencinema.com).';
  }

  if (!password || typeof password !== 'string') {
    errors.password = 'La contraseña es requerida.';
  } else {
    if (password.length < 8) {
      errors.password = 'La contraseña debe tener al menos 8 caracteres.';
    } else if (!/[A-Z]/.test(password)) {
      errors.password = 'Debe incluir al menos una letra mayúscula.';
    } else if (!/[a-z]/.test(password)) {
      errors.password = 'Debe incluir al menos una letra minúscula.';
    } else if (!/[0-9]/.test(password)) {
      errors.password = 'Debe incluir al menos un número.';
    } else if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) {
      errors.password = 'Debe incluir al menos un símbolo o carácter especial (!@#$%...).';
    }
  }

  if (password !== confirmPassword) {
    errors.confirmPassword = 'Las contraseñas no coinciden.';
  }

  if (!termsAccepted) {
    errors.termsAccepted = 'Debe aceptar los términos de la comunidad de BENCINEMA.';
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validación de registro fallida.',
      errors,
    });
  }

  const normalizedEmail = email.trim().toLowerCase();

  // Check if the email already exists (Postgres local, Supabase, or memory)
  const existingUser = await findProfileByEmail(normalizedEmail);
  if (existingUser) {
    return res.status(400).json({
      success: false,
      errors: { email: 'Este correo electrónico ya se encuentra registrado.' },
    });
  }

  // Hashear contraseña con PBKDF2
  const { hash, salt } = hashPassword(password);
  const newUserId = 'bencine_' + crypto.randomBytes(6).toString('hex');
  const avatarColors = ['#00e054', '#40bcf4', '#ff8000', '#a855f7', '#ec4899'];
  const randomColor = avatarColors[Math.floor(Math.random() * avatarColors.length)];

  const newUser: User = {
    id: newUserId,
    name: name.trim(),
    email: normalizedEmail,
    passwordHash: hash,
    salt,
    role: 'cinefilo',
    favoriteGenres: favoriteGenre ? [favoriteGenre] : ['Cine General'],
    registeredAt: new Date().toISOString(),
    avatarColor: randomColor,
  };

  // Persist profile (Postgres local in Docker, or Supabase otherwise)
  await insertProfile(newUser);

  // Also maintain in-memory cache for speed and reliability
  users.set(newUser.id, newUser);
  watchedMap.set(newUser.id, new Set(['casablanca-1942']));
  likedMap.set(newUser.id, new Set(['casablanca-1942']));
  watchlistMap.set(newUser.id, new Set());

  const token = generateToken(newUser.id);

  return res.status(201).json({
    success: true,
    message: '¡Bienvenido a BENCINEMA! Tu cuenta ha sido registrada.',
    token,
    user: {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      favoriteGenres: newUser.favoriteGenres,
      registeredAt: newUser.registeredAt,
      avatarColor: newUser.avatarColor,
    },
  });
});

// 2. INICIO DE SESIÓN
app.post('/api/auth/login', rateLimiter, async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      error: 'Debe ingresar su correo electrónico y contraseña.',
    });
  }

  const normalizedEmail = String(email).trim().toLowerCase();

  // Resolve from Postgres local, Supabase, or memory (in that priority)
  const matchedUser = (await findProfileByEmail(normalizedEmail)) || undefined;
  if (matchedUser) {
    users.set(matchedUser.id, matchedUser);
  }

  if (!matchedUser) {
    return res.status(401).json({
      success: false,
      error: 'Credenciales inválidas. Verifique su correo o regístrese.',
    });
  }

  const isValid = verifyPassword(String(password), matchedUser.passwordHash, matchedUser.salt);
  if (!isValid) {
    return res.status(401).json({
      success: false,
      error: 'Credenciales inválidas. Verifique su contraseña.',
    });
  }

  const token = generateToken(matchedUser.id);

  return res.json({
    success: true,
    message: `Bienvenido de vuelta, ${matchedUser.name}.`,
    token,
    user: {
      id: matchedUser.id,
      name: matchedUser.name,
      email: matchedUser.email,
      role: matchedUser.role,
      favoriteGenres: matchedUser.favoriteGenres,
      registeredAt: matchedUser.registeredAt,
      avatarColor: matchedUser.avatarColor,
    },
  });
});

// 3. OBTENER PERFIL ACTUAL
app.get('/api/auth/me', authenticate, async (req: Request, res: Response) => {
  const user = (req as any).user as User;

  let userWatched = Array.from(watchedMap.get(user.id) || []);
  let userLiked = Array.from(likedMap.get(user.id) || []);
  let userWatchlist = Array.from(watchlistMap.get(user.id) || []);

  // Try fetching user interactions from Supabase
  try {
    const { data: dbInteractions } = await supabase
      .from('user_interactions')
      .select('movie_id, action')
      .eq('user_id', user.id);

    if (dbInteractions && dbInteractions.length > 0) {
      userWatched = dbInteractions.filter((i) => i.action === 'watched').map((i) => i.movie_id);
      userLiked = dbInteractions.filter((i) => i.action === 'liked').map((i) => i.movie_id);
      userWatchlist = dbInteractions.filter((i) => i.action === 'watchlist').map((i) => i.movie_id);

      watchedMap.set(user.id, new Set(userWatched));
      likedMap.set(user.id, new Set(userLiked));
      watchlistMap.set(user.id, new Set(userWatchlist));
    }
  } catch {
    // Continue with in-memory state
  }

  res.json({
    success: true,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      favoriteGenres: user.favoriteGenres,
      registeredAt: user.registeredAt,
      avatarColor: user.avatarColor,
    },
    watched: userWatched,
    liked: userLiked,
    watchlist: userWatchlist,
  });
});

// 4. CATÁLOGO DE PELÍCULAS (Supabase + Fallback)
app.get('/api/movies', async (req: Request, res: Response) => {
  try {
    const { genre, search, decade } = req.query;

    let moviesList: MovieItem[] = [...moviesCatalog];

    // Try fetching from Supabase movies table
    try {
      const { data: dbMovies, error } = await supabase.from('movies').select('*');
      if (!error && dbMovies && dbMovies.length > 0) {
        moviesList = dbMovies.map((dbM: any) => ({
          id: dbM.id,
          title: dbM.title,
          originalTitle: dbM.original_title || dbM.title,
          year: dbM.year,
          decade: dbM.decade,
          director: dbM.director,
          cast: dbM.cast_members || [],
          genre: dbM.genre || [],
          duration: dbM.duration,
          rating: Number(dbM.rating) || 4.5,
          posterUrl: dbM.poster_url,
          backdropUrl: dbM.backdrop_url,
          synopsis: dbM.synopsis,
          tagline: dbM.tagline || '',
          curatorNote: dbM.curator_note || '',
          featured: dbM.featured || false,
          likesCount: dbM.likes_count || 0,
          reviewsCount: dbM.reviews_count || 0,
        }));
      }
    } catch {
      // Fallback to local catalog
    }

    let filtered = [...moviesList];

    if (genre && typeof genre === 'string' && genre !== 'Todos') {
      filtered = filtered.filter((m) => m.genre.some((g) => g.toLowerCase() === genre.toLowerCase()));
    }

    if (decade && typeof decade === 'string' && decade !== 'Todas') {
      filtered = filtered.filter((m) => m.decade === decade);
    }

    if (search && typeof search === 'string' && search.trim().length > 0) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.originalTitle.toLowerCase().includes(q) ||
          m.director.toLowerCase().includes(q) ||
          m.cast.some((actor) => actor.toLowerCase().includes(q))
      );
    }

    return res.json({
      success: true,
      total: filtered.length,
      movies: filtered,
      genres: ['Todos', 'Cine Negro', 'Drama', 'Musical', 'Ciencia Ficción', 'Expresionismo', 'Suspense', 'Romance', 'Crimen', 'Comedia', 'Misterio'],
      decades: ['Todas', 'Años 20', 'Años 30', 'Años 40', 'Años 50', 'Años 60', 'Años 70', 'Años 80', 'Años 90'],
      databaseProvider: 'Supabase PostgreSQL',
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: 'Error al consultar catálogo.' });
  }
});

// 5. DETALLE DE PELÍCULA POR ID
app.get('/api/movies/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  let movie = moviesCatalog.find((m) => m.id === id);

  try {
    const { data: dbMovie } = await supabase.from('movies').select('*').eq('id', id).maybeSingle();
    if (dbMovie) {
      movie = {
        id: dbMovie.id,
        title: dbMovie.title,
        originalTitle: dbMovie.original_title || dbMovie.title,
        year: dbMovie.year,
        decade: dbMovie.decade,
        director: dbMovie.director,
        cast: dbMovie.cast_members || [],
        genre: dbMovie.genre || [],
        duration: dbMovie.duration,
        rating: Number(dbMovie.rating) || 4.5,
        posterUrl: dbMovie.poster_url,
        backdropUrl: dbMovie.backdrop_url,
        synopsis: dbMovie.synopsis,
        tagline: dbMovie.tagline || '',
        curatorNote: dbMovie.curator_note || '',
        featured: dbMovie.featured || false,
        likesCount: dbMovie.likes_count || 0,
        reviewsCount: dbMovie.reviews_count || 0,
      };
    }
  } catch {
    // Keep local movie
  }

  if (!movie) {
    return res.status(404).json({ success: false, error: 'Película no encontrada.' });
  }

  let movieReviews = reviews.filter((r) => r.movieId === movie.id);
  try {
    const { data: dbReviews } = await supabase.from('reviews').select('*').eq('movie_id', id).order('created_at', { ascending: false });
    if (dbReviews && dbReviews.length > 0) {
      movieReviews = dbReviews.map((r: any) => ({
        id: r.id,
        movieId: r.movie_id,
        movieTitle: r.movie_title,
        userId: r.user_id,
        userName: r.user_name,
        rating: r.rating,
        comment: r.comment,
        liked: r.liked,
        createdAt: r.created_at,
      }));
    }
  } catch {
    // Fall back to memory
  }

  res.json({
    success: true,
    movie,
    reviews: movieReviews,
  });
});

// 6. TOGGLE INTERACTION (Watched, Liked, Watchlist) -> Persisted to Supabase
app.post('/api/movies/:id/interact', authenticate, async (req: Request, res: Response) => {
  const { id } = req.params;
  const { action } = req.body;
  const user = (req as any).user as User;

  let movie = moviesCatalog.find((m) => m.id === id);
  if (!movie) {
    return res.status(404).json({ success: false, error: 'Película no encontrada.' });
  }

  let map: Map<string, Set<string>> = watchedMap;
  if (action === 'liked') map = likedMap;
  if (action === 'watchlist') map = watchlistMap;

  let set = map.get(user.id);
  if (!set) {
    set = new Set();
    map.set(user.id, set);
  }

  const isActive = set.has(id);
  const newActiveState = !isActive;

  if (isActive) {
    set.delete(id);
  } else {
    set.add(id);
  }

  // Persist to Supabase user_interactions table
  try {
    if (newActiveState) {
      await supabase.from('user_interactions').upsert([
        {
          id: `${user.id}_${id}_${action}`,
          user_id: user.id,
          movie_id: id,
          action,
          created_at: new Date().toISOString(),
        },
      ]);
    } else {
      await supabase
        .from('user_interactions')
        .delete()
        .eq('user_id', user.id)
        .eq('movie_id', id)
        .eq('action', action);
    }
  } catch (err) {
    console.warn('[Supabase Interaction Warn]', err);
  }

  return res.json({ success: true, action, active: newActiveState });
});

// 7. PUBLICAR RESEÑA / LOG -> Persisted to Supabase
app.post('/api/movies/:id/reviews', async (req: Request, res: Response) => {
  const movieId = req.params.id;
  const { userName, rating, comment, liked } = req.body;

  let movie = moviesCatalog.find((m) => m.id === movieId);
  if (!movie) {
    return res.status(404).json({ success: false, error: 'Película no encontrada.' });
  }

  const numericRating = Number(rating);
  if (isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
    return res.status(400).json({ success: false, error: 'La calificación debe ser de 1 a 5 estrellas.' });
  }

  if (!comment || typeof comment !== 'string' || comment.trim().length < 4) {
    return res.status(400).json({ success: false, error: 'La reseña debe tener al menos 4 caracteres.' });
  }

  const newReview: Review = {
    id: 'rev-' + Date.now().toString(36),
    movieId,
    movieTitle: movie.title,
    userId: 'user_' + crypto.randomBytes(4).toString('hex'),
    userName: (userName || 'Cinéfilo').trim(),
    rating: numericRating,
    comment: comment.trim(),
    liked: Boolean(liked),
    createdAt: new Date().toISOString(),
  };

  // Persist in Supabase reviews table
  try {
    await supabase.from('reviews').insert([
      {
        id: newReview.id,
        movie_id: newReview.movieId,
        movie_title: newReview.movieTitle,
        user_id: newReview.userId,
        user_name: newReview.userName,
        rating: newReview.rating,
        comment: newReview.comment,
        liked: newReview.liked,
        created_at: newReview.createdAt,
      },
    ]);
  } catch (err) {
    console.warn('[Supabase Review Insert Warn]', err);
  }

  reviews.unshift(newReview);
  movie.reviewsCount = (movie.reviewsCount || 0) + 1;

  res.status(201).json({
    success: true,
    message: '¡Reseña guardada y sincronizada en Supabase!',
    review: newReview,
  });
});

// 8. OBTENER RESEÑAS RECIENTES (Feed de actividad)
app.get('/api/activity', async (_req: Request, res: Response) => {
  try {
    const { data: dbReviews, error } = await supabase
      .from('reviews')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(12);

    if (!error && dbReviews && dbReviews.length > 0) {
      const formatted = dbReviews.map((r: any) => ({
        id: r.id,
        movieId: r.movie_id,
        movieTitle: r.movie_title,
        userId: r.user_id,
        userName: r.user_name,
        rating: r.rating,
        comment: r.comment,
        liked: r.liked,
        createdAt: r.created_at,
      }));
      return res.json({ success: true, reviews: formatted });
    }
  } catch {
    // Fall back to memory
  }

  res.json({
    success: true,
    reviews: reviews.slice(0, 10),
  });
});

// Mount Vite in development or serve static in production. Skipped entirely
// when SERVE_FRONTEND=false (the Docker backend container): the frontend is
// then a separate container and this app only exposes /api/*.
async function startServer() {
  const isDev = process.env.NODE_ENV !== 'production';

  if (SERVE_FRONTEND) {
    if (isDev) {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      app.use(express.static(path.resolve(__dirname, 'dist')));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    const dbInfo = pgPool ? 'PostgreSQL local (Docker)' : `Supabase (${SUPABASE_URL})`;
    console.log(`[BENCINEMA Server] Ejecutando en http://0.0.0.0:${PORT} con ${dbInfo}`);
  });
}

startServer();
