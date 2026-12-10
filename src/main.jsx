import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter, Routes, Route, NavLink, Link } from 'react-router-dom';
import './styles.css';
import Home from './pages/Home.jsx';
import GamePage from './pages/GamePage.jsx';
import PlayersPage from './pages/PlayersPage.jsx';
import PlayerPage from './pages/PlayerPage.jsx';
import Admin from './admin/Admin.jsx';

function Layout({ children }) {
  return (
    <>
      <header className="site-header">
        <div className="wrap header-inner">
          <Link to="/" className="brand">
            <img src={`${import.meta.env.BASE_URL}logo.png`} alt="" />
            <span>GSIS <b>Game Stats</b></span>
          </Link>
          <nav>
            <NavLink to="/" end>Team</NavLink>
            <NavLink to="/players">Players</NavLink>
            <NavLink to="/admin" className="nav-admin">Admin</NavLink>
          </nav>
        </div>
      </header>
      <main className="wrap">{children}</main>
      <footer className="wrap site-footer">GSIS Athletics</footer>
    </>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HashRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/game/:id" element={<GamePage />} />
          <Route path="/players" element={<PlayersPage />} />
          <Route path="/player/:id" element={<PlayerPage />} />
          <Route path="/admin/*" element={<Admin />} />
        </Routes>
      </Layout>
    </HashRouter>
  </React.StrictMode>,
);
