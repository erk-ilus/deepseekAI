// DeepSeek API Configuration
const DEEPSEEK_API_KEY = 'sk-cd7ede202337402babfc67155b6a4cac'; // Sign up at platform.deepseek.com to get one
const API_URL = 'https://api.deepseek.com/v1/chat/completions';

// DOM Elements
const chatMessages = document.getElementById('chatMessages');
const userInput = document.getElementById('userInput');
const sendButton = document.getElementById('sendButton');
const clearButton = document.getElementById('clearChat');

// State
let isProcessing = false;
let conversationHistory = [
    {
        role: "system",
        content: "You are a helpful AI assistant. Be concise, friendly, and provide accurate information."
    }
];

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadChatHistory();
    userInput.focus();
});

// Load chat history from localStorage
function loadChatHistory() {
    const saved = localStorage.getItem('chatHistory');
    if (saved) {
        const messages = JSON.parse(saved);
        messages.forEach(msg => {
            if (msg.role !== 'system') {
                displayMessage(msg.content, msg.role === 'user' ? 'user' : 'bot');
            }
        });
        // Update conversation history
        conversationHistory = messages;
    }
}

// Save chat history to localStorage
function saveChatHistory() {
    localStorage.setItem('chatHistory', JSON.stringify(conversationHistory));
}

// Display message in UI
function displayMessage(message, sender) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message`;
    
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    messageDiv.innerHTML = `
        <div class="message-content">${formatMessage(message)}</div>
        <div class="message-time">${time}</div>
    `;
    
    chatMessages.appendChild(messageDiv);
    scrollToBottom();
}

// Format message with links, code, etc.
function formatMessage(message) {
    // Convert URLs to clickable links
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    message = message.replace(urlRegex, '<a href="$1" target="_blank" style="color: #667eea;">$1</a>');
    
    // Convert code blocks
    message = message.replace(/```([^`]+)```/g, '<pre><code>$1</code></pre>');
    
    // Convert inline code
    message = message.replace(/`([^`]+)`/g, '<code style="background: #f0f0f0; padding: 2px 5px; border-radius: 3px;">$1</code>');
    
    // Convert line breaks
    message = message.replace(/\n/g, '<br>');
    
    return message;
}

// Show typing indicator
function showTypingIndicator() {
    const indicator = document.createElement('div');
    indicator.className = 'message bot-message';
    indicator.id = 'typingIndicator';
    indicator.innerHTML = `
        <div class="typing-indicator">
            <span></span>
            <span></span>
            <span></span>
        </div>
    `;
    chatMessages.appendChild(indicator);
    scrollToBottom();
}

// Remove typing indicator
function removeTypingIndicator() {
    const indicator = document.getElementById('typingIndicator');
    if (indicator) {
        indicator.remove();
    }
}

// Scroll to bottom of chat
function scrollToBottom() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Send message to DeepSeek API
async function sendMessageToAPI(userMessage) {
    try {
        // Add user message to history
        conversationHistory.push({
            role: "user",
            content: userMessage
        });
        
        // Show typing indicator
        showTypingIndicator();
        
        // Prepare request
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
            },
            body: JSON.stringify({
                model: "deepseek-chat",
                messages: conversationHistory,
                temperature: 0.7,
                max_tokens: 2000,
                stream: false
            })
        });
        
        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }
        
        const data = await response.json();
        const botMessage = data.choices[0].message.content;
        
        // Remove typing indicator
        removeTypingIndicator();
        
        // Add bot response to history
        conversationHistory.push({
            role: "assistant",
            content: botMessage
        });
        
        // Display bot response
        displayMessage(botMessage, 'bot');
        
        // Save to localStorage
        saveChatHistory();
        
    } catch (error) {
        console.error('Error:', error);
        removeTypingIndicator();
        displayMessage('Sorry, I encountered an error. Please try again.', 'bot');
    } finally {
        isProcessing = false;
        enableInput();
    }
}

// Handle sending message
async function sendMessage() {
    const message = userInput.value.trim();
    
    if (!message || isProcessing) return;
    
    // Display user message
    displayMessage(message, 'user');
    
    // Clear input
    userInput.value = '';
    userInput.style.height = 'auto';
    
    // Disable input while processing
    isProcessing = true;
    disableInput();
    
    // Send to API
    await sendMessageToAPI(message);
}

// Handle enter key press
function handleKeyPress(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
}

// Auto-resize textarea
userInput.addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = (this.scrollHeight) + 'px';
});

// Disable input during processing
function disableInput() {
    userInput.disabled = true;
    sendButton.disabled = true;
}

// Enable input after processing
function enableInput() {
    userInput.disabled = false;
    sendButton.disabled = false;
    userInput.focus();
}

// Clear chat history
function clearChat() {
    if (confirm('Are you sure you want to clear the chat history?')) {
        // Clear UI
        chatMessages.innerHTML = `
            <div class="message bot-message">
                <div class="message-content">
                    👋 Hello! I'm your DeepSeek AI assistant. How can I help you today?
                </div>
                <div class="message-time">Just now</div>
            </div>
        `;
        
        // Reset conversation history
        conversationHistory = [
            {
                role: "system",
                content: "You are a helpful AI assistant. Be concise, friendly, and provide accurate information."
            }
        ];
        
        // Clear localStorage
        localStorage.removeItem('chatHistory');
    }
}

// Event listeners
sendButton.addEventListener('click', sendMessage);
clearButton.addEventListener('click', clearChat);

// Optional: Add file upload functionality
function createFileUploadButton() {
    const fileUpload = document.createElement('input');
    fileUpload.type = 'file';
    fileUpload.accept = '.txt,.pdf,.doc,.docx';
    fileUpload.style.display = 'none';
    
    fileUpload.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = async (event) => {
                const content = event.target.result;
                displayMessage(`📄 Uploaded: ${file.name}`, 'user');
                await sendMessageToAPI(`I've uploaded a file "${file.name}" with content: ${content.substring(0, 500)}...`);
            };
            reader.readAsText(file);
        }
    });
    
    document.body.appendChild(fileUpload);
    
    // Add upload button to UI
    const uploadBtn = document.createElement('button');
    uploadBtn.innerHTML = '<i class="fas fa-paperclip"></i>';
    uploadBtn.className = 'send-btn';
    uploadBtn.style.marginRight = '10px';
    uploadBtn.onclick = () => fileUpload.click();
    
    document.querySelector('.chat-input-container').insertBefore(uploadBtn, userInput);
}

// Uncomment to enable file uploads
// createFileUploadButton();
