import { discourseGet } from "./discourse.js";
import { extractMarkdownFromPost } from "./extractMarkdownFromPost.js";

const local = process.env.AI_DETECTOR_LOCAL !== "false";
const apiEndpoint = local
    ? (process.env.AI_DETECTOR_LOCAL_URL || "http://localhost:8000")
    : (process.env.AI_DETECTOR_PRODUCTION_URL || "replaced-with-smaug-ai-detection");

export const detectAI = async (text) => {
    if (!text?.trim()) return null;
    try {
        const response = await fetch(`${apiEndpoint}/api/analyze`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text })
        });
        if (!response.ok) throw new Error(`AI detection failed: ${response.status}`);
        return await response.json();
    } catch (error) {
        console.error("AI detection error:", error);
        return null;
    }
};

function scoreFields(result) {
    const share = result?.share || {};
    const score = (Number(share.ai_assisted) || 0) + (Number(share.ai_generated) || 0);
    return {
        scannedForAi: true,
        aiDetectionScore: (score * 100).toFixed(2),
        aiVerdict: result?.verdict || null,
        aiShare: share
    };
}

export async function processPostsForAi(topicId, posts, backendData, updateState = { backendNeedsUpdate: false }) {
    const id = String(topicId);
    backendData[id] ||= {
        originalPostID: null,
        scannedForAi: false,
        aiDetectionScore: null,
        aiVerdict: null,
        aiShare: null,
        posts: {}
    };
    const topicRecord = backendData[id];
    topicRecord.posts ||= {};

    for (const post of posts || []) {
        const postId = String(post.id);
        const isOriginal = post.post_number === 1 || postId === String(topicRecord.originalPostID);
        if (topicRecord.posts[postId]?.scannedForAi) continue;

        const markdown = await extractMarkdownFromPost(post.cooked || "");
        let fields;
        if (!markdown.length) {
            fields = { scannedForAi: true, aiDetectionScore: null, aiVerdict: null, aiShare: null };
        } else {
            const result = await detectAI(markdown);
            if (!result) continue; // Keep failed detector calls eligible for retry.
            fields = scoreFields(result);
        }

        topicRecord.posts[postId] = fields;
        if (isOriginal || !topicRecord.originalPostID) {
            topicRecord.originalPostID = postId;
            Object.assign(topicRecord, fields);
        }
        updateState.backendNeedsUpdate = true;
    }
    return topicRecord;
}

export async function testTopicsForAi(topics, backendData, updateState = { backendNeedsUpdate: false }) {
    for (const topic of topics || []) {
        const topicId = String(topic.id);
        const record = backendData[topicId];
        if (record?.scannedForAi) continue;

        try {
            const topicData = await discourseGet(`/t/${topicId}.json`);
            const originalPost = topicData.post_stream?.posts?.[0];
            if (!originalPost) continue;
            await processPostsForAi(topicId, [originalPost], backendData, updateState);
        } catch (error) {
            console.error(`Could not scan original post for topic ${topicId}:`, error.message);
        }
    }
    return backendData;
}

export function applyTopicAiData(topics, backendData) {
    for (const topic of topics || []) {
        const record = backendData[String(topic.id)];
        if (!record) continue;
        topic.scannedForAi = record.scannedForAi;
        topic.aiDetectionScore = record.aiDetectionScore;
        topic.aiVerdict = record.aiVerdict;
        topic.aiShare = record.aiShare;
    }
    return topics;
}

export function applyPostAiData(topicId, posts, backendData) {
    const record = backendData[String(topicId)];
    for (const post of posts || []) {
        const score = record?.posts?.[String(post.id)];
        if (!score) continue;
        Object.assign(post, score);
    }
    return posts;
}
