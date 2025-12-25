// --- Configuration ---
if (!('webkitSpeechRecognition' in window)) {
    alert("Web Speech API is not supported in this browser.");
}

const recognition = new webkitSpeechRecognition();
recognition.continuous = true;
recognition.interimResults = true; 
recognition.maxAlternatives = 1; 

// --- SENSITIVITY SETTINGS ---
// 0.6 = Standard English
// 0.4 = Standard Sinhala (Allows more words)
const THRESHOLD_EN = 0.6;
const THRESHOLD_SI = 0.4; 

// --- Elements ---
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const outputDiv = document.getElementById('output');
const statusDot = document.getElementById('statusDot');
const languageSelect = document.getElementById('languageSelect');
const copyBtn = document.getElementById('copyBtn');
const clearBtn = document.getElementById('clearBtn');

let isListening = false;
let finalTranscript = '';

recognition.lang = languageSelect.value;

// --- 1. PUNCTUATION COMMANDS ---
const punctuationMap = {
    ' comma': ',', ' full stop': '.', ' period': '.', ' question mark': '?', ' new line': '\n',
    ' කොමා': ',', ' තිත': '.', ' ප්‍රශ්නාර්ථය': '?', 
};

// --- 2. AUTO-CORRECT DICTIONARY (THE FIX) ---
// Left side = What Google writes wrongly
// Right side = What you actually said
const commonSubstitutions = {
    // English Fixes
    "moratu a": "Moratuwa", 
    "c plus plus": "C++", 
    "vs code": "VS Code",
    
    // Sinhala Fixes (Added based on your issue)
    "තයින්": "ඔයාට",      // Fixes "Thayin" -> "Oyata"
    "තයි": "ඔයාට",        // Variation
    "වේදනත්": "වැදගත්",   // Assuming you said "Wadagath" (Important) and it heard "Wedanath"
    "අරකටම": "එකටම"       // Guessing context
};

function processText(text) {
    let formattedText = text;
    
    // A. Apply Punctuation
    for (const [key, value] of Object.entries(punctuationMap)) {
        const regex = new RegExp(key, 'gi');
        formattedText = formattedText.replace(regex, value);
    }
    
    // B. Apply Auto-Correct (Fix wrong words)
    for (const [wrong, right] of Object.entries(commonSubstitutions)) {
        // The 'gi' means Global and Case-Insensitive
        const regex = new RegExp(wrong, 'gi'); 
        formattedText = formattedText.replace(regex, right);
    }
    
    // C. Capitalize Sentences
    formattedText = formattedText.replace(/(^\s*\w|[\.\!\?]\s*\w)/g, c => c.toUpperCase());
    
    return formattedText;
}

// --- Event Listeners ---

languageSelect.addEventListener('change', () => {
    recognition.lang = languageSelect.value;
    if (isListening) recognition.stop(); 
});

startBtn.addEventListener('click', () => {
    try { recognition.start(); } catch (e) {}
});

stopBtn.addEventListener('click', () => {
    isListening = false;
    recognition.stop();
    updateUI(false);
});

copyBtn.addEventListener('click', () => {
    const textToCopy = outputDiv.innerText;
    if (!textToCopy) return;

    navigator.clipboard.writeText(textToCopy).then(() => {
        const originalText = copyBtn.innerHTML;
        copyBtn.innerHTML = '✅ Copied!';
        copyBtn.classList.add('copied-success');
        setTimeout(() => {
            copyBtn.innerHTML = originalText;
            copyBtn.classList.remove('copied-success');
        }, 2000);
    });
});

if (clearBtn) {
    clearBtn.addEventListener('click', () => {
        if (outputDiv.innerText.trim() === "") return;
        if (confirm("Clear all text?")) {
            finalTranscript = '';
            outputDiv.innerHTML = '';
        }
    });
}

// --- Speech Engine Logic ---

recognition.onstart = () => {
    isListening = true;
    updateUI(true);
};

recognition.onend = () => {
    if (isListening) {
        try { recognition.start(); } catch(e) {}
    } else {
        updateUI(false);
    }
};

recognition.onresult = (event) => {
    let interimTranscript = '';

    for (let i = event.resultIndex; i < event.results.length; ++i) {
        const result = event.results[i];
        const transcript = result[0].transcript;
        const confidence = result[0].confidence; 

        if (result.isFinal) {
            const currentLang = recognition.lang;
            const currentThreshold = currentLang.includes('si') ? THRESHOLD_SI : THRESHOLD_EN;

            // Debugging: Check console to see what word it caught
            console.log(`Heard: "${transcript}" | Confidence: ${confidence}`);

            if (confidence > currentThreshold || confidence === 0) {
                
                let sentence = ' ' + transcript;
                // Run the Auto-Correct BEFORE displaying
                sentence = processText(sentence);
                
                if (confidence > 0 && confidence < 0.65) {
                    finalTranscript += `<span style="border-bottom: 2px dashed orange" title="Not sure">${sentence}</span>`;
                } else {
                    finalTranscript += `<span>${sentence}</span>`;
                }
            } 
        } else {
            interimTranscript += transcript;
        }
    }

    outputDiv.innerHTML = finalTranscript + `<span class="interim">${interimTranscript}</span>`;
    outputDiv.scrollTop = outputDiv.scrollHeight;
};

recognition.onerror = (event) => {
    if (event.error === 'not-allowed') {
        alert("Microphone blocked.");
        isListening = false;
        updateUI(false);
    }
};

function updateUI(active) {
    if (active) {
        startBtn.disabled = true;
        startBtn.innerHTML = 'Listening...';
        stopBtn.disabled = false;
        statusDot.classList.add('active');
    } else {
        startBtn.disabled = false;
        startBtn.innerHTML = 'Start Recording';
        stopBtn.disabled = true;
        statusDot.classList.remove('active');
    }
}