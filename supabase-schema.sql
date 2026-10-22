-- =============================================================================
-- BENCINEMA — Esquema Completo para Supabase (PostgreSQL)
-- Copia y pega todo este script en el "SQL Editor" de tu panel de Supabase y haz clic en "Run".
-- =============================================================================

-- 1. Habilitar extensiones requeridas
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Tabla de Usuarios / Perfiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  role TEXT DEFAULT 'cinefilo',
  avatar_color TEXT DEFAULT '#00e054',
  favorite_genres TEXT[] DEFAULT ARRAY['Cine General'],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Tabla de Películas
CREATE TABLE IF NOT EXISTS public.movies (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  original_title TEXT,
  year INTEGER NOT NULL,
  decade TEXT NOT NULL,
  director TEXT NOT NULL,
  cast_members TEXT[] NOT NULL DEFAULT '{}',
  genre TEXT[] NOT NULL DEFAULT '{}',
  duration TEXT NOT NULL,
  rating NUMERIC(3, 1) DEFAULT 4.5,
  poster_url TEXT NOT NULL,
  backdrop_url TEXT NOT NULL,
  synopsis TEXT NOT NULL,
  tagline TEXT DEFAULT '',
  curator_note TEXT DEFAULT '',
  featured BOOLEAN DEFAULT false,
  likes_count INTEGER DEFAULT 0,
  reviews_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Tabla de Reseñas / Diario de Películas
CREATE TABLE IF NOT EXISTS public.reviews (
  id TEXT PRIMARY KEY,
  movie_id TEXT NOT NULL REFERENCES public.movies(id) ON DELETE CASCADE,
  movie_title TEXT NOT NULL,
  user_id TEXT,
  user_name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT NOT NULL,
  liked BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Tabla de Interacciones de Usuario (Watched, Liked, Watchlist)
CREATE TABLE IF NOT EXISTS public.user_interactions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  movie_id TEXT NOT NULL REFERENCES public.movies(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('watched', 'liked', 'watchlist')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT unique_user_movie_action UNIQUE (user_id, movie_id, action)
);

-- =============================================================================
-- POLÍTICAS DE ACCESO (Row Level Security - RLS)
-- Permite lectura y escritura usando la clave pública (anon/publishable key)
-- =============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.movies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_interactions ENABLE ROW LEVEL SECURITY;

-- Políticas para profiles
DROP POLICY IF EXISTS "Permitir lectura pública de perfiles" ON public.profiles;
CREATE POLICY "Permitir lectura pública de perfiles" ON public.profiles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Permitir inserción de perfiles" ON public.profiles;
CREATE POLICY "Permitir inserción de perfiles" ON public.profiles FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Permitir actualización de perfiles" ON public.profiles;
CREATE POLICY "Permitir actualización de perfiles" ON public.profiles FOR UPDATE USING (true);

-- Políticas para movies
DROP POLICY IF EXISTS "Permitir lectura de películas a todos" ON public.movies;
CREATE POLICY "Permitir lectura de películas a todos" ON public.movies FOR SELECT USING (true);

DROP POLICY IF EXISTS "Permitir inserción de películas" ON public.movies;
CREATE POLICY "Permitir inserción de películas" ON public.movies FOR ALL USING (true);

-- Políticas para reviews
DROP POLICY IF EXISTS "Permitir lectura de reseñas a todos" ON public.reviews;
CREATE POLICY "Permitir lectura de reseñas a todos" ON public.reviews FOR SELECT USING (true);

DROP POLICY IF EXISTS "Permitir insertar reseñas" ON public.reviews;
CREATE POLICY "Permitir insertar reseñas" ON public.reviews FOR INSERT WITH CHECK (true);

-- Políticas para user_interactions
DROP POLICY IF EXISTS "Permitir lectura de interacciones" ON public.user_interactions;
CREATE POLICY "Permitir lectura de interacciones" ON public.user_interactions FOR SELECT USING (true);

DROP POLICY IF EXISTS "Permitir gestionar interacciones" ON public.user_interactions;
CREATE POLICY "Permitir gestionar interacciones" ON public.user_interactions FOR ALL USING (true);

-- =============================================================================
-- SEMILLAS INICIALES (Películas clásicas y reseñas)
-- =============================================================================

INSERT INTO public.movies (
  id, title, original_title, year, decade, director, cast_members, genre, duration,
  rating, poster_url, backdrop_url, synopsis, tagline, curator_note, featured, likes_count, reviews_count
) VALUES
(
  'casablanca-1942',
  'Casablanca',
  'Casablanca',
  1942,
  'Años 40',
  'Michael Curtiz',
  ARRAY['Humphrey Bogart', 'Ingrid Bergman', 'Paul Henreid', 'Claude Rains'],
  ARRAY['Cine Negro', 'Drama', 'Romance'],
  '102 min',
  4.8,
  '/src/assets/images/vintage_film_casablanca_1792119055483.jpg',
  '/src/assets/images/hero_vintage_theatre_1792119054778.jpg',
  'En la convulsa ciudad marroquí de Casablanca durante la Segunda Guerra Mundial, Rick Blaine, un expatriado cínico que regenta el club nocturno más concurrido, se enfrenta al dilema de su vida cuando su antiguo amor vuelve a cruzarse en su camino.',
  'De todos los bares de todas las ciudades del mundo, ella tenía que entrar en el mío.',
  'Una de las películas más amadas de la historia del cine. Guion impecable y química legendaria entre Bogart y Bergman.',
  true,
  1420,
  382
),
(
  'metropolis-1927',
  'Metrópolis',
  'Metropolis',
  1927,
  'Años 20',
  'Fritz Lang',
  ARRAY['Brigitte Helm', 'Alfred Abel', 'Gustav Fröhlich', 'Rudolf Klein-Rogge'],
  ARRAY['Ciencia Ficción', 'Expresionismo', 'Mudo'],
  '153 min',
  4.7,
  '/src/assets/images/vintage_film_metropolis_1792119056265.jpg',
  '/src/assets/images/hero_vintage_theatre_1792119054778.jpg',
  'En una megalópolis del siglo XXI dividida entre gobernantes en las alturas y obreros en las profundidades, el mediador entre el cerebro y las manos debe ser el corazón.',
  'No puede haber entendimiento entre las manos y el cerebro a menos que el corazón sea su mediador.',
  'Monumento del expresionismo alemán y pilar fundacional de la ciencia ficción cinematográfica.',
  true,
  980,
  245
),
(
  'singin-in-the-rain-1952',
  'Cantando bajo la Lluvia (Singin'' in the Rain)',
  'Singin'' in the Rain',
  1952,
  'Años 50',
  'Gene Kelly & Stanley Donen',
  ARRAY['Gene Kelly', 'Debbie Reynolds', 'Donald O’Connor', 'Jean Hagen'],
  ARRAY['Musical', 'Comedia', 'Romance'],
  '103 min',
  4.9,
  '/src/assets/images/vintage_film_singing_rain_1792119056833.jpg',
  '/src/assets/images/hero_vintage_theatre_1792119054778.jpg',
  'Hollywood, 1927. La transición del cine mudo al sonoro sacude a las grandes estrellas de los estudios mientras una comedia musical nace en medio de la lluvia.',
  '¡Qué gloriosa sensación, vuelvo a ser feliz otra vez!',
  'La cúspide del musical en Technicolor. Alegre, brillante y con una coreografía insuperable.',
  true,
  1640,
  410
),
(
  'citizen-kane-1941',
  'Ciudadano Kane',
  'Citizen Kane',
  1941,
  'Años 40',
  'Orson Welles',
  ARRAY['Orson Welles', 'Joseph Cotten', 'Dorothy Comingore', 'Agnes Moorehead'],
  ARRAY['Drama', 'Misterio'],
  '119 min',
  4.6,
  'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&auto=format&fit=crop&q=80',
  '/src/assets/images/hero_vintage_theatre_1792119054778.jpg',
  'Tras la solitaria muerte del magnate de la prensa Charles Foster Kane murmurando la palabra "Rosebud", un periodista emprende una investigación a fondo en el rompecabezas de su vida.',
  'Es una leyenda... una incógnita... un misterio.',
  'Revolucionó para siempre el lenguaje técnico del cine: profundidad de campo, montaje no lineal y techos visibles.',
  false,
  1210,
  312
),
(
  'rear-window-1954',
  'La Ventana Indiscreta (Rear Window)',
  'Rear Window',
  1954,
  'Años 50',
  'Alfred Hitchcock',
  ARRAY['James Stewart', 'Grace Kelly', 'Wendell Corey', 'Thelma Ritter'],
  ARRAY['Suspense', 'Misterio'],
  '112 min',
  4.8,
  'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=800&auto=format&fit=crop&q=80',
  '/src/assets/images/hero_vintage_theatre_1792119054778.jpg',
  'Un fotógrafo en silla de ruedas con una pierna enyesada pasa el tiempo observando a sus vecinos por la ventana de su patio, hasta convencerse de que uno de ellos ha cometido un asesinato.',
  '¿Alguna vez has visto algo que desearías no haber visto jamás?',
  'Una obra cumbre del suspense puro sobre el propio acto de mirar cine.',
  false,
  1530,
  395
),
(
  'sunset-boulevard-1950',
  'El Crepúsculo de los Dioses (Sunset Boulevard)',
  'Sunset Boulevard',
  1950,
  'Años 50',
  'Billy Wilder',
  ARRAY['William Holden', 'Gloria Swanson', 'Erich von Stroheim'],
  ARRAY['Cine Negro', 'Drama'],
  '110 min',
  4.7,
  'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=800&auto=format&fit=crop&q=80',
  '/src/assets/images/hero_vintage_theatre_1792119054778.jpg',
  'Un guionista en dificultades se refugia en la decadente mansión de una antigua estrella del cine mudo que sueña con un triunfal regreso a la pantalla.',
  'Yo soy grande. Son las películas las que se han vuelto pequeñas.',
  'Retrato cínico e inolvidable de la fábrica de sueños de Hollywood.',
  false,
  1140,
  288
),
(
  'pulp-fiction-1994',
  'Pulp Fiction',
  'Pulp Fiction',
  1994,
  'Años 90',
  'Quentin Tarantino',
  ARRAY['John Travolta', 'Samuel L. Jackson', 'Uma Thurman', 'Bruce Willis'],
  ARRAY['Crimen', 'Drama'],
  '154 min',
  4.9,
  'https://images.unsplash.com/photo-1594909122845-11baa439b7bf?w=800&auto=format&fit=crop&q=80',
  '/src/assets/images/hero_vintage_theatre_1792119054778.jpg',
  'Las vidas de dos matones de la mafia, la esposa de su jefe, un boxeador en decadencia y una pareja de atracadores de poca monta se entrelazan en cuatro historias de violencia y redención en Los Ángeles.',
  'No sabrás los hechos hasta que hayas visto la ficción.',
  'Hito absoluto del cine independiente de los 90. Diálogos magistrales y banda sonora inmortal.',
  true,
  2310,
  654
),
(
  'the-godfather-1972',
  'El Padrino (The Godfather)',
  'The Godfather',
  1972,
  'Años 70',
  'Francis Ford Coppola',
  ARRAY['Marlon Brando', 'Al Pacino', 'James Caan', 'Robert Duvall'],
  ARRAY['Crimen', 'Drama'],
  '175 min',
  4.9,
  'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&auto=format&fit=crop&q=80',
  '/src/assets/images/hero_vintage_theatre_1792119054778.jpg',
  'Don Vito Corleone, patriarca de una poderosa dinastía mafiosa en Nueva York, debe transferir el control de su imperio clandestino a su reacio hijo menor, Michael.',
  'Le haré una oferta que no podrá rechazar.',
  'Ampliamente considerada una de las mayores obras de arte del cine mundial.',
  true,
  2890,
  780
),
(
  'space-odyssey-1968',
  '2001: Una Odisea del Espacio',
  '2001: A Space Odyssey',
  1968,
  'Años 60',
  'Stanley Kubrick',
  ARRAY['Keir Dullea', 'Gary Lockwood', 'William Sylvester', 'Douglas Rain'],
  ARRAY['Ciencia Ficción', 'Misterio'],
  '149 min',
  4.8,
  'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?w=800&auto=format&fit=crop&q=80',
  '/src/assets/images/hero_vintage_theatre_1792119054778.jpg',
  'La humanidad descubre un misterioso monolito enterrado bajo la superficie lunar. Años más tarde, una tripulación es enviada a Júpiter asistida por la supercomputadora HAL 9000.',
  'El viaje definitivo hacia lo desconocido.',
  'El cenit visual y filosófico de la ciencia ficción cinematográfica.',
  false,
  1980,
  520
),
(
  'blade-runner-1982',
  'Blade Runner',
  'Blade Runner',
  1982,
  'Años 80',
  'Ridley Scott',
  ARRAY['Harrison Ford', 'Rutger Hauer', 'Sean Young', 'Edward James Olmos'],
  ARRAY['Ciencia Ficción', 'Cine Negro', 'Suspense'],
  '117 min',
  4.8,
  'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&auto=format&fit=crop&q=80',
  '/src/assets/images/hero_vintage_theatre_1792119054778.jpg',
  'En un Los Ángeles distópico y lluvioso de 2019, el ex policía Rick Deckard es contratado para retirar a cuatro replicantes fugitivos que han regresado a la Tierra en busca de su creador.',
  'Todos esos momentos se perderán en el tiempo, como lágrimas en la lluvia.',
  'Cine negro cyberpunk visionario con la inolvidable música sintetizada de Vangelis.',
  false,
  1870,
  460
),
(
  'cinema-paradiso-1988',
  'Cinema Paradiso',
  'Nuovo Cinema Paradiso',
  1988,
  'Años 80',
  'Giuseppe Tornatore',
  ARRAY['Philippe Noiret', 'Salvatore Cascio', 'Marco Leonardi', 'Jacques Perrin'],
  ARRAY['Drama', 'Romance'],
  '155 min',
  4.9,
  'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&auto=format&fit=crop&q=80',
  '/src/assets/images/hero_vintage_theatre_1792119054778.jpg',
  'Un célebre cineasta recuerda su infancia en un pueblo siciliano y su profunda amistad con Alfredo, el entrañable proyeccionista del cine local Cinema Paradiso.',
  'Una celebración apasionada del poder del cine para transformar nuestras vidas.',
  'La carta de amor más conmovedora jamás filmada al proyeccionista y al público de cine.',
  true,
  2150,
  590
),
(
  'vertigo-1958',
  'Vértigo (De entre los Muertos)',
  'Vertigo',
  1958,
  'Años 50',
  'Alfred Hitchcock',
  ARRAY['James Stewart', 'Kim Novak', 'Barbara Bel Geddes', 'Tom Helmore'],
  ARRAY['Suspense', 'Misterio', 'Romance'],
  '128 min',
  4.8,
  'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=800&auto=format&fit=crop&q=80',
  '/src/assets/images/hero_vintage_theatre_1792119054778.jpg',
  'Un detective retirado de San Francisco que padece acrofobia es contratado para seguir a la esposa de un viejo amigo, desarrollando una obsesión psicológica peligrosa.',
  'Te arrastra hacia un vórtice vertiginoso de obsesión y engaño.',
  'Elegida repetidamente como una de las mejores películas de todos los tiempos en la encuesta de Sight & Sound.',
  false,
  1620,
  430
),
(
  'taxi-driver-1976',
  'Taxi Driver',
  'Taxi Driver',
  1976,
  'Años 70',
  'Martin Scorsese',
  ARRAY['Robert De Niro', 'Jodie Foster', 'Cybill Shepherd', 'Harvey Keitel'],
  ARRAY['Drama', 'Cine Negro', 'Crimen'],
  '114 min',
  4.7,
  'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=800&auto=format&fit=crop&q=80',
  '/src/assets/images/hero_vintage_theatre_1792119054778.jpg',
  'Travis Bickle, un veterano insomne y solitario, trabaja de noche conduciendo un taxi por las calles decadentes de Nueva York, mientras su alienación mental crece.',
  'En cada ciudad hay un hombre que no soporta más.',
  'Palma de Oro en el Festival de Cannes 1976 y actuación icónica de Robert De Niro.',
  false,
  1740,
  480
),
(
  'modern-times-1936',
  'Tiempos Modernos',
  'Modern Times',
  1936,
  'Años 30',
  'Charles Chaplin',
  ARRAY['Charles Chaplin', 'Paulette Goddard', 'Henry Bergman', 'Tiny Sandford'],
  ARRAY['Comedia', 'Drama'],
  '87 min',
  4.8,
  'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&auto=format&fit=crop&q=80',
  '/src/assets/images/hero_vintage_theatre_1792119054778.jpg',
  'El vagabundo lucha por sobrevivir en el mundo industrializado moderno, entre engranajes de fábricas gigantescas, el desempleo y las protestas obreras.',
  'La comedia de la máquina contra el hombre.',
  'Genialidad satírica y la despedida del icónico personaje del Vagabundo de Chaplin.',
  false,
  1390,
  310
)
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  rating = EXCLUDED.rating,
  synopsis = EXCLUDED.synopsis;

-- Reseñas iniciales
INSERT INTO public.reviews (id, movie_id, movie_title, user_id, user_name, rating, comment, liked)
VALUES
(
  'rev-01',
  'casablanca-1942',
  'Casablanca',
  'user_benja_01',
  'Benja López',
  5,
  'No importa cuántas veces la vea, el final en la pista de aterrizaje envuelta en niebla sigue siendo el mejor cierre de la historia del cine. Una obra maestra absoluta.',
  true
),
(
  'rev-02',
  'metropolis-1927',
  'Metrópolis',
  'user_benja_01',
  'Benja López',
  5,
  'La arquitectura Art Déco futurista y los efectos visuales prácticos de 1927 superan a la gran mayoría del CGI moderno. Fritz Lang era un visionario adelantado a su tiempo.',
  true
),
(
  'rev-03',
  'singin-in-the-rain-1952',
  'Cantando bajo la Lluvia',
  'user_critic_02',
  'Sofía Valenzuela',
  5,
  'La secuencia bajo la lluvia con Gene Kelly contagia una euforia que solo el verdadero cine puede lograr. 10/10 en diseño de producción y música.',
  true
)
ON CONFLICT (id) DO NOTHING;
