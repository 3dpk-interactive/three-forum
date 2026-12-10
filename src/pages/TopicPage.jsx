import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useOutletContext } from "react-router-dom";
import DOMPurify from "dompurify";
import { api } from "../services/api.js";
import Avatar from "../components/Avatar.jsx";

const POST_BATCH_SIZE = 20;
const MIN_VISIBLE_POSTS = 40;

function passesPostFilters(post, filters) {
    const hasScore = post.aiDetectionScore !== null && post.aiDetectionScore !== undefined && post.aiDetectionScore !== "";
    const score = Math.round(Number(post.aiDetectionScore));
    if (!filters.showAiPosts && (!hasScore || !Number.isFinite(score) || score > filters.aiTolerance) && post.aiVerdict === "AI") return false;
    if (!filters.showMixedAiPosts && (!hasScore || !Number.isFinite(score) || score > filters.mixedAiTolerance) && post.aiVerdict === "Mixed") return false;
    return true;
}

function PostCard({ post }) {
    return <article className="post" key={post.id}>
        <div className="post-avatar"><Avatar template={post.avatar_template} username={post.username} size={42} /></div>
        <div className="post-body">
            <div className="post-author">
                <strong>{post.name || post.username}</strong>
                <span>@{post.username}</span>
                <time>{new Date(post.created_at).toLocaleString()}</time>
            </div>
            <div className="cooked" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(post.cooked || "") }} />
            <div className="post-footer">
                <span>#{post.post_number}</span>
                <span>{post.like_count || 0} likes</span>
                {post.aiVerdict === "Human" && <div className="aiScoreContainer humanBorder"><span className="humanTag">Human</span></div>}
                {post.aiVerdict === "Mixed" && <div className="mixedScoreContainer">
                    <div className="aiScoreContainer"><span className="mixedTag">Mixed</span></div>
                    {Number(post.aiShare?.ai_generated) > 0 && <div className="aiScoreContainer aiBorder"><span className="aiTag">AI Generated</span><span>{Number(post.aiShare.ai_generated * 100).toFixed(0)}%</span></div>}
                    {Number(post.aiShare?.ai_assisted) > 0 && <div className="aiScoreContainer aiBorder"><span className="aiTag">AI Assisted</span><span>{Number(post.aiShare.ai_assisted * 100).toFixed(0)}%</span></div>}
                    {Number(post.aiShare?.human) > 0 && <div className="aiScoreContainer humanBorder"><span className="humanTag">Human</span><span>{Number(post.aiShare.human * 100).toFixed(0)}%</span></div>}
                </div>}
                {post.aiVerdict && post.aiVerdict !== "Human" && post.aiVerdict !== "Mixed" && <div className="aiScoreContainer aiBorder"><span className="aiTag">AI</span><span>{Number(post.aiShare?.ai_generated * 100).toFixed(0)}%</span></div>}
            </div>
        </div>
    </article>;
}

export default function TopicPage() {
    const { id } = useParams();
    const filters = useOutletContext();
    const [topic, setTopic] = useState(null);
    const [posts, setPosts] = useState([]);
    const [error, setError] = useState("");
    const [loadingMore, setLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(false);
    const [nextStreamIndex, setNextStreamIndex] = useState(0);
    const loadingRef = useRef(false);
    const sentinelRef = useRef(null);

    useEffect(() => {
        const controller = new AbortController();
        setTopic(null);
        setPosts([]);
        setError("");
        setHasMore(false);
        setNextStreamIndex(0);
        api.topic(id, controller.signal).then((data) => {
            const initialPosts = data.post_stream?.posts || [];
            const stream = data.post_stream?.stream || [];
            setTopic(data);
            setPosts(initialPosts);
            setNextStreamIndex(initialPosts.length);
            setHasMore(initialPosts.length < stream.length);
        }).catch((e) => {
            if (e.name !== "AbortError") setError(e.message);
        });
        return () => controller.abort();
    }, [id]);

    const categoryEnabled = !filters.enabledCategoryIds || filters.enabledCategoryIds.has(topic?.category_id);
    const filteredPosts = useMemo(
        () => categoryEnabled ? posts.filter((post) => passesPostFilters(post, filters)) : [],
        [posts, filters, categoryEnabled]
    );

    const loadMorePosts = useCallback(async () => {
        if (!topic || loadingRef.current || !hasMore) return;
        const stream = topic.post_stream?.stream || [];
        const alreadyLoaded = new Set(posts.map((post) => String(post.id)));
        const nextIds = stream
            .slice(nextStreamIndex)
            .filter((postId) => !alreadyLoaded.has(String(postId)))
            .slice(0, POST_BATCH_SIZE);
        if (!nextIds.length) {
            setHasMore(false);
            return;
        }

        loadingRef.current = true;
        setLoadingMore(true);
        setError("");
        try {
            const result = await api.topicPosts(id, nextIds);
            const incoming = result.posts || [];
            setPosts((current) => {
                const known = new Set(current.map((post) => String(post.id)));
                return [...current, ...incoming.filter((post) => !known.has(String(post.id)))];
            });
            setNextStreamIndex((current) => Math.min(stream.length, current + nextIds.length));
            setHasMore(nextStreamIndex + nextIds.length < stream.length);
        } catch (e) {
            setError(e.message || "Could not load additional posts.");
        } finally {
            loadingRef.current = false;
            setLoadingMore(false);
        }
    }, [topic, hasMore, posts, nextStreamIndex, id]);

    // Keep at least 40 eligible posts loaded when the topic contains that many.
    useEffect(() => {
        if (!loadingMore && !error && categoryEnabled && hasMore && filteredPosts.length < MIN_VISIBLE_POSTS) loadMorePosts();
    }, [filteredPosts.length, loadingMore, hasMore, loadMorePosts, error, categoryEnabled]);

    useEffect(() => {
        const element = sentinelRef.current;
        if (!element || !hasMore || error || !categoryEnabled) return;
        const observer = new IntersectionObserver((entries) => {
            if (entries.some((entry) => entry.isIntersecting)) loadMorePosts();
        }, { root: null, rootMargin: "500px 0px", threshold: 0 });
        observer.observe(element);
        return () => observer.disconnect();
    }, [hasMore, loadMorePosts, error, categoryEnabled]);

    if (error && !topic) return <div className="error">{error}</div>;
    if (!topic) return <div className="loading">Loading discussion…</div>;

    return <section>
        <Link className="back-link" to="/">← All discussions</Link>
        <div className="topic-header">
            <h1>{topic.title}</h1>
            <div className="topic-meta"><span>{topic.posts_count} posts</span><span>{topic.views} views</span></div>
        </div>
        {filteredPosts.map((post) => <PostCard key={post.id} post={post} />)}
        {!filteredPosts.length && <div className="empty">No posts match the current filters.</div>}
        <div className="pagination-sentinel" ref={sentinelRef}>
            {loadingMore && <div className="loading">Loading more posts…</div>}
            {error && <div className="error">{error} <button onClick={loadMorePosts}>Retry</button></div>}
            {!hasMore && <p className="stream-note">All available posts in this discussion have been loaded.</p>}
        </div>
    </section>;
}
