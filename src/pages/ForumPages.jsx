import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams, useParams, useOutletContext } from "react-router-dom";
import { api } from "../services/api.js";
import TopicList from "../components/TopicList.jsx";

const PAGE_SIZE = 40;
const MIN_VISIBLE_TOPICS = 40;

function useLoad(loader, deps = []) {
    const [data, setData] = useState(null);
    const [error, setError] = useState("");
    useEffect(() => {
        const controller = new AbortController();
        setData(null);
        setError("");
        loader(controller.signal).then(setData).catch((e) => {
            if (e.name !== "AbortError") setError(e.message);
        });
        return () => controller.abort();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);
    return { data, error };
}


function passesAiFilters(topic, filters) {
    const hasScore = topic.aiDetectionScore !== null && topic.aiDetectionScore !== undefined && topic.aiDetectionScore !== "";
    const score = Math.round(Number(topic.aiDetectionScore));
    
    if (!filters.showAiPosts && (!hasScore || !Number.isFinite(score) || score > filters.aiTolerance) && topic.aiVerdict === "AI") return false;
    if (!filters.showMixedAiPosts && (!hasScore || !Number.isFinite(score) || score > filters.mixedAiTolerance) && topic.aiVerdict === "Mixed") return false;
    return true;
}

function useLatestTopics(filters) {
    const [allTopics, setAllTopics] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [hasMore, setHasMore] = useState(true);
    const [nextPage, setNextPage] = useState(0);
    const loadingRef = useRef(false);
    const nextPageRef = useRef(0);
    const hasMoreRef = useRef(true);

    const loadMore = useCallback(async () => {
        if (loadingRef.current || !hasMoreRef.current) return;
        loadingRef.current = true;
        setLoading(true);
        setError("");
        try {
            const page = nextPageRef.current;
            const data = await api.latest(page, PAGE_SIZE);
            const incoming = data?.topic_list?.topics || [];
            setAllTopics((current) => {
                const known = new Set(current.map((topic) => String(topic.id)));
                return [...current, ...incoming.filter((topic) => !known.has(String(topic.id)))];
            });

            const moreUrl = data?.topic_list?.more_topics_url;
            const parsedPage = moreUrl
                ? Number(new URL(moreUrl, "https://discourse.threejs.org").searchParams.get("page"))
                : NaN;
            const canContinue = Boolean(moreUrl) && Number.isInteger(parsedPage) && parsedPage > page;
            nextPageRef.current = canContinue ? parsedPage : page + 1;
            hasMoreRef.current = canContinue;
            setNextPage(nextPageRef.current);
            setHasMore(canContinue);
        } catch (e) {
            setError(e.message || "Could not load more topics.");
        } finally {
            loadingRef.current = false;
            setLoading(false);
        }
    }, []);

    useEffect(() => { loadMore(); }, [loadMore]);

    const filteredTopics = useMemo(() => allTopics.filter((topic) => {
        const categoryEnabled = !filters.enabledCategoryIds || filters.enabledCategoryIds.has(topic.category_id);
        return categoryEnabled && passesAiFilters(topic, filters);
    }), [allTopics, filters]);

    // Keep a minimum of 40 eligible rows loaded where the source has more data.
    useEffect(() => {
        if (filters.enabledCategoryIds?.size === 0 || error) return;
        if (!loading && hasMore && filteredTopics.length < MIN_VISIBLE_TOPICS) loadMore();
    }, [filteredTopics.length, loading, hasMore, loadMore, filters.enabledCategoryIds, error]);

    return { topics: filteredTopics, loading, error, hasMore, loadMore, totalFetched: allTopics.length, nextPage };
}

function useBottomLoader({ enabled, loading, hasMore, loadMore }) {
    const sentinelRef = useRef(null);
    useEffect(() => {
        const element = sentinelRef.current;
        if (!element || !enabled || !hasMore) return;
        const observer = new IntersectionObserver((entries) => {
            if (entries.some((entry) => entry.isIntersecting)) loadMore();
        }, { root: null, rootMargin: "500px 0px", threshold: 0 });
        observer.observe(element);
        return () => observer.disconnect();
    }, [enabled, hasMore, loadMore]);
    return sentinelRef;
}

export function LatestPage({ categories }) {
    const filters = useOutletContext();
    const { topics, loading, error, hasMore, loadMore, totalFetched } = useLatestTopics(filters);
    const sentinelRef = useBottomLoader({ enabled: !error, loading, hasMore, loadMore });
    return <section>
        <div className="page-heading"><div><h1>Latest discussions</h1><p>Public conversations from the Three.js community.</p></div></div>
        <TopicList topics={topics} categories={categories} />
        <div className="pagination-sentinel" ref={sentinelRef}>
            {loading && <div className="loading">Loading more discussions…</div>}
            {error && <div className="error">{error} <button onClick={loadMore}>Retry</button></div>}
            {!hasMore && totalFetched > 0 && <div className="stream-note">You've reached the end of the available discussions.</div>}
        </div>
    </section>;
}

export function TopPage({ categories }) {
    const [period, setPeriod] = useState("all");
    const { data, error } = useLoad((signal) => api.top(period, signal), [period]);
    return <><div className="page-heading"><div><h1>Top discussions</h1><p>Popular conversations from the Three.js community.</p></div>
        <select value={period} onChange={(e) => setPeriod(e.target.value)}>
            {["daily", "weekly", "monthly", "quarterly", "yearly", "all"].map((x) => <option key={x} value={x}>{x[0].toUpperCase() + x.slice(1)}</option>)}
        </select></div>
        <ForumListing topics={data?.topic_list?.topics} categories={categories} error={error} />
    </>;
}
export function CategoryPage({ categories }) {
    const { slug, id } = useParams();
    const { data, error } = useLoad((signal) => api.category(slug, id, signal), [slug, id]);
    const category = categories.find((x) => String(x.id) === id);
    return <ForumListing title={category?.name || slug} topics={data?.topic_list?.topics} categories={categories} error={error} />;
}
export function SearchPage({ categories }) {
    const [params] = useSearchParams();
    const q = params.get("q") || "";
    const { data, error } = useLoad((signal) => api.search(q, 1, signal), [q]);
    return <ForumListing title={`Search: ${q}`} topics={data?.topics || data?.posts?.map((p) => p.topic)} categories={categories} error={error} />;
}
export function TagsPage() {
    const { data, error } = useLoad((signal) => api.tags(signal));
    return <section><div className="page-heading"><div><h1>Tags</h1><p>Browse topics by tag.</p></div></div>
        {error && <div className="error">{error}</div>}
        <div className="tag-grid">{(data?.tags || []).map((tag) => <a key={tag.id} href={`https://discourse.threejs.org/tag/${encodeURIComponent(tag.text)}`} target="_blank" rel="noreferrer">#{tag.text} <small>{tag.topic_count}</small></a>)}</div>
    </section>;
}
function ForumListing({ title, topics = [], categories, error }) {
    return <section><div className="page-heading"><div><h1>{title || "Latest discussions"}</h1><p>Public conversations from the Three.js community.</p></div></div>
        {error ? <div className="error">{error}</div> : !topics ? <div className="loading">Loading discussions…</div> : <TopicList topics={topics} categories={categories} />}
    </section>;
}
