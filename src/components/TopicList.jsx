import { Link } from "react-router-dom";
import Avatar from "./Avatar.jsx";

function timeAgo(value) {
	if (!value) return "";
	const seconds = Math.max(0, (Date.now() - new Date(value).getTime()) / 1000);
	if (seconds < 3600) return `${Math.max(1, Math.floor(seconds / 60))}m`;
	if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
	if (seconds < 2592000) return `${Math.floor(seconds / 86400)}d`;
	return new Date(value).toLocaleDateString();
}

export default function TopicList({ topics = [], categories = [] }) {
	const categoryById = new Map(categories.map((category) => [category.id, category]));
	if (!topics.length) return <div className="empty">No discussions found.</div>;

	return (
		<div className="topic-list">
			{topics.map((topic) => {
				// console.log(topic);

				const category = categoryById.get(topic.category_id);
				const slug = topic.slug || "topic";
				return (
					<article className="topic-row" key={topic.id}>
						<Link className="topic-title" to={`/t/${slug}/${topic.id}`}>
							{topic.title}
						</Link>
						<div className="topic-meta">
							{category && (
								<>
									<span className="category-color-label" style={{ "--category": `#${category.color || "888888"}` }}></span>
									<span className="category-label"
										style={{ "--category": `#${category.color || "888888"}` }}
									>
										{category.name}
									</span>
								</>
							)}
							<span>{topic.posts_count ?? topic.reply_count ?? 0} replies</span>
							<span>{topic.views ?? 0} views</span>
							<span>{timeAgo(topic.last_posted_at || topic.bumped_at || topic.created_at)}</span>
							{topic.aiVerdict && topic.aiVerdict === "Human" ?
								<div className="aiScoreContainer humanBorder">
									<span className="humanTag">Human</span>
								</div>
								: topic.aiVerdict && topic.aiVerdict === "Mixed" ?
								<div className="mixedScoreContainer">
									<div className="aiScoreContainer">
										<span className="mixedTag">Mixed</span>
										{/* <span>{Number(topic.aiDetectionScore).toFixed(0)}%</span> */}
									</div>
									{Number(topic.aiShare?.ai_generated) > 0 &&
										<div className="aiScoreContainer aiBorder">
											<span className="aiTag">AI Generated</span>
											<span>{Number(topic.aiShare.ai_generated * 100).toFixed(0)}%</span>
										</div>
									}
									{Number(topic.aiShare?.ai_assisted) > 0 &&
										<div className="aiScoreContainer aiBorder">
											<span className="aiTag">AI Assisted</span>
											<span>{Number(topic.aiShare.ai_assisted * 100).toFixed(0)}%</span>
										</div>
									}
									{Number(topic.aiShare?.human) > 0 &&
										<div className="aiScoreContainer humanBorder">
											<span className="humanTag">Human</span>
											<span>{Number(topic.aiShare.human * 100).toFixed(0)}%</span>
										</div>
									}
								</div>
								:
								topic.aiVerdict &&
								<div className="aiScoreContainer aiBorder">
									<span className="aiTag">AI</span>
									<span>{Number(topic.aiShare.ai_generated * 100).toFixed(0)}%</span>
								</div>
							}
						</div>
						<div className="topic-last">
							{topic.last_poster_username && (
								<>
									<Avatar template={topic.last_poster?.avatar_template} username={topic.last_poster_username} size={26} />
									<span>{topic.last_poster_username}</span>
								</>
							)}
						</div>
					</article>
				);
			})}
		</div>
	);
}
