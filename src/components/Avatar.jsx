export default function Avatar({ template, username, size = 36 }) {
	const src = template ? `https://discourse.threejs.org${template.replace("{size}", String(size))}` : `https://discourse.threejs.org/user_avatar/discourse.threejs.org/${encodeURIComponent(username || "user")}/${size}/1.png`;
	return (
		<img
			className="avatar"
			src={src}
			width={size}
			height={size}
			alt=""
			loading="lazy"
			onError={(event) => {
				event.currentTarget.style.visibility = "hidden";
			}}
		/>
	);
}
