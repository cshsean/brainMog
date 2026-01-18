const chatWindow = document.getElementById('chat-window');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');
const brainScoreEl = document.getElementById('brainScore');
const brainBar = document.getElementById('brainBar');
const quizCountdownEl = document.getElementById('quizCountdown');

const API_BASE = window.location.origin; // <-- match your server

const SEND_ICON = `<svg xmlns="http://www.w3.org/2000/svg" class="send-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 10l7-7m0 0l7 7m-7-7v18" /></svg>`;

const LOCK_ICON = `<svg xmlns="http://www.w3.org/2000/svg" class="send-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>`;

const messages = []; 

const THINKING_PHRASES = [
    "Analyzing context...",
    "Dr Mog is thinking...",
    "Generating big brain response...",
    "Consulting the lore..."
];

// Match the path format of your images (pictures/...)
// If your folder structure is: audio/mason67.mp3 (same level as pictures/)
const masonAudio = new Audio('audio/mason67.mp3');
masonAudio.preload = 'metadata';

// Debug log
console.log("🔍 Audio path:", masonAudio.src);

// --- STATE MANAGEMENT ---
let messageCounter = 0;
let isLocked = false;
let brainScore = 50; // Default 67/100
let wrongAttempts = 0; // Tracks mistakes per quiz session
let quiz_threshold = 3;
let masonTimer = null;
let audioUnlocked = false;

function unlockAudio() {
    if (audioUnlocked) return;
    
    // Load the audio first
    masonAudio.load();
    
    masonAudio.play().then(() => {
        masonAudio.pause();
        masonAudio.currentTime = 0;
        audioUnlocked = true;
        console.log("✅ Audio unlocked successfully");
    }).catch(e => {
        console.log("⚠️ Audio unlock attempt (this is normal on first load):", e.message);
    });
}

// Wait for user interaction before trying to unlock
window.addEventListener('load', () => {
    document.addEventListener('click', unlockAudio, { once: true });
    document.addEventListener('keydown', unlockAudio, { once: true });
});

function preloadImages() {
    const images = [
        "./pictures/udin.jpg",
        "./pictures/sahur.jpg",
        "./pictures/patapim.jpeg",
        "./pictures/frulla.jpeg",
        "./pictures/assassino.png",
        "./pictures/mason67.jpg",
    ];
    images.forEach(src => {
        const img = new Image();
        img.src = src;
    });
}

async function loadModals() {
    const quizResponse = await fetch('quiz-modal.html');
    const warningResponse = await fetch('warning-modal.html');
    
    const quizHtml = await quizResponse.text();
    const warningHtml = await warningResponse.text();
    
    document.body.insertAdjacentHTML('beforeend', quizHtml);
    document.body.insertAdjacentHTML('beforeend', warningHtml);
    
    // Initialize UI on load - but don't update brain UI yet (it will call audio)
    updateQuizCountdown();
    preloadImages();
    
    // Wait a bit before updating brain UI (after user has had chance to interact)
    setTimeout(() => {
        updateBrainUI();
    }, 500);
}

window.onload = loadModals;

// 1. Brain Score UI Updater
function updateBrainUI() {
    // Re-select elements inside the function to ensure they aren't null
    const brainScoreEl = document.getElementById('brainScore');
    const brainBar = document.getElementById('brainBar');
    const brainRankImg = document.getElementById('brainRankImg');
    const brainTagline = document.getElementById('brainTagline');

    // Safety check: If elements aren't on the page yet, exit to prevent console errors
    if (!brainScoreEl || !brainBar || !brainRankImg || !brainTagline) {
        console.warn("PoB System: UI Elements not found yet.");
        return;
    }

    // Update Progress Bar & Text
    brainScoreEl.innerText = brainScore;
    brainBar.style.width = `${brainScore}%`;

    // Determine Rank Data
    let rankData = { img: "", tag: "" };

    // MASON 67 EASTER EGG
    if (brainScore === 67) {
        rankData.img = "pictures/mason67.jpg";
        rankData.tag = "✨ 67% BRAIN. 100% AURA. ✨";
        
        if (!document.body.classList.contains('aura-shake-continuous')) {
            document.body.classList.add('aura-shake-continuous', 'mason-glow');

            // Only try to play if audio is unlocked AND file was found
            console.log("🎵 Attempting Mason 67 audio. Unlocked:", audioUnlocked);
            
            if (!audioUnlocked) {
                console.warn("⚠️ Audio not unlocked - click anywhere on page first!");
                // Try to unlock now
                unlockAudio();
            }

            // Try to play the audio
            masonAudio.currentTime = 0;
            masonAudio.volume = 1.0;
            
            masonAudio.play()
                .then(() => {
                    console.log("🎵 MASON 67 AUDIO IS PLAYING!");
                })
                .catch(error => {
                    console.error("❌ Audio play failed:", error.name, "-", error.message);
                    console.log("💡 Make sure:");
                    console.log("   1. The file 'audio/mason67.mp3' exists");
                    console.log("   2. You've clicked anywhere on the page first");
                    console.log("   3. Browser audio isn't muted");
                });

            clearTimeout(masonTimer);
            masonTimer = setTimeout(() => {
                stopMasonChaos();
            }, 402000); // 6.7 minutes
        }
    }
    else if (brainScore < 20) {
        stopMasonChaos();
        rankData.img = "pictures/udin.jpg";
        rankData.tag = `"Bro is odin-din-DONE!"`;
    } 
    else if (brainScore >= 20 && brainScore < 40) {
        stopMasonChaos();
        rankData.img = "pictures/sahur.jpg";
        rankData.tag = `"Ta Ta Ta... Take the L Sahur."`;
    } 
    else if (brainScore >= 40 && brainScore < 60) {
        stopMasonChaos();
        rankData.img = "pictures/patapim.jpeg";
        rankData.tag = `"Brr Brr? Bro is Cold but Pata-mid"`;
    } 
    else if (brainScore >= 60 && brainScore < 80) {
        stopMasonChaos();
        rankData.img = "pictures/frulla.jpeg";
        rankData.tag = `"Frulli? More like Fully optimized Frulla."`;
    } 
    else {
        stopMasonChaos();
        rankData.img = "pictures/assassino.png";
        rankData.tag = `"Cappu-clean-o! You're Assassinating these quizzes, no cap."`;
    }

    // Update Image (only if changed to prevent flickering)
    if (brainRankImg.getAttribute('src') !== rankData.img) {
        brainRankImg.src = rankData.img;
    }

    // Error Handling for Images
    brainRankImg.onerror = () => {
        console.error("DR MOG ERROR: Path failed -> " + rankData.img);
        brainRankImg.src = "https://via.placeholder.com/150?text=Rank+Image+Missing";
    };
    
    // Update Tagline
    brainTagline.innerText = rankData.tag;

    // Visual Feedback for Low Scores
    if (brainScore < 20) {
        brainScoreEl.classList.add('animate-pulse', 'text-red-500');
    } else {
        brainScoreEl.classList.remove('animate-pulse', 'text-red-500');
    }
}

function updateQuizCountdown() {
    const remaining = quiz_threshold - messageCounter;
    console.log("Remaining:"  + remaining);
    if (remaining <= 0) {
        quizCountdownEl.innerText = "Quiz in progress";
    } else {
        quizCountdownEl.innerText = `${remaining} prompt${remaining === 1 ? '' : 's'} away`;
    }
}

function adjustScore(points) {
    brainScore += points;
    if (brainScore > 100) brainScore = 100;
    if (brainScore < 0) brainScore = 0;
    updateBrainUI();
}

// 2. Send Message Logic
async function sendMessage() {
    if (isLocked) return;

    const text = userInput.value.trim();
    if (!text) return;

    const randomPhrase = THINKING_PHRASES[Math.floor(Math.random() * THINKING_PHRASES.length)];
    userInput.value = '';
    userInput.placeholder = randomPhrase;

    // --- LOCK & SWAP ICON ---
    userInput.disabled = true;
    sendBtn.disabled = true;
    sendBtn.innerHTML = LOCK_ICON;
    sendBtn.classList.add('opacity-50', 'cursor-not-allowed');

    appendMessage('user', text);
    messages.push({ role: "user", content: text });
    
    messageCounter++;
    updateQuizCountdown();

    const loadingDiv = document.createElement('div');
    loadingDiv.id = "loading";
    loadingDiv.className = "text-xs text-gray-500 italic ml-1 mb-4";
    loadingDiv.innerText = "Dr Mog is thinking...";
    chatWindow.appendChild(loadingDiv);

    chatWindow.scrollTo({ top: chatWindow.scrollHeight, behavior: 'smooth' });

    try {
        const response = await fetch(`${API_BASE}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messages: messages })
        });

        const data = await response.json();
        if(document.getElementById('loading')) document.getElementById('loading').remove();

        if (data.content) {
            appendMessage('assistant', data.content);
            messages.push({ role: "assistant", content: data.content });
            
            if (messageCounter >= quiz_threshold) {
                setTimeout(triggerLockout, 1000); 
            } else {
                userInput.disabled = false;
                sendBtn.disabled = false;
                sendBtn.innerHTML = SEND_ICON;
                sendBtn.classList.remove('opacity-50', 'cursor-not-allowed');
                userInput.focus();
            }
        }
    } catch (error) {
        if(document.getElementById('loading')) document.getElementById('loading').remove();
        appendMessage('assistant', "❌ Backend unreachable.");
        
        userInput.disabled = false;
        sendBtn.disabled = false;
        sendBtn.innerHTML = SEND_ICON;
        sendBtn.classList.remove('opacity-50', 'cursor-not-allowed');
    } finally {
        if (!isLocked) {
            userInput.disabled = false;
            userInput.placeholder = "Ask anything... but be ready to show your understanding!";
            resetSendButtonVisuals();
            userInput.focus();
        }
    }
}

function triggerLockout() {
    isLocked = true;
    wrongAttempts = 0;
    userInput.disabled = true;
    sendBtn.disabled = true;
    sendBtn.classList.add('opacity-20');
    userInput.placeholder = "🔒 QUIZ IN PROGRESS - Show your brain power!";

    chatWindow.style.filter = "blur(8px)";
    chatWindow.style.opacity = "0.4";
    
    const modal = document.getElementById('quiz-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    
    generateKnowledgeCheck();
}

async function generateKnowledgeCheck() {
    const questionEl = document.getElementById('quiz-question');
    const optionsEl = document.getElementById('quiz-options');
    questionEl.innerText = "Analyzing context...";
    optionsEl.innerHTML = "";

    const lookbackHistory = messages.slice(0, -2);

    try {
        const response = await fetch(`${API_BASE}/api/generate-quiz`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ history: lookbackHistory })
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            if (errorData.code === "CONTENT_UNLEARNABLE") {
                handleDataCorruption(); 
                return;
            }
            throw new Error("Server error");
        }

        const quiz = await response.json();
        renderQuiz(quiz);

    } catch (e) {
        console.error("Quiz Error:", e);
        handleQuizCrash();
    }
}

function renderQuiz(quiz) {
    const questionEl = document.getElementById('quiz-question');
    const optionsEl = document.getElementById('quiz-options');
    
    questionEl.innerText = quiz.question;
    optionsEl.innerHTML = "";

    quiz.options.forEach((opt, index) => {
        const btn = document.createElement('button');
        btn.className = "w-full text-left p-3 rounded-lg border border-gray-600 hover:bg-orange-600/20 hover:border-orange-500 transition text-sm";
        btn.innerText = opt;
        btn.onclick = () => {
            if (index === quiz.answerIndex) {
                handleQuizSuccess();
            } else {
                wrongAttempts++;
                btn.disabled = true;
                btn.classList.add('opacity-50', 'border-red-500', 'text-red-500');
                btn.innerText = "❌ Incorrect";
            }
        };
        optionsEl.appendChild(btn);
    });
}

function handleDataCorruption() {
    if (messages.length >= 2) {
        messages.splice(-2); 
    }

    appendMessage('assistant', "⚠️ **System Purge:** Your last interaction was flagged as Brainrot. It has been erased from my memory to prevent corruption. Please try a more educational topic.");

    messageCounter = Math.max(0, quiz_threshold - 1);
    unlockChat();
    
    alert("Data Corruption Avoided: Low-signal content was purged. Try again with real logic.");
}

function handleQuizCrash() {
    messageCounter = Math.max(0, quiz_threshold - 1); 
    unlockChat();
}

function handleQuizSuccess() {
    const getRandom = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

    if (wrongAttempts === 0) {
        adjustScore(getRandom(10, 15));
    } 
    else if (wrongAttempts === 1) {
        adjustScore(getRandom(0, 10));
    } 
    else if (wrongAttempts === 2) {
        adjustScore(getRandom(-10, 0));
    } 
    else {
        adjustScore(getRandom(-20, -10));
    }

    unlockChat();
}

function confirmPeek() {
    adjustScore(-15);
    
    document.getElementById('warning-modal').classList.add('hidden');
    document.getElementById('warning-modal').classList.remove('flex');
    document.getElementById('resume-quiz-btn').classList.remove('hidden');
    
    chatWindow.style.filter = "none"; 
    chatWindow.style.opacity = "1";
}

function unlockChat() {
    isLocked = false;
    userInput.placeholder = "Ask anything... but be ready to show your understanding!";
    messageCounter = 0;

    quiz_threshold = Math.floor(Math.random() * (6 - 3 + 1)) + 3;
    console.log("Next quiz will trigger after " + quiz_threshold + " prompts.");

    updateQuizCountdown();
    userInput.disabled = false;
    resetSendButtonVisuals();

    chatWindow.style.filter = "none";
    chatWindow.style.opacity = "1";

    document.getElementById('quiz-modal').classList.add('hidden');
    document.getElementById('quiz-modal').classList.remove('flex');
    document.getElementById('resume-quiz-btn').classList.add('hidden');
    userInput.focus();
}

function showWarning() {
    document.getElementById('quiz-modal').classList.add('hidden');
    document.getElementById('quiz-modal').classList.remove('flex');
    document.getElementById('warning-modal').classList.remove('hidden');
    document.getElementById('warning-modal').classList.add('flex');
}

function closeWarning() {
    document.getElementById('warning-modal').classList.add('hidden');
    document.getElementById('quiz-modal').classList.remove('hidden');
    document.getElementById('quiz-modal').classList.add('flex');
}

function expandQuiz() {
    document.getElementById('quiz-modal').classList.remove('hidden');
    document.getElementById('quiz-modal').classList.add('flex');
    document.getElementById('resume-quiz-btn').classList.add('hidden');
}

function collapseQuiz() {
    showWarning();
}

function appendMessage(role, text) {
    const isUser = role === 'user';
    const wrapper = document.createElement('div');
    wrapper.className = `flex flex-col ${isUser ? 'items-end' : 'items-start'} w-full mb-6 group message-animate`;

    const formattedContent = isUser ? text : marked.parse(text);
    
    wrapper.innerHTML = `
        <div class="flex items-center gap-2 mb-1.5 px-1">
            <span class="message-label">
                ${isUser ? 'You' : 'Dr Mog'}
            </span>
        </div>
        <div class="relative max-w-[85%] sm:max-w-[70%]">
            <div class="${isUser 
                ? 'bg-orange-700 text-white rounded-2xl rounded-tr-none px-4 py-3' 
                : 'message-bubble assistant-bubble'} 
                shadow-sm text-[14.5px] leading-relaxed">
                ${formattedContent}
            </div>
        </div>
    `;
    chatWindow.appendChild(wrapper);
    chatWindow.scrollTo({ top: chatWindow.scrollHeight, behavior: 'smooth' });

    if (!isUser && window.MathJax) {
        MathJax.typesetPromise([wrapper]).catch((err) => console.log(err));
    }
}

function stopMasonChaos() {
    document.body.classList.remove('aura-shake-continuous', 'mason-glow');
    masonAudio.pause();
    masonAudio.currentTime = 0;
    clearTimeout(masonTimer);
}

userInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

function resetSendButtonVisuals() {
    sendBtn.disabled = false;
    sendBtn.innerHTML = SEND_ICON;
    sendBtn.classList.remove('opacity-50', 'opacity-20', 'cursor-not-allowed');
}

const observer = new MutationObserver(() => {
    chatWindow.scrollTo({
        top: chatWindow.scrollHeight,
        behavior: 'smooth'
    });
});

observer.observe(chatWindow, { childList: true });