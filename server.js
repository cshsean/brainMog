const express = require('express');
const Anthropic = require('@anthropic-ai/sdk');
const path = require('path');
const cors = require('cors');
require('dotenv').config();
console.log('API Key loaded:', process.env.ANTHROPIC_API_KEY ? '✅ yes' : '❌ no');

const app = express();

const allowedOrigins = [
    'http://127.0.0.1:5500', 
    'http://localhost:5500', 
    'http://127.0.0.1:6767',
    'http://localhost:6767'
];

app.use(cors({
    origin: function(origin, callback) {
        // Allow local development origins or no-origin requests
        if (!origin || allowedOrigins.includes(origin) || origin.startsWith('http://localhost')) {
            return callback(null, true);
        }
        return callback(new Error('CORS blocked'), false);
    },
    credentials: true
}));

app.use(express.json());

// Models: Ensure these are valid. 
const CHAT_MODEL = "claude-haiku-4-5"; 

const anthropic = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
});

// Middleware to serve static files
// 1. Pictures folder (for your brainrot images)
app.use('/pictures', express.static(path.join(__dirname, 'pictures')));

// 2. Public folder (for style.css and script.js)

// 3. Views folder (for index.html, etc.)
app.use(express.static(path.join(__dirname, 'views')));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.static(path.join(__dirname, 'views')));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'index.html'));
});

// 1. CHAT API
app.post('/api/chat', async (req, res) => {
    try {
        const { messages } = req.body;
        const response = await anthropic.messages.create({
            model: CHAT_MODEL,
            max_tokens: 1024,
            messages: messages,
        });
        res.json({ content: response.content[0].text });
    } catch (error) {
        console.error("Chat Error:", error.message);
        res.status(500).json({ error: error.message });
    }
});

// 2. QUIZ GENERATION API
app.post('/api/generate-quiz', async (req, res) => {
    try {
        const { history } = req.body;
        
        const systemPrompt = `You are a "Proof of Brain" teacher. 
        Your task: Generate ONE standalone, challenging multiple-choice question based on the concepts discussed.
        
        STRICT RULES:
        1. NO META-QUESTIONS: Do not ask "What was my third response?" or "What did you ask earlier?".
        2. STANDALONE: The question must be answerable by someone who understands the SUBJECT, even if they didn't read the chat log. Even if that someone is not familiar with that field of SUBJECT, they will still be able to answer based on the conversation.
        3. CONCEPTUAL: Focus on the "Why" and "How" of the topic discussed (e.g., if discussing math, ask about the property used, not the result of 1+1).

        GUIDELINES:
        1. For comparisons (Pros/Cons, Benefits/Risks), ALWAYS use Markdown tables.
        2. Use clear Step-by-Step headings for coding tutorials.
        3. Use bold text for key terminology.
        
        Return ONLY valid JSON: 
        {"question": "...", "options": ["...", "...", "...", "..."], "answerIndex": 0}`;

        const response = await anthropic.messages.create({
            model: CHAT_MODEL,
            max_tokens: 500,
            system: systemPrompt,
            messages: [
                ...history,
                { role: "user", content: "Generate the quiz now. Focus on the core logic discussed." }
            ]
        });

        const rawText = response.content[0].text;
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        
        if (!jsonMatch) throw new Error("No JSON found");

        const quizData = JSON.parse(jsonMatch[0]);
        res.json(quizData);

    } catch (error) {
        console.error("Quiz Generation Error:", error);
        // We return a specific error code so the frontend knows to "undo" the count
        res.status(422).json({ error: "Safety trigger or invalid content", code: "CONTENT_UNLEARNABLE" });
    }
});

const PORT = 6767;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`✅ PoB Proxy running on port ${PORT}`);
});