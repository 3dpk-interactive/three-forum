const API = "/api/community";

async function request(path, signal) {
  const response = await fetch(`${API}${path}`, {
    headers: { Accept: "application/json" },
    signal
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || `Request failed (${response.status})`);
  }
  const result = await response.json();
  console.log(result);
  
  return result
}

export const api = {
  site: (signal) => request("/site", signal),
  categories: (signal) => request("/categories", signal),
  latest: (page = 0, perPage = 40, signal) => request(`/latest?page=${page}&per_page=${perPage}`, signal),
  topicPosts: (id, postIds, signal) => request(`/topic/${encodeURIComponent(id)}/posts?${postIds.map((postId) => `post_ids[]=${encodeURIComponent(postId)}`).join("&")}`, signal),
  top: (period = "all", signal) => request(`/top?period=${encodeURIComponent(period)}`, signal),
  topic: (id, signal) => request(`/topic/${encodeURIComponent(id)}`, signal),
  category: (slug, id, signal) => request(`/category/${encodeURIComponent(slug)}/${encodeURIComponent(id)}`, signal),
  search: (query, page = 1, signal) => request(`/search?q=${encodeURIComponent(query)}&page=${page}`, signal),
  tags: (signal) => request("/tags", signal)
};
