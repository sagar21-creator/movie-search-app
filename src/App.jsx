/* eslint-disable no-unused-vars */
import React, { useState, useEffect } from "react";
import "./App.css";

const API_KEY = "e76f4147";
const FAVORITES_KEY = "favoriteMovies_v1";

function App() {
  const [query, setQuery] = useState("");
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [view, setView] = useState("search"); // 'search' | 'favorites'
  const [infoMsg, setInfoMsg] = useState("");

  // Load favorites from localStorage on mount
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
      setFavorites(Array.isArray(saved) ? saved : []);
    } catch {
      setFavorites([]);
    }
  }, []);

  // Persist favorites whenever they change
  useEffect(() => {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  }, [favorites]);

  // Small ephemeral info messages
  const showInfo = (text) => {
    setInfoMsg(text);
    setTimeout(() => setInfoMsg(""), 1800);
  };

  // Search movies by query
  const searchMovies = async () => {
    if (!query.trim()) {
      setError("Please enter a movie name!");
      return;
    }
    setLoading(true);
    setError("");
    setMovies([]);

    try {
      const res = await fetch(
        `https://www.omdbapi.com/?s=${encodeURIComponent(query)}&apikey=${API_KEY}`
      );
      const data = await res.json();
      if (data.Response === "True") {
        setMovies(data.Search || []);
      } else {
        setMovies([]);
        setError(data.Error || "No movies found.");
      }
    } catch (err) {
      setError("Failed to fetch movies. Check your network.");
    } finally {
      setLoading(false);
      setView("search");
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") searchMovies();
  };

  // Fetch full details for a movie by imdbID and open modal
  const fetchMovieDetails = async (id) => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await fetch(
        `https://www.omdbapi.com/?i=${id}&plot=full&apikey=${API_KEY}`
      );
      const data = await res.json();
      if (data.Response === "True") {
        setSelectedMovie(data);
      } else {
        showInfo("Details not available.");
      }
    } catch (err) {
      showInfo("Failed to fetch details.");
    } finally {
      setLoading(false);
    }
  };

  const closeModal = () => setSelectedMovie(null);

  // Favorites helpers
  const isFavorite = (id) => favorites.some((f) => f.imdbID === id);

  const addFavorite = (movie) => {
    if (!movie || !movie.imdbID) return;
    if (isFavorite(movie.imdbID)) {
      showInfo("Already in favorites");
      return;
    }
    // Save the movie object as-is (OMDb search returns Title, Year, Poster, imdbID)
    setFavorites((prev) => [movie, ...prev]);
    showInfo("Added to favorites ❤️");
  };

  const removeFavorite = (id) => {
    setFavorites((prev) => prev.filter((f) => f.imdbID !== id));
    showInfo("Removed from favorites");
  };

  const toggleFavorite = (movie) => {
    if (!movie || !movie.imdbID) return;
    if (isFavorite(movie.imdbID)) removeFavorite(movie.imdbID);
    else addFavorite(movie);
  };

  const clearAllFavorites = () => {
    if (!window.confirm("Clear all favorites?")) return;
    setFavorites([]);
  };

  // Decide which list to display
  const displayedMovies = view === "favorites" ? favorites : movies;

  return (
    <div className="app-container">
      <header className="top-row">
        <h1 className="app-title">🎬 Movie Search</h1>
        <div className="top-actions">
          <button
            className={`view-toggle ${view === "search" ? "active" : ""}`}
            onClick={() => setView("search")}
            aria-pressed={view === "search"}
          >
            Search
          </button>
          <button
            className={`view-toggle ${view === "favorites" ? "active" : ""}`}
            onClick={() => setView("favorites")}
            aria-pressed={view === "favorites"}
            title="View saved favorites"
          >
            Favorites ({favorites.length})
          </button>
        </div>
      </header>

      {/* Search area shown regardless, but you can hide if you like */}
      <div className="search-bar">
        <input
          type="text"
          placeholder="Search for movies..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyPress}
          className="search-input"
          aria-label="Search movies"
        />
        <button className="search-button" onClick={searchMovies}>
          Search
        </button>

        {view === "favorites" && (
          <button className="clear-btn" onClick={clearAllFavorites}>
            Clear all
          </button>
        )}
      </div>

      {loading && <p className="loading">Loading...</p>}
      {error && <p className="error-message">{error}</p>}
      {infoMsg && <p className="info-message">{infoMsg}</p>}

      {/* Empty states */}
      {!loading && displayedMovies.length === 0 && view === "search" && (
        <p className="empty">No results yet. Try searching for "Batman", "Inception", etc.</p>
      )}
      {!loading && displayedMovies.length === 0 && view === "favorites" && (
        <p className="empty">No favorites yet — add some by clicking the heart ❤️ on a movie.</p>
      )}

      {/* Movies Grid */}
      <div className="movies-grid">
        {displayedMovies.map((movie) => (
          <div
            key={movie.imdbID}
            className="movie-card"
            onClick={() => fetchMovieDetails(movie.imdbID)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && fetchMovieDetails(movie.imdbID)}
          >
            <div className="poster-wrap">
              <img
                src={movie.Poster && movie.Poster !== "N/A" ? movie.Poster : "https://via.placeholder.com/300x450?text=No+Image"}
                alt={movie.Title || movie.title}
                className="movie-poster"
              />
              <button
                className={`fav-btn ${isFavorite(movie.imdbID) ? "fav" : ""}`}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleFavorite(movie);
                }}
                aria-pressed={isFavorite(movie.imdbID)}
                aria-label={isFavorite(movie.imdbID) ? "Remove from favorites" : "Add to favorites"}
                title={isFavorite(movie.imdbID) ? "Remove from favorites" : "Add to favorites"}
              >
                {isFavorite(movie.imdbID) ? "♥" : "♡"}
              </button>
            </div>

            <div className="movie-info">
              <h3 className="movie-title">{movie.Title}</h3>
              <p className="movie-year">{movie.Year}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {selectedMovie && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="close-button" onClick={closeModal} aria-label="Close details">
              ✖
            </button>

            <div className="modal-body">
              <img
                src={selectedMovie.Poster && selectedMovie.Poster !== "N/A" ? selectedMovie.Poster : "https://via.placeholder.com/300x450?text=No+Image"}
                alt={selectedMovie.Title}
                className="modal-poster"
              />

              <div className="modal-details">
                <div className="modal-header-row">
                  <h2>{selectedMovie.Title} <span className="modal-year">({selectedMovie.Year})</span></h2>
                  <button
                    className={`fav-btn modal-fav ${isFavorite(selectedMovie.imdbID) ? "fav" : ""}`}
                    onClick={() => toggleFavorite(selectedMovie)}
                    aria-pressed={isFavorite(selectedMovie.imdbID)}
                    title={isFavorite(selectedMovie.imdbID) ? "Remove from favorites" : "Add to favorites"}
                  >
                    {isFavorite(selectedMovie.imdbID) ? "♥" : "♡"}
                  </button>
                </div>

                <p><strong>Genre:</strong> {selectedMovie.Genre}</p>
                <p><strong>IMDB:</strong> {selectedMovie.imdbRating} / {selectedMovie.imdbVotes}</p>
                <p><strong>Director:</strong> {selectedMovie.Director}</p>
                <p><strong>Actors:</strong> {selectedMovie.Actors}</p>
                <p className="movie-plot"><strong>Plot:</strong> {selectedMovie.Plot}</p>
                <p><strong>Runtime:</strong> {selectedMovie.Runtime} • <strong>Language:</strong> {selectedMovie.Language}</p>
                <p><strong>Awards:</strong> {selectedMovie.Awards}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
