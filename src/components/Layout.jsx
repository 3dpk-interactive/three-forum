import { Outlet, Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import Sidebar from "./Sidebar.jsx";

export default function Layout({ categories }) {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  function submit(event) {
    event.preventDefault();
    if (query.trim()) navigate(`/search?q=${encodeURIComponent(query.trim())}`);
  }
  return <div className="app-shell">
    <header className="topbar">
      <Link to="/" className="brand"><span className="brand-mark">◉</span> three.js <b>community</b></Link>
      <form className="search" onSubmit={submit}>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search discussions..." aria-label="Search discussions" />
        <button aria-label="Search">⌕</button>
      </form>
      <a className="source-button" href="https://discourse.threejs.org/" target="_blank" rel="noreferrer">Visit original forum ↗</a>
    </header>
    <div className="layout">
      <Sidebar categories={categories} />
      <main className="main-content"><Outlet /></main>
    </div>
    <footer>Read-only view of publicly accessible discussions from <a href="https://discourse.threejs.org/">discourse.threejs.org</a>. Content belongs to its respective authors.</footer>
  </div>;
}
