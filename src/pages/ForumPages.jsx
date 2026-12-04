import { useEffect, useState } from "react";
import { Link, useSearchParams, useParams } from "react-router-dom";
import { api } from "../services/api.js";
import TopicList from "../components/TopicList.jsx";

function useLoad(loader, deps = []) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    setData(null); setError("");
    loader(controller.signal).then(setData).catch((e) => {
      if (e.name !== "AbortError") setError(e.message);
    });
    return () => controller.abort();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { data, error };
}

export function LatestPage({ categories }) {
  const { data, error } = useLoad((signal) => api.latest(signal));
  return <ForumListing title="Latest discussions" topics={data?.topic_list?.topics} categories={categories} error={error} />;
}
export function TopPage({ categories }) {
  const [period, setPeriod] = useState("all");
  const { data, error } = useLoad((signal) => api.top(period, signal), [period]);
  return <><div className="page-heading"><div><h1>Top discussions</h1><p>Popular conversations from the Three.js community.</p></div>
    <select value={period} onChange={(e) => setPeriod(e.target.value)}>
      {["daily","weekly","monthly","quarterly","yearly","all"].map((x) => <option key={x} value={x}>{x[0].toUpperCase()+x.slice(1)}</option>)}
    </select></div>
    <ForumListing topics={data?.topic_list?.topics} categories={categories} error={error} /></>;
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
