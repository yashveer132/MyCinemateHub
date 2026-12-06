# 🎤 Podcast & Interview Finder

A free feature that links to YouTube interviews, behind-the-scenes content, and podcasts about movies and TV shows.

## 📋 Overview

This feature adds a **"🎤 Interviews & Podcasts"** button to every movie and TV show details page. When clicked, it opens a dedicated page showing:

- **Interviews & Behind-the-Scenes**: Cast interviews, director commentaries, making-of videos
- **Podcasts**: Film review podcasts, discussion episodes, deep-dive analyses

## 🚀 Features

- ✅ Works for both movies and TV series
- ✅ Two tabs: "Interviews & BTS" and "Podcasts"
- ✅ Direct links to YouTube videos
- ✅ Beautiful grid layout with thumbnails
- ✅ Shows channel name and publish date
- ✅ Completely free using YouTube Data API v3
- ✅ Graceful handling when API key is not configured

## 🔑 Setup

### 1. Get a YouTube API Key (Free!)

1. Go to [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
2. Create a new project (or select existing one)
3. Enable "YouTube Data API v3"
4. Create credentials → API Key
5. Copy your API key

### 2. Add to Environment Variables

Add the following to your `.env` file:

```env
VITE_YOUTUBE_API_KEY=your_api_key_here
```

### 3. Restart Development Server

```bash
npm run dev
```

## 📊 API Usage

- **Free Tier**: 10,000 requests per day
- **Cost per search**: ~3 quota units
- **Estimated usage**: ~3,000 searches per day (more than enough!)

## 🎯 How It Works

1. When user opens a movie/show details page, they see the **"🎤 Interviews & Podcasts"** button
2. Click the button to navigate to `/interviews/:mediaType/:id`
3. The page automatically searches YouTube for:
   - `{title} interview {director}`
   - `{title} behind the scenes`
   - `{title} cast interview`
   - `{title} podcast`
4. Results are displayed in a responsive grid
5. Click any video to open it on YouTube in a new tab

## 📁 File Structure

```
src/
├── pages/
│   └── interviews/
│       ├── Interviews.jsx      # Main page component
│       └── style.scss           # Page styling
├── utils/
│   └── features/
│       └── youtubeApi.js        # YouTube API utilities
└── pages/
    └── details/
        └── detailsBanner/
            ├── DetailsBanner.jsx  # Added button here
            └── style.scss         # Button styling
```

## 🎨 UI Elements

### Button in Details Page
- Purple gradient background (`#8e2de2` to `#4a00e0`)
- Microphone emoji: 🎤
- Hover effect: scale and glow
- Responsive sizing

### Interviews Page
- Tabbed interface (Interviews vs Podcasts)
- Grid layout: 1 column mobile → 4 columns desktop
- Video cards with hover effects
- Loading and empty states
- Configuration warning when API key missing

## 🔧 Technical Details

### API Functions

**searchYouTubeVideos(query, options)**
- Generic YouTube search
- Returns formatted video data

**searchMovieInterviews(movieTitle, directorName)**
- Searches multiple interview-related queries
- Deduplicates results
- Returns top 12 results

**searchPodcasts(subject)**
- Searches podcast-related queries
- Filters for medium-length videos (4-20 min)
- Returns top 10 results

**isYouTubeConfigured()**
- Checks if API key is present

## 🌟 Standout Features

1. **No Cost**: Completely free using YouTube's generous free tier
2. **Rich Content**: Discover interviews and podcasts users didn't know existed
3. **Both Media Types**: Works seamlessly for movies AND TV series
4. **User-Friendly**: Clear warnings and setup instructions when API key is missing
5. **Performance**: Parallel API requests for fast loading

## 🐛 Error Handling

- Missing API key → Shows setup instructions
- API errors → Logs to console, shows empty state
- No results → Friendly "No content found" message
- Failed requests → Gracefully handles and continues

## 📱 Responsive Design

- **Mobile**: Single column, full-width cards
- **Tablet**: 2-3 columns
- **Desktop**: 4 columns with hover effects

## 🎯 Future Enhancements

Potential improvements:
- Filter by video length
- Sort by date/relevance
- Save favorite videos
- Share videos on social media
- Embed videos directly in the page
