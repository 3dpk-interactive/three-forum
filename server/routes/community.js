import { Router } from "express";
import { discourseGet } from "../discourse.js";

const router = Router();

function endpoint(path, pageParams, extraParams, pageNumber) {

	return async (_req, res, next) => {

		const page = pageNumber || Math.max(0, Number(_req.query.page) || 0);

        const requestedPerPage = Number(_req.query.per_page) || 100;
        const perPage = Math.min(100, Math.max(1, requestedPerPage));

        const params = new URLSearchParams({
            no_definitions: "true",
            page: String(page),
            per_page: String(perPage)
        });

		const p = pageParams ? `?${params.toString()}${extraParams ? `&${extraParams}` : ""}` : extraParams ? `?${extraParams}` : ""

		console.log(p);
		
		try {
			res.set("Cache-Control", "public, max-age=20, stale-while-revalidate=40");
			const data = await discourseGet(`${path}${p}`)

			// switch(path){
			// 	case "/site":
			// 	case "/latest":
			// 	case "/top":
			// 	case "/search":
			// 		break;

			// 	case "/categories":
			// 	case "/tags":
			// 		break;
				
			// 	default:
			// 		break;
			// }

			if(data.topic_list?.topics?.length ){

				for(const topic of data.topic_list.topics){
					console.log(topic.slug);
					
				}
			}

			res.json(data);
		} catch (error) {
			next(error);
		}
	};
}



router.get("/site", endpoint("/site.json", true));

router.get("/categories", endpoint("/categories.json"));

router.get("/latest", endpoint("/latest.json", true));

router.get("/top", (req, res, next) => {

	const allowed = new Set(["daily", "weekly", "monthly", "quarterly", "yearly", "all"]);
	const period = allowed.has(String(req.query.period || "all")) ? String(req.query.period || "all") : "all";

	endpoint(`/top.json`, true, `period=${encodeURIComponent(period)}`)(req, res, next);
	// endpoint(`/top.json`, [{key: "period", value: period}])(req, res, next);
});

router.get("/tags", endpoint("/tags.json"));

router.get("/topic/:id", (req, res, next) => {

	if (!/^\d+$/.test(req.params.id)) return res.status(400).json({ error: "Invalid topic id" });

	endpoint(`/t/${req.params.id}.json`)(req, res, next);
});

router.get("/category/:slug/:id", (req, res, next) => {

	if (!/^\d+$/.test(req.params.id) || !/^[a-z0-9-]+$/i.test(req.params.slug)) {
		return res.status(400).json({ error: "Invalid category" });
	}

	endpoint(`/c/${req.params.slug}/${req.params.id}.json`, true)(req, res, next);
});

router.get("/search", (req, res, next) => {

	const q = String(req.query.q || "")
		.trim()
		.slice(0, 180);
	const page = Math.max(1, Math.min(100, Number.parseInt(req.query.page || "1", 10) || 1));
	if (!q) return res.status(400).json({ error: "Search query is required" });

	endpoint(`/search.json`, true, `q=${encodeURIComponent(q)}`, page)(req, res, next);
});

// Deliberately no POST, PUT, PATCH or DELETE routes: this mirror is read-only.
export default router;
