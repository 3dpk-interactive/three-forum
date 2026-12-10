import { Outlet, Link, useNavigate } from "react-router-dom";
import { useMemo, useState } from "react";
import Sidebar from "./Sidebar.jsx";

export default function Layout({ categories = [] }) {
    const [query, setQuery] = useState("");
    const [enabledCategoryIds, setEnabledCategoryIds] = useState(null);
    const [showAiPosts, setShowAiPosts] = useState(true);
    const [aiTolerance, setAiTolerance] = useState(90);
    const [showMixedAiPosts, setShowMixedAiPosts] = useState(true);
    const [mixedAiTolerance, setMixedAiTolerance] = useState(90);
    const navigate = useNavigate();

    const enabledIds = useMemo(() => enabledCategoryIds ?? new Set(categories.map((category) => category.id)), [enabledCategoryIds, categories]);
    const toggleCategory = (id) => setEnabledCategoryIds((previous) => {
        const next = new Set(previous ?? categories.map((category) => category.id));
        if (next.has(id)) next.delete(id); else next.add(id);
        return next;
    });

    const filters = {
        enabledCategoryIds: enabledIds,
        showAiPosts,
        aiTolerance,
        showMixedAiPosts,
        mixedAiTolerance
    };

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
            <Sidebar
                categories={categories}
                enabledCategoryIds={enabledIds}
                onToggleCategory={toggleCategory}
                showAiPosts={showAiPosts}
                onShowAiPostsChange={setShowAiPosts}
                aiTolerance={aiTolerance}
                onAiToleranceChange={setAiTolerance}
                showMixedAiPosts={showMixedAiPosts}
                onShowMixedAiPostsChange={setShowMixedAiPosts}
                mixedAiTolerance={mixedAiTolerance}
                onMixedAiToleranceChange={setMixedAiTolerance}
            />
            <main className="main-content"><Outlet context={filters} /></main>
        </div>
        <footer>Read-only view of publicly accessible discussions from <a href="https://discourse.threejs.org/">discourse.threejs.org</a>. Content belongs to its respective authors.</footer>
    </div>;
}
