document.addEventListener('DOMContentLoaded', () => {
    const chatForm = document.getElementById('chat-form');
    const userInput = document.getElementById('user-input');
    const chatMessages = document.getElementById('chat-messages');
    const clearChatBtn = document.getElementById('clear-chat');
    const toggleThemeBtn = document.getElementById('toggle-theme');
    const suggestionChips = document.querySelectorAll('.suggestion-chip');
    const voiceBtn = document.getElementById('voice-btn');
    const toggleTtsBtn = document.getElementById('toggle-tts');
    const languageSelect = document.getElementById('language-select');

    let tisEnabled = true;
    let currentLang = 'en';

    // Handle Login State
    const userToken = localStorage.getItem('userToken');
    const userName = localStorage.getItem('userName');
    const userInfo = document.getElementById('user-info');
    const loginLink = document.getElementById('login-link');
    const displayUsername = document.getElementById('display-username');

    if (userToken && userName) {
        userInfo.style.display = 'block';
        loginLink.style.display = 'none';
        displayUsername.textContent = userName;
    }

    window.logout = () => {
        localStorage.removeItem('userToken');
        localStorage.removeItem('userName');
        window.location.reload();
    };

    const API_URL = 'http://127.0.0.1:8000/api';

    // Handle form submission
    chatForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const message = userInput.value.trim();
        if (!message) return;
        await sendMessage(message);
    });

    async function sendMessage(message) {
        addMessage(message, 'user');
        userInput.value = '';
        
        // Show typing indicator
        const typingId = addTypingIndicator();

        try {
            const response = await fetch(`${API_URL}/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message, session_id: userName || 'web_user', language: currentLang })
            });

            const data = await response.json();
            removeTypingIndicator(typingId);

            if (data.status === 'success') {
                addMessage(data.response, 'assistant');
                if (tisEnabled) {
                    speakText(data.response);
                }
            } else {
                addMessage("I'm sorry, I encountered an error. Please try again.", 'assistant');
            }
        } catch (error) {
            console.error('Chat Error:', error);
            removeTypingIndicator(typingId);
            addMessage("Unable to connect to the server. Is the backend running?", 'assistant');
        }
    }

    // Helper to add messages to UI
    function addMessage(text, sender) {
        const messageDiv = document.createElement('div');
        messageDiv.classList.add('message', sender);
        
        const icon = sender === 'user' ? 'fa-user' : 'fa-robot';
        
        messageDiv.innerHTML = `
            <div class="avatar"><i class="fas ${icon}"></i></div>
            <div class="message-content">
                <p>${text}</p>
            </div>
        `;
        
        chatMessages.appendChild(messageDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    // Typing indicator logic
    function addTypingIndicator() {
        const id = 'typing-' + Date.now();
        const typingDiv = document.createElement('div');
        typingDiv.id = id;
        typingDiv.classList.add('message', 'assistant');
        typingDiv.innerHTML = `
            <div class="avatar"><i class="fas fa-robot"></i></div>
            <div class="message-content">
                <p><i class="fas fa-ellipsis-h fa-beat"></i> MedAssist is thinking...</p>
            </div>
        `;
        chatMessages.appendChild(typingDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
        return id;
    }

    function removeTypingIndicator(id) {
        const el = document.getElementById(id);
        if (el) el.remove();
    }

    // Clear chat
    clearChatBtn.addEventListener('click', () => {
        chatMessages.innerHTML = `
            <div class="message assistant">
                <div class="avatar"><i class="fas fa-robot"></i></div>
                <div class="message-content">
                    <p>Conversation cleared. How can I help you now?</p>
                </div>
            </div>
        `;
    });

    // Theme toggle
    toggleThemeBtn.addEventListener('click', () => {
        const currentTheme = document.body.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.body.setAttribute('data-theme', newTheme);
        toggleThemeBtn.innerHTML = newTheme === 'dark' ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
    });

    // Suggestion chips
    suggestionChips.forEach(chip => {
        chip.addEventListener('click', () => {
            sendMessage(chip.textContent);
        });
    });

    // Sidebar Navigation links
    const navLinks = document.querySelectorAll('.nav-links li');
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            // Update active state
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
            
            // Trigger relevant query
            const text = link.textContent.trim();
            if (text === 'Chat') {
                userInput.focus();
            } else if (text === 'Appointments') {
                sendMessage("I want to see my appointment details");
            } else if (text === 'Find Doctor') {
                sendMessage("List all doctors");
            } else if (text === 'Hospital Info') {
                sendMessage("Tell me about the hospital visiting hours and location");
            }
        });
    });

    // Voice Input setup
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;

        voiceBtn.addEventListener('click', () => {
            recognition.lang = getLangCode();
            recognition.start();
            voiceBtn.classList.add('recording');
            voiceBtn.innerHTML = '<i class="fas fa-microphone-slash fa-pulse"></i>';
        });

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            userInput.value = transcript;
            sendMessage(transcript);
        };

        recognition.onspeechend = () => {
            recognition.stop();
            voiceBtn.classList.remove('recording');
            voiceBtn.innerHTML = '<i class="fas fa-microphone"></i>';
        };

        recognition.onerror = (event) => {
            console.error('Speech recognition error', event.error);
            voiceBtn.classList.remove('recording');
            voiceBtn.innerHTML = '<i class="fas fa-microphone"></i>';
        };
    } else {
        voiceBtn.style.display = 'none'; // Not supported
    }

    // Text to Speech
    function speakText(text) {
        if ('speechSynthesis' in window) {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = getLangCode();
            window.speechSynthesis.speak(utterance);
        }
    }

    // TTS Toggle
    toggleTtsBtn.addEventListener('click', () => {
        tisEnabled = !tisEnabled;
        toggleTtsBtn.innerHTML = tisEnabled ? '<i class="fas fa-volume-up"></i>' : '<i class="fas fa-volume-mute"></i>';
        if (!tisEnabled && 'speechSynthesis' in window) {
            window.speechSynthesis.cancel();
        }
    });

    // Language Select
    languageSelect.addEventListener('change', (e) => {
        currentLang = e.target.value;
    });

    function getLangCode() {
        if (currentLang === 'hi') return 'hi-IN';
        if (currentLang === 'te') return 'te-IN';
        return 'en-US';
    }
});
