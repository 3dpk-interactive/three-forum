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

const getAiDetectionApiHealth = async () => {

    try {

        const response = await fetch(`${apiEndpoint}/health`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
        });

        if (!response.ok) {
            throw new Error(`AI detection failed: ${response.status}`);
        }

        return await response.json();

    } catch (error) {

        console.error("AI detection error:", error);

        return null;

    }
}

// curl -s -X POST http://localhost:8000/api/analyze -H "Content-Type: application/json" -d '{"text": "In the past, I have released small demos of the game engine I’ve been working on:\n\nParticle engine Showcase \n\n> Update: The particle engine along with other tech for Might is Right has been open-sourced under MIT as meep game engine. Hey guys, I have implemented a particle engine for my game, and I thought I’d provide a slightly better look at it’s technical detail for those who might be interested. \\[image\\] Here’s a link to live demo. Demo controls: Left Mouse button - drag to change angle Right Mouse button - drag to pan Mouse wheel - zoom Since I wrote the engine myself for my own game, it’s co… \n\nCamera Shake or \"Much Damage, Such WoW\" Showcase \n\n> I was watching a GDC talk about camera shake and figured it would be a fun thing to implement the camera shake. Enjoy \\[image\\] \\[image\\] \n\nFog of War for games Resources \n\n> Not too long ago, I ran into a challenge of implementing Fog of War system for my game, so I wrote an article on how to implement it in Three.js \\[image\\] Hopefully some of you might find this useful. Questions and comments are welcome. \n\nand a few others. I have been working on this engine for maybe 6 years. It’s an ECS (Entity Component System) engine, which makes it quite different from most of the engines on the market that follow composition paradigm instead. That doesn’t mean those engines are bad though, just different.\n\nI have used this engine to build my game “Might is Right”, so I am confident that this is not a “toy” engine that can demonstrate a thing or two but crumbles in real world. It’s been battle tested, so to speak.\n\nThere are some over-polished parts of the engine, some parts are quite raw, documentation is mostly in code at the moment. There are some 400 tests or so.\n\nThe main things that this engine has an advantage over other JS engines are:\n\n* threading system\n* compact binary serialization\n* soft particles\n* trails\n* robust scene abstraction, to package your game in self-contained logical chunks\n* engine for massive terrain\n* AI library with MCTS, problem optimization, A\\* and Behavior trees\n\nthere’s a ton more in there, of course, but these are things that I haven’t seen elsewhere in JS engines.\n\nWhy is this being posted here on three.js? Well, the engine has a tight integration with three.js"}'

// curl -s -X POST http://localhost:8000/api/analyze -H "Content-Type: application/json" -d '{"text": "Artificial intelligence has fundamentally transformed the landscape of modern education, offering unprecedented opportunities for personalized learning. Moreover, it is important to note that these tools foster critical thinking and collaboration among students."}'

// const SLOPTOTAL_URL = "https://api.sloptotal.com";

// const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// const getJSON = async response => {
//     const text = await response.text();

//     try {
//         return text ? JSON.parse(text) : {};
//     } catch {
//         throw new Error(`Invalid API response: ${text}`);
//     }
// };

// const getRetryDelay = (response, data, attempt = 0) => {

//     const retryAfter =
//         data?.retry_after ??
//         data?.retryAfter ??
//         response.headers.get("Retry-After");

//     if (retryAfter !== null && retryAfter !== undefined) {

//         const seconds = Number(retryAfter);

//         console.log(seconds);
        

//         if (Number.isFinite(seconds)) {
//             return Math.max(1000, seconds * 1000);
//         }

//         const date = Date.parse(retryAfter);

//         if (!Number.isNaN(date)) {
//             return Math.max(1000, date - Date.now());
//         }
//     }

//     // Fallback exponential backoff with jitter
//     return Math.min(1000 * (2 ** attempt) + Math.random() * 1000, 60000);
// };


// const detectAI = async (text) => {

//     if (!text || text.length < 50) {
//         throw new Error("Text must contain at least 50 characters.");
//     }

//     const maxRetries = 5;
//     const maxPollTime = 180000;

//     // Submit the initial request
//     for (let attempt = 0; attempt <= maxRetries; attempt++) {

//         let response;

//         try {

//             response = await fetch(
//                 `${SLOPTOTAL_URL}/api/quick-score`,
//                 {
//                     method: "POST",
//                     headers: {
//                         "Content-Type": "application/json"
//                     },
//                     body: JSON.stringify({ text })
//                 }
//             );

//         } catch (error) {

//             if (attempt === maxRetries) throw error;

//             await sleep(getRetryDelay(null, {}, attempt));
//             continue;
//         }

//         const data = await getJSON(response);

//         // Successfully processed
//         if (response.status === 200) {
//             return data;
//         }

//         // Request accepted into processing queue
//         if (response.status === 202) {

//             const ticketId =
//                 data.ticket_id ??
//                 data.ticket ??
//                 data.id;

//             if (!ticketId) {
//                 throw new Error(
//                     `202 response did not contain a ticket ID: ${JSON.stringify(data)}`
//                 );
//             }

//             const startTime = Date.now();

//             // Poll the existing ticket
//             while (Date.now() - startTime < maxPollTime) {

//                 await sleep(1500);

//                 const ticketResponse = await fetch(
//                     `${SLOPTOTAL_URL}/api/queue/ticket/${encodeURIComponent(ticketId)}`
//                 );

//                 const ticketData = await getJSON(ticketResponse);

//                 // Report ready
//                 if (ticketResponse.status === 200) {
//                     return ticketData;
//                 }

//                 // Still processing
//                 if (ticketResponse.status === 202) {
//                     continue;
//                 }

//                 // Queue polling was temporarily rate limited
//                 if (ticketResponse.status === 429) {
//                     await sleep(getRetryDelay(ticketResponse, ticketData));
//                     continue;
//                 }

//                 throw new Error(
//                     `Ticket polling failed (${ticketResponse.status}): ${JSON.stringify(ticketData)}`
//                 );
//             }

//             throw new Error(`AI detection timed out. Ticket: ${ticketId}`);
//         }

//         // Queue full: wait and resubmit
//         if (response.status === 429) {

//             if (attempt === maxRetries) {
//                 throw new Error(
//                     `SlopTotal queue remains full after ${maxRetries} retries: ${JSON.stringify(data)}`
//                 );
//             }

//             const delay = getRetryDelay(response, data, attempt);

//             console.warn(
//                 `SlopTotal queue full. Retrying in ${(delay / 1000).toFixed(1)} seconds.`
//             );

//             await sleep(delay);
//             continue;
//         }

//         throw new Error(
//             `AI detection failed (${response.status}): ${JSON.stringify(data)}`
//         );
//     }
// };


// Example
// try {

//     const result = await detectAI("Your text to analyse goes here...");

//     console.log("AI detection result:", result);

// } catch (error) {

//     console.error("AI detection error:", error.message);

// }


export { detectAI }


// const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// const detectAI = async (text, maxRetries = 5) => {

//     if (!text || text.length < 50) {
//         throw new Error("Text must contain at least 50 characters.");
//     }

//     for (let attempt = 0; attempt <= maxRetries; attempt++) {

//         const response = await fetch(
//             "https://api.sloptotal.com/api/quick-score",
//             {
//                 method: "POST",
//                 headers: {
//                     "Content-Type": "application/json"
//                 },
//                 body: JSON.stringify({ text })
//             }
//         );

//         const data = await response.json().catch(() => ({}));

//         // Successful response
//         if (response.ok) {
//             return data;
//         }

//         // Queue full / rate limited
//         if (response.status === 429) {

//             if (attempt === maxRetries) {
//                 throw new Error("SlopTotal API remained unavailable after retries.");
//             }

//             const retryAfterHeader = response.headers.get("Retry-After");

//             const retryAfterBody = Number(data.retry_after);

//             const retryAfterHeaderValue = Number(retryAfterHeader);

//             const retryAfter = retryAfterHeader
//                 ? (Number.isFinite(retryAfterHeaderValue)
//                     ? retryAfterHeaderValue * 1000
//                     : Math.max(0, Date.parse(retryAfterHeader) - Date.now()))
//                 : 0;

//             const exponentialBackoff = Math.min(
//                 1000 * Math.pow(2, attempt),
//                 30000
//             );

//             const delay = Math.max(
//                 retryAfter,
//                 Number.isFinite(retryAfterBody) && retryAfterBody > 0
//                     ? retryAfterBody * 1000
//                     : 0,
//                 exponentialBackoff
//             ) + Math.random() * 1000;

//             console.log(
//                 `SlopTotal busy. Retry ${attempt + 1}/${maxRetries} in ${(delay / 1000).toFixed(1)} seconds`
//             );

//             await sleep(delay);
//             continue;
//         }

//         throw new Error(
//             `SlopTotal API Error (${response.status}): ${JSON.stringify(data)}`
//         );
//     }
// };


// export { detectAI }