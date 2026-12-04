import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { api } from "./services/api.js";
import Layout from "./components/Layout.jsx";
import TopicPage from "./pages/TopicPage.jsx";
import { LatestPage, TopPage, CategoryPage, SearchPage, TagsPage } from "./pages/ForumPages.jsx";

function ForumApp() {
	const [categories, setCategories] = useState([]);
	useEffect(() => {
		const controller = new AbortController();
		api.categories(controller.signal)
			.then((data) => setCategories(data.category_list?.categories || []))
			.catch((error) => console.error("Could not load categories", error));
		return () => controller.abort();
	}, []);

	return (
		<Routes>
			<Route element={<Layout categories={categories} />}>
				<Route index element={<LatestPage categories={categories} />} />
				<Route path="top" element={<TopPage categories={categories} />} />
				<Route path="c/:slug/:id" element={<CategoryPage categories={categories} />} />
				<Route path="t/:slug/:id" element={<TopicPage />} />
				<Route path="search" element={<SearchPage categories={categories} />} />
				<Route path="tags" element={<TagsPage />} />
				<Route path="*" element={<LatestPage categories={categories} />} />
			</Route>
		</Routes>
	);
}
export default function App() {
	return (
		<BrowserRouter>
			<ForumApp />
		</BrowserRouter>
	);
}
