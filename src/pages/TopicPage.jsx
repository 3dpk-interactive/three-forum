import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import DOMPurify from "dompurify";
import { api } from "../services/api.js";
import Avatar from "../components/Avatar.jsx";

export default function TopicPage() {
	const { id } = useParams();
	const [topic, setTopic] = useState(null);
	const [error, setError] = useState("");
	useEffect(() => {
		const controller = new AbortController();
		setTopic(null);
		setError("");
		api.topic(id, controller.signal)
			.then(setTopic)
			.catch((e) => {
				if (e.name !== "AbortError") setError(e.message);
			});
		return () => controller.abort();
	}, [id]);

	if (error) return <div className="error">{error}</div>;
	if (!topic) return <div className="loading">Loading discussion…</div>;

  console.log(topic);
  
	const posts = topic.post_stream?.posts || [];
	return (
		<section>
			<Link className="back-link" to="/">
				← All discussions
			</Link>
			<div className="topic-header">
				<h1>{topic.title}</h1>
				<div className="topic-meta">
					<span>{topic.posts_count} posts</span>
					<span>{topic.views} views</span>
				</div>
			</div>
			{posts.map((post) => {

				console.log(post.cooked);
				
        
        // console.log(post)
        return(
        
				<article className="post" key={post.id}>
					<div className="post-avatar">
						<Avatar template={post.avatar_template} username={post.username} size={42} />
					</div>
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
						</div>
					</div>
				</article>
			)}
      )}
			{topic.post_stream?.stream?.length > posts.length && (
				<p className="stream-note">
					This topic contains more posts. The source forum may paginate or load additional posts separately.{" "}
					<a href={`https://discourse.threejs.org/t/${topic.slug}/${topic.id}`} target="_blank" rel="noreferrer">
						Continue on original forum ↗
					</a>
				</p>
			)}
		</section>
	);
}
