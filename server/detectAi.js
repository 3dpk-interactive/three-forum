import { discourseGet } from "./discourse.js";
import { extractMarkdownFromPost } from "./extractMarkdownFromPost.js";

const local = 1
const apiEndpoint = local ? "http://localhost:8000" : "replaced with smaug ai detection"

const detectAI = async (text) => {

    try {

        const response = await fetch(`${apiEndpoint}/api/analyze`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ text: text })
        });

        if (!response.ok) {
            throw new Error(`AI detection failed: ${response.status}`);
        }

        return await response.json();

    } catch (error) {

        console.error("AI detection error:", error);

        return null;
    }
};

const testTopicsForAi = async (topics, backendData, updateState) => {

    for(const topic of topics){

        const topicId = `${topic.id}`

        if(!backendData[topicId]?.scannedForAi){

            const topicData = await discourseGet(`/t/${topicId}.json`)

            const originalPost = topicData.post_stream.posts[0]
            const originalPostId = `${originalPost.id}`

            const postMarkdown = await extractMarkdownFromPost(originalPost.cooked)
            const aiScoreData = postMarkdown.length ? await detectAI(postMarkdown) : null

            console.log(aiScoreData);

            if( aiScoreData ){
                backendData[topicId] = {
                    originalPostID: topicData.post_stream.posts[0].id,
                    scannedForAi: aiScoreData ? true : !postMarkdown.length ? true : false,
                    aiDetectionScore: aiScoreData ? ((aiScoreData.share.ai_assisted + aiScoreData.share.ai_generated) * 100).toFixed(2) : null,
                    aiVerdict: aiScoreData ? aiScoreData.verdict : null,
                    aiShare: aiScoreData ? aiScoreData.share : null,
                    posts:{}
                }

                updateState.backendNeedsUpdate = true
            }

            if(!backendData[topicId]?.posts[originalPostId]?.scannedForAi){

                if ( aiScoreData ){
                    
                    backendData[topicId].posts[originalPostId] = {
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
}

export { 
    detectAI,
    testTopicsForAi
}