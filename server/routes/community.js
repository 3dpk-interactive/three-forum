import { Router } from "express";
import { discourseGet } from "../discourse.js";
import path from "path";
import fs from "fs/promises";
import { extractPlainTextFromPost } from "../extractPlainTextFromPost.js";
import { extractMarkdownFromPost } from "../extractMarkdownFromPost.js";
import { detectAI, testTopicsForAi } from "../detectAi.js";

const router = Router();
const backendDataFile = path.join(process.cwd(), "aiDetectionScores.json");
const updateState = {backendNeedsUpdate: false} 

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

				await testTopicsForAi( data.topic_list?.topics, backendData, updateState )

				if(updateState.backendNeedsUpdate){

					await writeBackendData(backendData)
					updateState.backendNeedsUpdate = false;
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

				const topicId = `${data.id}`
				
				for(const [index, post] of data.post_stream.posts.entries()){
					
					const postId = `${post.id}`

					if ( index === 0 ){						

						if(!backendData[topicId]?.scannedForAi){							

							const postMarkdown = await extractMarkdownFromPost(post.cooked)
							const aiScoreData = await detectAI(postMarkdown)

							if ( aiScoreData ){

								backendData[topicId] = {
									originalPostID: postId,
									scannedForAi: aiScoreData ? true : !postMarkdown.length ? true : false,
									aiDetectionScore: aiScoreData ? ((aiScoreData.share.ai_assisted + aiScoreData.share.ai_generated) * 100).toFixed(2) : null,
									aiVerdict: aiScoreData ? aiScoreData.verdict : null,
									aiShare: aiScoreData ? aiScoreData.share : null,
									posts:{}
								}

								backendData[topicId].posts[postId] = {
									scannedForAi: aiScoreData ? true : !postMarkdown.length ? true : false,
									aiDetectionScore: aiScoreData ? ((aiScoreData.share.ai_assisted + aiScoreData.share.ai_generated) * 100).toFixed(2) : null,
									aiVerdict: aiScoreData ? aiScoreData.verdict : null,
									aiShare: aiScoreData ? aiScoreData.share : null
									// postText: postText,
									// postMarkdown: postMarkdown,
									// aiData: aiScoreData
								}
	
								updateState.backendNeedsUpdate = true
							}
						}
					}
					else{

						if(!backendData[topicId]?.posts[postId]?.scannedForAi){
	
							// const postText = extractPlainTextFromPost(post.cooked)
							const postMarkdown = await extractMarkdownFromPost(post.cooked)
							const aiScoreData = await detectAI(postMarkdown)
	
							console.log(aiScoreData);
							
							if ( aiScoreData ){

								backendData[topicId].posts[postId] = {
									scannedForAi: aiScoreData ? true : !postMarkdown.length ? true : false,
									aiDetectionScore: aiScoreData ? ((aiScoreData.share.ai_assisted + aiScoreData.share.ai_generated) * 100).toFixed(2) : null,
									aiVerdict: aiScoreData ? aiScoreData.verdict : null,
									aiShare: aiScoreData ? aiScoreData.share : null
									// postText: postText,
									// postMarkdown: postMarkdown,
									// aiData: aiScoreData
								}
		
								updateState.backendNeedsUpdate = true
							}
						}
					}
				}

				if(updateState.backendNeedsUpdate){
					await writeBackendData(backendData)
					updateState.backendNeedsUpdate = false;

				}

				for(const post of data.post_stream?.posts){

					const postId = `${post.id}`

					if(backendData[topicId]?.posts[postId]?.scannedForAi){

						post.scannedForAi = backendData[topicId].posts[postId].scannedForAi
						post.aiDetectionScore = backendData[topicId].posts[postId].aiDetectionScore
						post.aiVerdict = backendData[topicId].posts[postId].aiVerdict
						post.aiShare = backendData[topicId].posts[postId].aiShare
					}
				}
			}

			if(data.topics?.length){

				await testTopicsForAi( data.topics, backendData, updateState )
				
				if(updateState.backendNeedsUpdate){

					await writeBackendData(backendData)
					updateState.backendNeedsUpdate = false;
				}

				for(const topic of data.topics){

					if(backendData[topic.id]?.scannedForAi){

						topic.scannedForAi = backendData[topic.id].scannedForAi
						topic.aiDetectionScore = backendData[topic.id].aiDetectionScore
						topic.aiVerdict = backendData[topic.id].aiVerdict
						topic.aiShare = backendData[topic.id].aiShare
					}
				}
			}

			if(data.posts?.length){

				console.log("sho");
				

				for(const [post] of data.posts.entries()){

					const topicId = `${post.topic_id}`
					const postId = `${post.id}`

					if(!backendData[topicId]?.scannedForAi){
						
						const topicData = await discourseGet(`/t/${topicId}.json`)
						console.log("topic linkk");
						
						console.log(`/t/${topicId}.json`);
						
						const postData = topicData.post_stream?.posts?.find(p=> `${p.id}` === `${postId}`)

						const postMarkdown = await extractMarkdownFromPost(postData.cooked)
						const aiScoreData = await detectAI(postMarkdown)

						if ( aiScoreData ){

							backendData[topicId] = {
								originalPostID: postId,
								scannedForAi: aiScoreData ? true : !postMarkdown.length ? true : false,
								aiDetectionScore: aiScoreData ? ((aiScoreData.share.ai_assisted + aiScoreData.share.ai_generated) * 100).toFixed(2) : null,
								aiVerdict: aiScoreData ? aiScoreData.verdict : null,
								aiShare: aiScoreData ? aiScoreData.share : null,
								posts:{}
							}

							backendData[topicId].posts[postId] = {
								scannedForAi: aiScoreData ? true : !postMarkdown.length ? true : false,
								aiDetectionScore: aiScoreData ? ((aiScoreData.share.ai_assisted + aiScoreData.share.ai_generated) * 100).toFixed(2) : null,
								aiVerdict: aiScoreData ? aiScoreData.verdict : null,
								aiShare: aiScoreData ? aiScoreData.share : null
								// postText: postText,
								// postMarkdown: postMarkdown,
								// aiData: aiScoreData
							}

							updateState.backendNeedsUpdate = true
						}
					}

					if(!backendData[topicId]?.posts[postId]?.scannedForAi){

						const topicData = await discourseGet(`/t/${topicId}.json`)
						const postData = topicData.post_stream?.posts?.find(p=> `${p.id}` === `${postId}`)

						// const postText = extractPlainTextFromPost(post.cooked)
						const postMarkdown = await extractMarkdownFromPost(postData.cooked)
						const aiScoreData = await detectAI(postMarkdown)
						
						if ( aiScoreData ){

							backendData[topicId].posts[postId] = {
								scannedForAi: aiScoreData ? true : !postMarkdown.length ? true : false,
								aiDetectionScore: aiScoreData ? ((aiScoreData.share.ai_assisted + aiScoreData.share.ai_generated) * 100).toFixed(2) : null,
								aiVerdict: aiScoreData ? aiScoreData.verdict : null,
								aiShare: aiScoreData ? aiScoreData.share : null
								// postText: postText,
								// postMarkdown: postMarkdown,
								// aiData: aiScoreData
							}
	
							updateState.backendNeedsUpdate = true
						}
					}
				}

				if(updateState.backendNeedsUpdate){
					await writeBackendData(backendData)
					updateState.backendNeedsUpdate = false;

				}

				for(const post of data.posts){

					const topicId = `${post.topic_id}`
					const postId = `${post.id}`

					if(backendData[topicId]?.posts[postId]?.scannedForAi){

						post.scannedForAi = backendData[topicId].posts[postId].scannedForAi
						post.aiDetectionScore = backendData[topicId].posts[postId].aiDetectionScore
						post.aiVerdict = backendData[topicId].posts[postId].aiVerdict
						post.aiShare = backendData[topicId].posts[postId].aiShare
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
