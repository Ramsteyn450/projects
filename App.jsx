import React, { useState, useEffect, useRef } from 'react';
import './App.css';
// Importing specific icons for a more professional look
import { Brain, Plus, Copy, Settings, Sun, Moon, Mic, FileText, Crown } from 'lucide-react'; // Import Crown icon

function App() {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [darkMode, setDarkMode] = useState(true);
  const [uploadLabel, setUploadLabel] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [showTypingIndicator, setShowTypingIndicator] = useState(false);
  const [copyStatus, setCopyStatus] = useState(''); // State for copy feedback
  const [showProModal, setShowProModal] = useState(false); // State for Pro modal

  // Refs for auto-scrolling and auto-focusing input
  const messagesEndRef = useRef(null);
  const queryInputRef = useRef(null);

  // Effect to manage dark/light mode body class
  useEffect(() => {
    document.body.className = darkMode ? 'indigo-black-dark' : 'indigo-black-light';
  }, [darkMode]);

  // Effect to scroll to the bottom of messages container when new messages arrive
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  // Effect to auto-focus the query input on component mount
  useEffect(() => {
    if (queryInputRef.current) {
      queryInputRef.current.focus();
    }
  }, []);

  const handleQueryChange = (e) => setQuery(e.target.value);

  const handleSubmit = async () => {
    if (!query.trim()) return;

    setLoading(true);
    setShowTypingIndicator(true); // Show typing indicator

    const userQuery = query.trim(); // Store user query
    setQuery(''); // Clear input immediately

    // Add user's message to the chat with a timestamp
    setMessages(prev => [...prev, { query: userQuery, role: 'user', timestamp: new Date().toLocaleTimeString() }]);

    try {
      // Prepare chat history for the API call
      let chatHistory = [];
      // Only send the current user query for this basic example
      chatHistory.push({ role: "user", parts: [{ text: userQuery }] });

      const payload = { contents: chatHistory };
      // IMPORTANT: In Canvas, leave apiKey as "" for automatic injection.
      // If running locally with Vite, you'd use `import.meta.env.VITE_GEMINI_API_KEY`.
      const apiKey = "AIzaSyCaL-kTC7Pi_5AsdXwu94sB9u_2ltTaS24";
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      let aiResponse = "I'm sorry, I couldn't generate a response.";
      if (result.candidates && result.candidates.length > 0 &&
          result.candidates[0].content && result.candidates[0].content.parts &&
          result.candidates[0].content.parts.length > 0) {
        aiResponse = result.candidates[0].content.parts[0].text;
      } else {
        console.error("Unexpected API response structure:", result);
        if (result.error && result.error.message) {
            aiResponse = `Error: ${result.error.message}`;
            // Specific check for the "unregistered callers" error
            if (result.error.message.includes("unregistered callers")) {
                console.warn("API Key Error: The model responded with 'Method doesn't allow unregistered callers'. This usually means the API key is missing or invalid. Please ensure your environment is correctly providing the API key for the Gemini API.");
            }
        }
      }

      // Add AI's response to the chat with a timestamp
      setMessages(prev => [...prev, { query: userQuery, response: aiResponse, role: 'ai', timestamp: new Date().toLocaleTimeString() }]);

    } catch (error) {
      console.error("Error generating response:", error);
      setMessages(prev => [...prev, { query: userQuery, response: 'Error occurred while generating response. Please try again.', role: 'ai', timestamp: new Date().toLocaleTimeString() }]);
    } finally {
      setLoading(false);
      setShowTypingIndicator(false); // Hide typing indicator
    }
  };

  const handleClear = () => {
    setMessages([]);
    setUploadLabel('');
    setShowSettings(false); // Hide settings panel on clear
  };

  const handleVoice = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setCopyStatus('Speech recognition not supported in this browser.');
      setTimeout(() => setCopyStatus(''), 3000);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false; // Get final results only
    recognition.maxAlternatives = 1; // Only get the most likely result

    recognition.onstart = () => {
      setCopyStatus('Listening...');
    };

    recognition.onresult = event => {
      const transcript = event.results[0][0].transcript;
      setQuery(transcript);
      setCopyStatus('Speech recognized.');
      setTimeout(() => setCopyStatus(''), 2000);
    };

    recognition.onerror = event => {
      console.error("Speech recognition error:", event.error);
      setCopyStatus(`Error: ${event.error}`);
      setTimeout(() => setCopyStatus(''), 3000);
    };

    recognition.onend = () => {
      // Only clear if the status hasn't changed to an error or recognition success
      if (copyStatus === 'Listening...') {
        setCopyStatus('');
      }
    };

    recognition.start();
  };

  const handleExportPDF = () => {
    if (messages.length === 0) {
      setCopyStatus('No chat history to export.');
      setTimeout(() => setCopyStatus(''), 2000);
      return;
    }

    // Create a plain text string from messages, including timestamps
    const textContent = messages.map(m => {
        const prefix = m.role === 'user' ? 'You' : 'AI';
        const content = m.role === 'user' ? m.query : m.response;
        return `${prefix} (${m.timestamp}): ${content}`;
    }).join('\n\n---\n\n');
    const fileName = 'ai-chat-history.txt'; // Changed to .txt as it's plain text

    // Using Blob and URL.createObjectURL for download
    const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = fileName;
    document.body.appendChild(link); // Required for Firefox
    link.click();
    document.body.removeChild(link); // Clean up
    URL.revokeObjectURL(link.href); // Free up memory

    setCopyStatus('Chat history exported as TXT!');
    setTimeout(() => setCopyStatus(''), 2000);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setUploadLabel(`Uploaded: ${file.name}`);
      // Instead of processing, show the Pro modal
      setShowProModal(true);
      // Clear file input value to allow re-uploading the same file
      e.target.value = '';
    } else {
      setUploadLabel('');
    }
  };

  const handleCopyClick = (text) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => {
          setCopyStatus('Copied to clipboard!');
          setTimeout(() => setCopyStatus(''), 2000);
        })
        .catch(err => {
          console.error('Failed to copy text using Clipboard API: ', err);
          // Fallback if Clipboard API fails (e.g., due to permissions or iframe restrictions)
          const textarea = document.createElement('textarea');
          textarea.value = text;
          document.body.appendChild(textarea);
          textarea.select();
          try {
            document.execCommand('copy');
            setCopyStatus('Copied to clipboard! (Fallback)');
          } catch (execErr) {
            console.error('Failed to copy text using document.execCommand: ', execErr);
            setCopyStatus('Failed to copy.');
          }
          document.body.removeChild(textarea);
          setTimeout(() => setCopyStatus(''), 2000); // Clear message after 2 seconds
        });
    } else {
      // Fallback for older browsers or restricted environments (like iframes)
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopyStatus('Copied to clipboard! (Fallback)');
      } catch (err) {
        console.error('Failed to copy text: ', err);
        setCopyStatus('Failed to copy.');
      }
      document.body.removeChild(textarea);
      setTimeout(() => setCopyStatus(''), 2000); // Clear message after 2 seconds
    }
  };

  return (
    <div className={`app-wrapper ${darkMode ? 'dark' : 'light'}`}>
      <div className={`app-container ${darkMode ? 'dark' : 'light'}`}>
        <button className="pro-button" onClick={() => setShowProModal(true)} title="Go Pro!">
          <Crown size={24} /> Pro
        </button>
        <h1 className="chat-heading">
          <Brain size={36} strokeWidth={2.5} className="inline-block align-middle mr-2" />
          AI Brain Assistant
        </h1>
        <div className="query-container">
          <div className="input-wrapper">
            <textarea
              ref={queryInputRef} // Attach ref here
              className="query-input"
              placeholder="Type your query or upload a file..."
              value={query}
              onChange={handleQueryChange}
              onKeyPress={(e) => { // Allow pressing Enter to submit
                if (e.key === 'Enter' && !e.shiftKey) { // Shift+Enter for new line
                  e.preventDefault();
                  handleSubmit();
                }
              }}
            ></textarea>
            <label className="upload-icon" title="Attach file">
              <Plus size={24} />
              <input type="file" onChange={handleFileUpload} style={{ display: 'none' }} />
            </label>
          </div>
          {uploadLabel && <p className="upload-label">📁 {uploadLabel}</p>}
          {copyStatus && <p className="status-message">{copyStatus}</p>} {/* General status message */}

          <div className="button-container">
            <button className="submit-button" onClick={handleSubmit} disabled={loading}>
              {loading ? 'Thinking...' : 'Generate'}
            </button>
            <button className="clear-button" onClick={handleClear}>Clear Chat</button>
            <button className="voice-button" onClick={handleVoice}>
              <Mic size={18} /> Voice Input
            </button>
            <button className="export-button" onClick={handleExportPDF}>
              <FileText size={18} /> Export Chat
            </button>
            <button className="mode-toggle" onClick={() => setDarkMode(!darkMode)}>
              {darkMode ? <Sun size={18} /> : <Moon size={18} />} {darkMode ? 'Light Mode' : 'Dark Mode'}
            </button>
            <button className="settings-button" onClick={() => setShowSettings(!showSettings)}>
              <Settings size={18} /> Settings
            </button>
          </div>
        </div>

        <div className="messages-container">
          {messages.map((msg, index) => (
            <div key={index} className={`message-box ${msg.role === 'user' ? 'user-message' : 'ai-message'}`}>
              <p>
                <strong>{msg.role === 'user' ? 'You' : 'AI'}:</strong> {msg.role === 'user' ? msg.query : msg.response}
                <span className="message-timestamp">{msg.timestamp}</span>
              </p>
              {msg.role === 'ai' && (
                <button
                  onClick={() => handleCopyClick(msg.response)}
                  className="copy-button"
                  title="Copy AI response"
                >
                  <Copy size={16} /> Copy
                </button>
              )}
            </div>
          ))}
          {showTypingIndicator && (
            <div className="message-box typing-indicator">
              <p><strong>AI:</strong> <span className="dot-animation">Thinking...</span></p>
            </div>
          )}
          <div ref={messagesEndRef} /> {/* Element to scroll into view */}
        </div>

        {showSettings && (
          <div className="settings-panel">
            <h3>Customization Options</h3>
            <p>Here you can manage settings like:</p>
            <ul>
              <li>API Key Configuration (Coming Soon)</li>
              <li>Response Length Preference (Coming Soon)</li>
              <li>Personality Adjustments (Coming Soon)</li>
            </ul>
            <p>More advanced features will be available in future updates!</p>
          </div>
        )}

        {showProModal && (
          <div
  className="pro-modal-overlay"
  style={{ backgroundColor: darkMode ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.6)' }}
  onClick={() => setShowProModal(false)}
>

            <div className="pro-modal-content" onClick={e => e.stopPropagation()}>
              <button className="close-modal-button" onClick={() => setShowProModal(false)}>✖</button> {/* Red exit mark */}
              <h2><Crown size={30} className="inline-block align-middle mr-2" /> Go Pro!</h2>
              <p className="pro-tagline">Unlock more features with our Pro Plan.</p>
              <div className="plan-card">
                <h3>👑 1 Month Subscription</h3>
                <p className="price">₹499/month</p>
                <ul className="features-list">
                  <li>✨ Unlimited Queries</li>
                  <li>⚡ Faster Responses</li>
                  <li>📁 Advanced Features (e.g., File Upload)</li>
                </ul>
                <button className="subscribe-button">Subscribe Now!</button>
                <p className="offer-text">Special offer: First month 20% off!</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
