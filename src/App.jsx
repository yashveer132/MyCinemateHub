import { useState, useEffect, useLayoutEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { fetchDataFromApi } from "./utils/api";
import { useSelector, useDispatch } from "react-redux";
import { getApiConfiguration, getGenres } from "./store/homeSlice";
import Header from "./components/header/Header";
import Footer from "./components/footer/Footer";
import Home from "./pages/home/Home";
import Details from "./pages/details/Details";
import Person from "./pages/person/Person";
import Explore from "./pages/explore/Explore";
import SearchResult from "./pages/searchResult/SearchResult";
import PageNotFound from "./pages/404/PageNotFound";
import EpisodeDetails from "./pages/details/episodes/EpisodeDetails";
import SearchPeople from "./pages/searchPeople/SearchPeople";
import AIPlaylists from "./pages/aiPlaylists/AIPlaylists";
import TopMovies from "./pages/topMovies/TopMovies";
import TopShows from "./pages/topShows/TopShows";
import Profile from "./pages/profile/Profile";
import MovieComparison from "./pages/movieComparison/MovieComparison";
import SeriesComparison from "./pages/seriesComparison/SeriesComparison";
import Collection from "./pages/collection/Collection";
import WatchProvidersPage from "./pages/watchProviders/WatchProvidersPage";
import Interviews from "./pages/interviews/Interviews";
const ScrollToTop = () => {
  const { pathname, search } = useLocation();

  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
  }, []);

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname, search]);

  return null;
};

function App() {
  const dispatch = useDispatch();
  const { url } = useSelector((state) => state.home);

  useEffect(() => {
    fetchApiConfig();
    genresCall();
  }, []);

  const fetchApiConfig = () => {
    fetchDataFromApi("/configuration")
      .then((res) => {
        const baseUrl =
          res?.images?.secure_base_url || "https://image.tmdb.org/t/p/";
        const url = {
          backdrop: baseUrl + "w1280",
          poster: baseUrl + "w500",
          profile: baseUrl + "w185",
        };
        dispatch(getApiConfiguration(url));
      })
      .catch(() => {
        dispatch(
          getApiConfiguration({
            backdrop: "https://image.tmdb.org/t/p/w1280",
            poster: "https://image.tmdb.org/t/p/w500",
            profile: "https://image.tmdb.org/t/p/w185",
          })
        );
      });
  };

  const genresCall = async () => {
    let promises = [];
    let endPoints = ["tv", "movie"];
    let allGenres = {};
    endPoints.forEach((url) => {
      promises.push(fetchDataFromApi(`/genre/${url}/list`));
    });
    const data = await Promise.all(promises);
    data.forEach((res) => {
      if (res && res.genres) {
        res.genres.forEach((item) => {
          allGenres[item.id] = item;
        });
      }
    });
    dispatch(getGenres(allGenres));
  };

  return (
    <BrowserRouter>
      <ScrollToTop />
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/:mediaType/:id" element={<Details />} />
        <Route
          path="/tv/:tvId/season/:seasonNumber/episode/:episodeNumber"
          element={<EpisodeDetails />}
        />
        <Route path="/person/:id" element={<Person />} />
        <Route path="/collection/:id" element={<Collection />} />
        <Route path="/search/:query" element={<SearchResult />} />
        <Route path="/searchPeople" element={<SearchPeople />} />
        <Route path="/searchPeople/:query" element={<SearchPeople />} />
        <Route path="/explore/:mediaType" element={<Explore />} />
        <Route path="/ai-playlists" element={<AIPlaylists />} />
        <Route path="/top-movies" element={<TopMovies />} />
        <Route path="/top-shows" element={<TopShows />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/compare" element={<MovieComparison />} />
        <Route path="/series-comparison" element={<SeriesComparison />} />
        <Route path="/watch-providers" element={<WatchProvidersPage />} />
        <Route path="/interviews/:mediaType/:id" element={<Interviews />} />
        <Route path="*" element={<PageNotFound />} />
      </Routes>
      <Footer />
    </BrowserRouter>
  );
}

export default App;
