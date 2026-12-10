import { Router } from "express";
import { discourseGet } from "../discourse.js";
import path from "node:path";
import fs from "node:fs/promises";
import {
    testTopicsForAi,
    processPostsForAi,
    applyTopicAiData,
    applyPostAiData
} from "../detectAi.js";

const router = Router();
const backendDataFile = path.join(process.cwd(), "aiDetectionScores.json");
let backendQueue = Promise.resolve();

async function readBackendData() {
    try {
        const data = await fs.readFile(backendDataFile, "utf8");
        const parsed = JSON.parse(data);
        return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch (error) {
        if (error.code !== "ENOENT") console.error("Could not read AI score cache:", error);
        return {};
    }
}

async function writeBackendData(data) {
    const temporaryFile = `${backendDataFile}.tmp`;
    await fs.writeFile(temporaryFile, JSON.stringify(data, null, 2));
    await fs.rename(temporaryFile, backendDataFile);
}

// Serialise read/score/write cycles so simultaneous pagination requests cannot overwrite scores.
function withBackendData(work) {
    const operation = backendQueue.then(async () => {
        const backendData = await readBackendData();
        const updateState = { backendNeedsUpdate: false };
        const result = await work(backendData, updateState);
        if (updateState.backendNeedsUpdate) await writeBackendData(backendData);
        return result;
    });
    backendQueue = operation.catch((error) => console.error("AI score persistence failed:", error));
    return operation;
}

function pageEndpoint(pathname, extraParams = "") {
    return async (req, res, next) => {
        try {
            const page = Math.max(0, Number.parseInt(req.query.page ?? "0", 10) || 0);
            const requested = Number.parseInt(req.query.per_page ?? "40", 10) || 100;
            const perPage = Math.min(100, Math.max(1, requested));
            const params = new URLSearchParams({
                no_definitions: "true",
                page: String(page),
                per_page: String(perPage)
            });
            if (extraParams) {
                for (const [key, value] of new URLSearchParams(extraParams)) params.set(key, value);
            }
            const data = await discourseGet(`${pathname}?${params.toString()}`);
            await withBackendData(async (backendData, updateState) => {
                const topics = data.topic_list?.topics || data.topics || [];
                if (topics.length) {
                    await testTopicsForAi(topics, backendData, updateState);
                    applyTopicAiData(topics, backendData);
                }
                if (data.posts?.length) {
                    // Search results can contain individual posts. Score the returned post bodies when available.
                    const byTopic = new Map();
                    for (const post of data.posts) {
                        const key = String(post.topic_id);
                        if (!byTopic.has(key)) byTopic.set(key, []);
                        if (post.cooked) byTopic.get(key).push(post);
                    }
                    for (const [topicId, posts] of byTopic) {
                        await processPostsForAi(topicId, posts, backendData, updateState);
                        applyPostAiData(topicId, posts, backendData);
                    }
                }
            });
            res.set("Cache-Control", "public, max-age=10, stale-while-revalidate=20");
            res.json(data);
        } catch (error) {
            next(error);
        }
    };
}

router.get("/site", async (_req, res, next) => {
    try { res.json(await discourseGet("/site.json")); } catch (error) { next(error); }
});
router.get("/categories", async (_req, res, next) => {
    try { res.json(await discourseGet("/categories.json")); } catch (error) { next(error); }
});
router.get("/latest", pageEndpoint("/latest.json"));
router.get("/top", (req, res, next) => {
    const allowed = new Set(["daily", "weekly", "monthly", "quarterly", "yearly", "all"]);
    const period = allowed.has(String(req.query.period || "all")) ? String(req.query.period || "all") : "all";
    pageEndpoint("/top.json", `period=${encodeURIComponent(period)}`)(req, res, next);
});
router.get("/tags", async (_req, res, next) => {
    try { res.json(await discourseGet("/tags.json")); } catch (error) { next(error); }
});
router.get("/topic/:id", (req, res, next) => {
    if (!/^\d+$/.test(req.params.id)) return res.status(400).json({ error: "Invalid topic id" });
    (async () => {
        const data = await discourseGet(`/t/${req.params.id}.json`);
        await withBackendData(async (backendData, updateState) => {
            const posts = data.post_stream?.posts || [];
            await processPostsForAi(req.params.id, posts, backendData, updateState);
            const topicRecord = backendData[String(req.params.id)];
            if (topicRecord) {
                data.aiDetectionScore = topicRecord.aiDetectionScore;
                data.aiVerdict = topicRecord.aiVerdict;
                data.aiShare = topicRecord.aiShare;
            }
            applyPostAiData(req.params.id, posts, backendData);
        });
        res.json(data);
    })().catch(next);
});

router.get("/topic/:id/posts", (req, res, next) => {
    if (!/^\d+$/.test(req.params.id)) return res.status(400).json({ error: "Invalid topic id" });
    (async () => {
        const rawIds = req.query["post_ids[]"] ?? req.query.post_ids ?? [];
        const postIds = (Array.isArray(rawIds) ? rawIds : [rawIds])
            .map((id) => String(id)).filter((id) => /^\d+$/.test(id)).slice(0, 50);
        if (!postIds.length) return res.status(400).json({ error: "At least one valid post_ids[] value is required" });
        const params = new URLSearchParams();
        for (const id of postIds) params.append("post_ids[]", id);
        const data = await discourseGet(`/t/${req.params.id}/posts.json?${params.toString()}`);
        const posts = data.post_stream?.posts || data.posts || [];
        await withBackendData(async (backendData, updateState) => {
            await processPostsForAi(req.params.id, posts, backendData, updateState);
            applyPostAiData(req.params.id, posts, backendData);
        });
        res.json({ posts });
    })().catch(next);
});

router.get("/category/:slug/:id", (req, res, next) => {
    if (!/^\d+$/.test(req.params.id) || !/^[a-z0-9-]+$/i.test(req.params.slug)) return res.status(400).json({ error: "Invalid category" });
    pageEndpoint(`/c/${req.params.slug}/${req.params.id}.json`)(req, res, next);
});
router.get("/search", (req, res, next) => {
    const q = String(req.query.q || "").trim().slice(0, 180);
    if (!q) return res.status(400).json({ error: "Search query is required" });
    const page = Math.max(0, Math.min(100, Number.parseInt(req.query.page || "0", 10) || 0));
    pageEndpoint("/search.json", `q=${encodeURIComponent(q)}`)({ ...req, query: { ...req.query, page } }, res, next);
});

// Deliberately no POST, PUT, PATCH or DELETE routes: this mirror is read-only.
export default router;
