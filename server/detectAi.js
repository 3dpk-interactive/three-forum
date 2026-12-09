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

const testTopicsForAi = async (topics) => {

}

export { 
    detectAI,
    testTopicsForAi
}