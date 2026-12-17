<h1 align="center">MyCinemateHub</h1>

<p align="center">
  <img src="https://img.shields.io/badge/React-18-blue" alt="React" />
  <img src="https://img.shields.io/badge/Vite-4-purple" alt="Vite" />
  <img src="https://img.shields.io/badge/Redux-Toolkit-purple" alt="Redux Toolkit" />
  <img src="https://img.shields.io/badge/Sass-SCSS-pink" alt="Sass" />
  <img src="https://img.shields.io/badge/Gemini%20AI-3.5%20Flash%20Lite-blue" alt="Gemini AI" />
  <img src="https://img.shields.io/badge/Node.js-v18-green" alt="Node.js" />
</p>

<p align="center">
  🔗 <b>Live Application</b>: <a href="https://mycinematehub.netlify.app" target="_blank" rel="noopener noreferrer">mycinematehub.netlify.app</a>
</p>

<p align="center">
  MyCinemateHub is a movie and TV series discovery platform that allows users to explore titles, craft hybrid Smart Playlists, analyze cast and crew careers, view aggregated ratings and Reddit/TMDb community discussions, discover personalized AI taste insights, check historical awards, browse soundtracks and interviews, compare titles side-by-side, calculate series binge times, and more.
</p>

---

<h2 align="center">📸 Screenshots</h2>

<p align="center">
  <img src="screenshots/home.png.png" width="90%" alt="Home Page" /><br/><br/>
  <img src="screenshots/explore.png.png" width="90%" alt="Explore Page" /><br/><br/>
  <img src="screenshots/details.png.png" width="90%" alt="Details Page" /><br/><br/>
  <img src="screenshots/videos.png.png" width="90%" alt="Videos Page" /><br/><br/>
  <img src="screenshots/person.png.png" width="90%" alt="Person Page" /><br/><br/>
  <img src="screenshots/comparison.png.png" width="90%" alt="Comparison Page" />
</p>

---

<h2 align="center">💡 Why MyCinemateHub?</h2>

Most movie platforms help you find content. MyCinemateHub helps you understand your relationship with cinema.

Instead of just listing titles, it functions as a comprehensive product by combining:
* **Discovery**: Seamless browsing, multi-filter exploration, and typo-tolerant search for movies, TV series, and people.
* **Smart Playlists Studio**: Hybrid deterministic + AI mood, era, runtime, and provider-based playlist builder with live analytics and local saving.
* **Analytics**: Interactive, data-driven charts that map out user watch patterns, title comparisons, and creator career trends.
* **AI Taste Modeling**: AI-assisted profiling of user viewing habits to explain personal taste and surface tailored recommendations.
* **Community Opinions**: Real community discussions, reviews, and threads aggregated from Reddit and TMDb.
* **Streaming Availability**: Regional catalog lookups to show where titles can be streamed, rented, or bought.

### Tech Stack in Detail
To achieve this, the project uses a focused, high-performance tech stack:
* **UI & Component Layer**: Built with **React 18** and **Vite** for fast, modular rendering. Styled using **Sass (SCSS)** with structured mixins for fluid layouts, custom scrollbars, and glassmorphic components.
* **Global State & Cache Orchestration**: Powered by **Redux Toolkit** to synchronize user lists (Favorites, Watch Later, Watched), ratings/reviews, and search states across components.
* **Generative Intelligence**: Powered by **Google Gemini (`gemini-3.5-flash-lite`)** via `@google/generative-ai` for personalized taste analysis, hybrid Smart Playlist fallback parsing, and AI-assisted search spelling & grammar correction.
* **Cinematic & Community Data**: Integrates data streams from **TMDb** (core metadata & reviews), **OMDb** (IMDb, Rotten Tomatoes, and Metacritic ratings), **Reddit API** (social discussions), **Wikidata SPARQL** (award registries), **Wikiquote** (memorable quotes), and **YouTube Data API v3** (trailers, interviews, and soundtracks).
* **Data Visualization**: Built with **Recharts** to generate interactive pie, bar, and comparison charts.

---

<h2 align="center">🛠️ System Architecture & Data Flow</h2>

To ensure fast load times and clean separation of concerns, the application organizes data flow in a unidirectional pipeline:

```mermaid
graph TD
    User([User]) -->|Interacts| RC[React Components]
    RC -->|Reads / Dispatches| RS[Redux Store]
    RS -->|Triggers Requests| ASL[API Services Layer]
    ASL -->|Inspects| CL{Cache Layer}
    CL -->|Hit: Serves Cached Data| RC
    CL -->|Miss: Fetches| EA[External APIs]
    EA -->|Saves Response| CL
    EA -->|Updates State| RS
```

### Unidirectional Data Flow
1. **User Interaction**: The user interacts with React UI components (e.g., clicking a movie card, opening a profile, or typing a query).
2. **Component Layer**: React components read local state and dispatch actions to the Redux Store for globally shared states.
3. **Redux Store**: Acts as the single source of truth, organizing lists (Favorites, Watch Later, Watched) and global UI states.
4. **API Services Layer**: Manages outbound HTTP requests via Axios.
5. **Cache Layer**: Before making external requests for ratings, awards, trivia, or quotes, the services layer checks in-memory (`Map`) and `localStorage` caches. On a hit, it immediately returns the cached data.
6. **External APIs**: On a cache miss, the app queries the respective third-party API (Gemini, TMDb, OMDb, Reddit, Wikidata, Wikiquote, YouTube), saves the response to cache, and updates state to trigger a re-render.

---

<h2 align="center">🤖 Artificial Intelligence (AI) Integration</h2>

Google Gemini API (`models/gemini-3.5-flash-lite`) is integrated into the application to power personalized insights, smart playlist fallback parsing, and search accuracy:

### 1. Personal Taste Profiler (Profile Page)
* **History Evaluation**: Compiles the user's watch data from Favorites, Watch Later, and Watched titles and sends a structured summary to Gemini.
* **Taste Summary**: Generates a custom narrative summary of the user's movie and TV preferences.
* **Taste Metrics**: Outputs structured metadata including **Vibes**, **Pacing & Diversity**, and **Creator Leanings** (favorite directors/actors).

### 2. Hybrid Smart Playlists Fallback (Smart Playlists Page)
* **Zero-Call Instant Parser First**: Resolves genres, moods, decades, runtimes, streaming providers, and cast/crew queries deterministically with 0 AI calls.
* **Cached Gemini Fallback**: For abstract or ambiguous natural-language prompts, Gemini translates the query into structured TMDb discovery parameters (cached in `localStorage` for repeat queries).

### 3. AI-Assisted Search Correction (Search Bar)
* **Spelling & Grammar Auto-Correction**: When an initial TMDb `/search/multi` query returns no results, Gemini automatically detects and corrects spelling, typo, and grammar mistakes in movie, TV, or person queries and re-queries TMDb.

---

<h2 align="center">📖 Detailed Page Breakdown</h2>

### 1. Home Page
A streamlined discovery dashboard built for fast navigation:
* **Interactive Hero Banner**: Compact hero with rotating high-resolution backdrops, a clickable featured-title pill, standard search bar, and quick-action discovery chips (**Smart Playlists**, **Compare Movies**, **Explore People**, **Top Rated**, and **Surprise Me**).
* **Trending**: Day/Week trending movies carousel.
* **Your Personal Shelf**: Conditionally appears when the user has saved **Watch Later** or **Favorites** items, with instant tabs and a link to My Profile.
* **What's Streaming**: Subscription (`flatrate`) movies & TV shows across **Netflix**, **Prime Video**, **Disney+**, and **Apple TV+** with a link to Browse All Providers.
* **Latest Trailers**: Official trailers, teasers, and clips for Movies (`Now Playing`) and TV Shows (`On The Air`) with inline YouTube playback.
* **What's Popular**: Popular Movies and TV Shows carousel.
* **Coming Soon**: Upcoming releases over the next 6 months sorted by release date and popularity.
* **Top Rated**: Highest-rated Movies and TV Shows on TMDb.
* **Movie Collections**: Curated film franchises and cinematic universes linking to dedicated Collection pages.
* **Movies by Duration (`MovieLength`)**: Categorizes films into Short Films (<60m), Quick Watch (60–90m), Standard (90–150m), and Epic (150+m) with runtime verification.
* **Movies by Year (`MovieByYear`)**: Browse top releases by year (2021–2026).

### 2. Explore & Top Rated Pages
* **Explore (`/explore/movie`, `/explore/tv`)**: Multi-genre filtering, sorting options (popularity, rating, release date), and infinite scroll.
* **Top Movies & Top Shows (`/top-movies`, `/top-shows`)**: Dedicated top-rated rankings for movies and TV series.

### 3. Smart Playlists Studio (`/ai-playlists`)
* **Curated & Live Shelves**: One-click Live Online, Movie, and Series playlists.
* **Playlist Mixer & Analytics**: Filter by media type, mood, era, runtime, and watch provider; inspect playlist analytics; sort, shuffle, switch between Carousel and Queue Grid views, and save custom playlists locally.

### 4. Search & People Discovery
* **Global Search (`/search/:query`)**: Searches movies, TV shows, and people simultaneously, rendering a clickable **People** chip strip above the media grid plus AI spelling/grammar fallback.
* **People Directory (`/searchPeople`)**: Search actors, directors, and crew members and browse trending personalities.

### 5. Movie & TV Details Page (`/:mediaType/:id`)
* **Consolidated Ratings**: Scores from **TMDb**, **IMDb**, **Rotten Tomatoes**, and **Metacritic** in one panel.
* **Enriched Awards**: Major wins (Oscars, Golden Globes, Emmys) combining OMDb summaries with **Wikidata SPARQL** queries.
* **Community & Trivia**: Aggregated **Reddit** discussions, **TMDb** reviews, **IMDb/TMDb Trivia**, and **Wikiquote** memorable quotes.
* **Media, Cast & Streaming**: Official trailers, **YouTube** soundtracks & cast interviews (`/interviews/:mediaType/:id`), cast & crew carousels, image galleries, international release dates, translations, theatrical screenings, and regional watch providers.
* **TV Series Binge Calculator**: Calculates total series runtime across seasons/episodes at 1x, 1.25x, 1.5x, and 2x playback speeds.

### 6. Person Page (`/person/:id`)
* **Biography & Media**: Full bio, age calculator, photo gallery, and filmography credits.
* **Career Analytics & Timeline**: Calculates career span, success rate (`7.0+`), genre/decade trends, character archetypes, and an algorithmic career timeline (Debut, Global Blockbuster, Critical Peak, Behind-the-Scenes Transition).

### 7. Comparison Pages (`/compare`, `/series-comparison`)
* **Side-by-Side Matrix & Charts**: Compare two movies or TV series head-to-head across ratings, runtimes, budgets/seasons, genres, cast, trailers, and shared DNA with Recharts visualizations and a verdict scorecard.

### 8. Profile & User Dashboard (`/profile`)
* **List Management**: Manage Favorites, Watch Later, Watched history, and personal reviews/ratings, with JSON data export.
* **Statistics & AI Insights**: Recharts breakdowns (genre distribution, watch time, release years, ratings) alongside the Gemini-powered taste profile.

### 9. Watch Providers & Collections (`/watch-providers`, `/collection/:id`)
* **Watch Providers Directory**: Browse regional streaming, rent, and buy catalogs across countries and platforms.
* **Collection Page**: Full franchise overview with included movies and combined stats.

---

<h2 align="center">🔌 Third-Party API Integrations</h2>

1. **TMDb (The Movie Database) API**: Core movie/TV metadata, cast/crew, collections, trending lists, watch providers, reviews, and images.
2. **OMDb (Open Movie Database) API**: IMDb, Rotten Tomatoes, and Metacritic ratings and award summaries.
3. **Reddit API**: Community discussions and threads from movie/TV subreddits.
4. **Wikidata SPARQL & Wikiquote APIs**: Historical award win records and memorable quotes.
5. **Google Gemini API**: Personalized taste profiling, hybrid Smart Playlist fallback, and search spelling/grammar correction.
6. **YouTube Data API v3 & Embedded Player**: Official trailers, cast interviews, and soundtracks.

---

<h2 align="center">⚡ Performance Optimizations</h2>

### 1. Multi-Layer Caching
Ratings, awards, trivia, quotes, and AI responses are cached in memory (`Map`) and `localStorage` to prevent redundant network requests and avoid API rate limits.

### 2. Image Lazy Loading
Uses `react-lazy-load-image-component` to defer loading posters and backdrops until they enter the viewport.

---

<h2 align="center">📊 Data Sources Note</h2>

MyCinemateHub aggregates information from **TMDb**, **OMDb**, **Reddit**, **Wikidata**, **Wikiquote**, **YouTube**, and **Google Gemini**.

*Note: Data availability and detail depth depend on third-party API coverage and uptime.*
