import { Router } from "express";
import { discourseGet } from "../discourse.js";
import path from "path";
import fs from "fs/promises";
import { extractPlainTextFromPost } from "../extractPlainTextFromPost.js";
import { extractMarkdownFromPost } from "../extractMarkdownFromPost.js";
import { detectAI } from "../detectAi.js";

const router = Router();
const backendDataFile = path.join(process.cwd(), "aiDetectionScores.json");
let backendNeedsUpdate = false

function endpoint(path, pageParams, extraParams, pageNumber) {

	return async (_req, res, next) => {

		const page = pageNumber || Math.max(0, Number(_req.query.page) || 0);

        const requestedPerPage = Number(_req.query.per_page) || 40;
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
			const backendData = await readBackendData()

			// if(data.topic_list?.topics?.length ){
			// 	await testAPI(data)
			// }
			if(data.topic_list?.topics?.length){

				for(const topic of data.topic_list.topics){
					// console.log(topic.slug);

					// if(!backendData[topic.id]){
					// 	backendData[topic.id] = {
					// 		scannedForAi: false,
					// 		aiDetectionScore: 0,
					// 		aiVerdict: "",
					// 		posts:{}
					// 	}

					// 	backendNeedsUpdate = true
					// }

					if(!backendData[topic.id]?.scannedForAi){

						const topicData = await discourseGet(`/t/${topic.id}.json`)

						// backendData[topic.id].originalPostID = topicData.post_stream.posts[0].id

						// for(const post of topicData.post_stream.posts){
						// for(const [index, post] of topicData.post_stream.posts.entries()){
						const originalPost = topicData.post_stream.posts[0]

						const postMarkdown = await extractMarkdownFromPost(originalPost.cooked)
						const aiScoreData = postMarkdown.length ? await detectAI(postMarkdown) : null

						console.log(aiScoreData);

						if( aiScoreData ){
							backendData[topic.id] = {
								originalPostID: topicData.post_stream.posts[0].id,
								scannedForAi: aiScoreData ? true : !postMarkdown.length ? true : false,
								aiDetectionScore: aiScoreData ? ((aiScoreData.share.ai_assisted + aiScoreData.share.ai_generated) * 100).toFixed(2) : null,
								aiVerdict: aiScoreData ? aiScoreData.verdict : null,
								aiShare: aiScoreData ? aiScoreData.share : null,
								posts:{}
							}

							backendNeedsUpdate = true
						}

						if(!backendData[topic.id]?.posts[originalPost?.id]?.scannedForAi){

							// const postText = extractPlainTextFromPost(post.cooked)
							
							// console.log(postMarkdown);

							if ( aiScoreData ){
								
								backendData[topic.id].posts[originalPost.id] = {
									scannedForAi: aiScoreData ? true : !postMarkdown.length ? true : false,
									aiDetectionScore: aiScoreData ? ((aiScoreData.share.ai_assisted + aiScoreData.share.ai_generated) * 100).toFixed(2) : null,
									aiVerdict: aiScoreData ? aiScoreData.verdict : null,
									aiShare: aiScoreData ? aiScoreData.share : null
									// postText: postText,
									// postMarkdown: postMarkdown,
									// aiData: aiScoreData
								}

								backendNeedsUpdate = true
							}

						}
						// }

					}
				}

				if(backendNeedsUpdate){
					await writeBackendData(backendData)
					backendNeedsUpdate = false;

				}


	
				for(const topic of data.topic_list?.topics){

					if(backendData[topic.id]?.scannedForAi){

						topic.scannedForAi = backendData[topic.id].scannedForAi
						topic.aiDetectionScore = backendData[topic.id].aiDetectionScore
						topic.aiVerdict = backendData[topic.id].aiVerdict
						topic.aiShare = backendData[topic.id].aiShare
					}
				}
			}

			if(data.post_stream?.posts?.length){

				for(const [index, post] of data.post_stream.posts.entries()){

					if ( index === 0 ){

						if(!backendData[data.id]?.scannedForAi){

							const postMarkdown = await extractMarkdownFromPost(post.cooked)
							const aiScoreData = await detectAI(postMarkdown)

							if ( aiScoreData ){

								backendData[data.id] = {
									originalPostID: post.id,
									scannedForAi: aiScoreData ? true : !postMarkdown.length ? true : false,
									aiDetectionScore: aiScoreData ? ((aiScoreData.share.ai_assisted + aiScoreData.share.ai_generated) * 100).toFixed(2) : null,
									aiVerdict: aiScoreData ? aiScoreData.verdict : null,
									aiShare: aiScoreData ? aiScoreData.share : null,
									posts:{}
								}
	
								backendNeedsUpdate = true
							}
						}

					}
					else{

						if(!backendData[data.id]?.posts[post.id]?.scannedForAi){
	
							// const postText = extractPlainTextFromPost(post.cooked)
							const postMarkdown = await extractMarkdownFromPost(post.cooked)
							const aiScoreData = await detectAI(postMarkdown)
	
							console.log(aiScoreData);
							
							if ( aiScoreData ){

								backendData[data.id].posts[post.id] = {
									scannedForAi: aiScoreData ? true : !postMarkdown.length ? true : false,
									aiDetectionScore: aiScoreData ? ((aiScoreData.share.ai_assisted + aiScoreData.share.ai_generated) * 100).toFixed(2) : null,
									aiVerdict: aiScoreData ? aiScoreData.verdict : null,
									aiShare: aiScoreData ? aiScoreData.share : null
									// postText: postText,
									// postMarkdown: postMarkdown,
									// aiData: aiScoreData
								}
		
								backendNeedsUpdate = true
							}
						}
					}
				}

				if(backendNeedsUpdate){
					await writeBackendData(backendData)
					backendNeedsUpdate = false;

				}

				for(const post of data.post_stream?.posts){

					if(backendData[data.id]?.posts[post.id]?.scannedForAi){

						post.scannedForAi = backendData[data.id].posts[post.id].scannedForAi
						post.aiDetectionScore = backendData[data.id].posts[post.id].aiDetectionScore
						post.aiVerdict = backendData[data.id].posts[post.id].aiVerdict
						post.aiShare = backendData[data.id].posts[post.id].aiShare
					}
				}
			}

			res.json(data);
		} catch (error) {
			next(error);
		}
	};
}

const testAPI = async (data) => {

	const topic = data.topic_list?.topics[0]
	const topicData = await discourseGet(`/t/${topic.id}.json`)
	const post = topicData.post_stream.posts[0]

	const postMarkdown = await extractMarkdownFromPost(post.cooked)
	const aiScoreData = await detectAI(postMarkdown)

	topic.scannedForAi = aiScoreData ? true : false
	topic.aiDetectionScore = aiScoreData ? ((aiScoreData.share.ai_assisted + aiScoreData.share.ai_generated) * 100).toFixed(2) : null
	topic.aiVerdict = aiScoreData ? aiScoreData.verdict : null
	topic.aiShare = aiScoreData ? aiScoreData.share : null

}

const readBackendData = async () => {
	try {
		const data = await fs.readFile(backendDataFile, "utf-8");
		return JSON.parse(data);
	} catch {
		return null;
	}
}

const writeBackendData = async (data) => {
	await fs.writeFile(backendDataFile, JSON.stringify(data, null, 2));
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
