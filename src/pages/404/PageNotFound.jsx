import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { fetchQuotesFromWikiquote } from "../../utils/wikiquote";
import { getTopRatedMovies } from "../../utils/api";
import "./style.scss";

const LOST_MOVIE_QUOTES = [
  {
    title: "The Lord of the Rings: The Fellowship of the Ring",
    year: 2001,
    fallbackQuote: "Not all those who wander are lost.",
    fallbackCharacter: "Gandalf",
  },
  {
    title: "The Wizard of Oz",
    year: 1939,
    fallbackQuote: "Toto, I've a feeling we're not in Kansas anymore.",
    fallbackCharacter: "Dorothy Gale",
  },
  {
    title: "Lost in Translation",
    year: 2003,
    fallbackQuote:
      "The more you know who you are, and what you want, the less you let things upset you.",
    fallbackCharacter: "Bob Harris",
  },
  {
    title: "Spirited Away",
    year: 2001,
    fallbackQuote:
      "Once you've met someone, you never really forget them. It just takes a while for your memories to return.",
    fallbackCharacter: "Zeniba",
  },
  {
    title: "Cast Away",
    year: 2000,
    fallbackQuote:
      "I know what I have to do now. I've got to keep breathing because tomorrow the sun will rise.",
    fallbackCharacter: "Chuck Noland",
  },
];

const PageNotFound = () => {
  const navigate = useNavigate();
  const [selectedSeed] = useState(
    () => LOST_MOVIE_QUOTES[Math.floor(Math.random() * LOST_MOVIE_QUOTES.length)],
  );
  const [quote, setQuote] = useState({
    text: selectedSeed.fallbackQuote,
    character: selectedSeed.fallbackCharacter,
    movie: `${selectedSeed.title} (${selectedSeed.year})`,
  });
  const [luckyLoading, setLuckyLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const loadWikiquote = async () => {
      try {
        const quotes = await fetchQuotesFromWikiquote(
          selectedSeed.title,
          selectedSeed.year,
          "movie",
        );
        if (!isMounted || !Array.isArray(quotes) || quotes.length === 0) return;

        const shortQuotes = quotes.filter(
          (q) => q?.quote && q.quote.length <= 160,
        );
        const pool = shortQuotes.length > 0 ? shortQuotes : quotes;
        const preferred =
          pool.find((q) => /lost|wander|way|kansas|road|map/i.test(q.quote)) ||
          pool[Math.floor(Math.random() * pool.length)];

        if (preferred?.quote) {
          setQuote({
            text: preferred.quote,
            character: preferred.character || selectedSeed.fallbackCharacter,
            movie: `${selectedSeed.title} (${selectedSeed.year})`,
          });
        }
      } catch {
        // Keep curated fallback quote
      }
    };
    loadWikiquote();
    return () => {
      isMounted = false;
    };
  }, [selectedSeed]);

  const handleLuckyDip = async () => {
    setLuckyLoading(true);
    try {
      const randomPage = Math.floor(Math.random() * 5) + 1;
      const res = await getTopRatedMovies(randomPage);
      const list = res?.results || [];
      if (list.length > 0) {
        const pick = list[Math.floor(Math.random() * list.length)];
        navigate(`/movie/${pick.id}`);
        return;
      }
    } catch (error) {
      console.error("Lucky dip failed:", error);
    } finally {
      setLuckyLoading(false);
    }
    navigate("/top-movies");
  };

  return (
    <div className="pageNotFound">
      <div className="contentWrapper">
        <div className="errorCard">
          <div className="errorIcon">🎥</div>
          <h1 className="errorTitle">404</h1>
          <h2 className="errorSubtitle">Page Not Found</h2>
          <p className="errorMessage">
            Oops! The movie or page you're looking for seems to have gone
            missing from our database.
          </p>

          <div className="quoteBox">
            <p className="quoteText">“{quote.text}”</p>
            <div className="quoteMeta">
              — {quote.character ? `${quote.character}, ` : ""}
              {quote.movie}
            </div>
          </div>

          <div className="actionButtons">
            <button className="homeButton" onClick={() => navigate("/")}>
              Go Back Home
            </button>
            <button
              className="luckyButton"
              onClick={handleLuckyDip}
              disabled={luckyLoading}
            >
              {luckyLoading
                ? "Finding a masterpiece..."
                : "🎲 Take me to a random masterpiece"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PageNotFound;
