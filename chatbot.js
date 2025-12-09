

const API_KEY = "AIzaSyBKAiQeeTReMfiYtXSm57KOeXIW0dS4E-E";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${API_KEY}`;



   
   const chatsContainer = document.getElementById("chats-container");
   const typingIndicator = document.getElementById("typing-indicator");
   const promptForm = document.getElementById("prompt-form");
   const promptInput = document.getElementById("prompt-input");
   const newChatBtn = document.getElementById("new-chat");
   const chatListEl = document.getElementById("chat-list");
   const themeToggle = document.getElementById("theme-toggle");
   const menuBtn = document.getElementById("menu-btn");
   const sidebar = document.getElementById("sidebar");
   const exportChatBtn = document.getElementById("export-chat");
   const deleteChatBtn = document.getElementById("delete-chat");
   const micBtn = document.getElementById("mic-btn");
   const exportAllBtn = document.getElementById("export-all");
   const clearAllBtn = document.getElementById("clear-all");
   const chatTitle = document.getElementById("chat-title");
   
   const STORAGE_KEY = "chat_history_v1";
   
   let sessions = []; 
   let activeSessionId = null;
   let recognition = null;
   let listening = false;
   
   const nowPH = () => {
       try {
           return new Date().toLocaleString("en-PH", { timeZone: "Asia/Manila" });
       } catch {
           return new Date().toLocaleString();
       }
   };
   const uid = () => Math.random().toString(36).slice(2, 9);
   const saveSessions = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
   const loadSessions = () => {
       const raw = localStorage.getItem(STORAGE_KEY);
       sessions = raw ? JSON.parse(raw) : [];
       if (!sessions || !Array.isArray(sessions)) sessions = [];
   };
   
   const setActiveSession = (id) => {
       activeSessionId = id;
       renderChatList();
       renderMessages();
       const s = sessions.find(x => x.id === id);
       chatTitle.textContent = s ? s.title : "New Chat";
   };
   
   const escapeHtml = (str) => {
       return String(str)
           .replace(/&/g, "&amp;")
           .replace(/</g, "&lt;")
           .replace(/>/g, "&gt;");
   };
   
   const autoscrollSmooth = () => {
       chatsContainer.scrollTo({ top: chatsContainer.scrollHeight + 200, behavior: "smooth" });
   };
   
   const renderMessages = () => {
       chatsContainer.innerHTML = "";
       const session = sessions.find(s => s.id === activeSessionId);
       if (!session) return;
       session.messages.forEach(msg => {
           const el = createMessageElement(msg);
           chatsContainer.appendChild(el);
       });
       autoscrollSmooth();
   };
   
   const renderChatList = () => {
       chatListEl.innerHTML = "";
       sessions.forEach(s => {
           const item = document.createElement("div");
           item.className = "chat-item" + (s.id === activeSessionId ? " active" : "");
           const title = document.createElement("div");
           title.className = "title";
           title.textContent = s.title || "Untitled";
           const meta = document.createElement("div");
           meta.className = "meta";
           const last = s.messages[s.messages.length - 1];
           meta.textContent = last ? `${last.role === "user" ? "You: " : "Bot: "}${truncate(last.text, 40)} • ${last.ts}` : "New conversation";
           item.appendChild(title);
           item.appendChild(meta);
           item.addEventListener("click", () => setActiveSession(s.id));
           chatListEl.appendChild(item);
       });
   };
   
   const truncate = (t, n) => t.length > n ? t.slice(0, n - 1) + "…" : t;
   
   const newSession = (title = "New Chat") => {
       const session = { id: uid(), title, messages: [] };
       sessions.unshift(session);
       saveSessions();
       setActiveSession(session.id);
       renderChatList();
   };
   
   const deleteActiveSession = () => {
       if (!activeSessionId) return;
       sessions = sessions.filter(s => s.id !== activeSessionId);
       saveSessions();
       activeSessionId = sessions.length ? sessions[0].id : null;
       renderChatList();
       renderMessages();
   };
   
   const exportSession = (id) => {
       const s = sessions.find(x => x.id === id);
       if (!s) return;
       const blob = new Blob([JSON.stringify(s, null, 2)], { type: "application/json" });
       const url = URL.createObjectURL(blob);
       const a = document.createElement("a");
       a.href = url; a.download = `${(s.title||'chat')}.json`; a.click();
       URL.revokeObjectURL(url);
   };
   
   const exportAll = () => {
       const blob = new Blob([JSON.stringify(sessions, null, 2)], { type: "application/json" });
       const url = URL.createObjectURL(blob);
       const a = document.createElement("a");
       a.href = url; a.download = `chat_history_all.json`; a.click();
       URL.revokeObjectURL(url);
   };
   
   const clearAll = () => {
       if (!confirm("Clear all conversations? This cannot be undone.")) return;
       sessions = [];
       saveSessions();
       activeSessionId = null;
       renderChatList();
       renderMessages();
   };
   
   const speakText = (text) => {
       if (!("speechSynthesis" in window)) return;
       const ut = new SpeechSynthesisUtterance(text);
       ut.lang = "en-PH";
       ut.rate = 1;
       window.speechSynthesis.cancel();
       window.speechSynthesis.speak(ut);
   };
   
   const initSpeechRecognition = () => {
       const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition || null;
       if (!SpeechRecognition) {
           micBtn.title = "Voice input not supported";
           return;
       }
       recognition = new SpeechRecognition();
       recognition.lang = "en-PH";
       recognition.interimResults = false;
       recognition.maxAlternatives = 1;
   
       recognition.onstart = () => {
           listening = true;
           micBtn.classList.add("listening");
           micBtn.textContent = "●";
       };
       recognition.onend = () => {
           listening = false;
           micBtn.classList.remove("listening");
           micBtn.textContent = "🎤";
       };
       recognition.onresult = (e) => {
           const text = e.results[0][0].transcript;
           promptInput.value = text;
       };
       recognition.onerror = (e) => {
           console.warn("Speech recognition error:", e);
       };
   };
   
   const toggleListening = () => {
       if (!recognition) return alert("Speech recognition not supported in this browser.");
       if (listening) {
           recognition.stop();
       } else {
           recognition.start();
       }
   };
   
   const callApiForReply = async (prompt) => {
       try {
           const res = await fetch(API_URL, {
               method: "POST",
               headers: { "Content-Type": "application/json" },
               body: JSON.stringify({
                   contents: [{ role: "user", parts: [{ text: prompt }] }]
               })
           });
           if (!res.ok) {
               const txt = await res.text();
               throw new Error(`API error ${res.status}: ${txt}`);
           }
           const data = await res.json();
           const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
           return reply || "No response from API.";
       } catch (err) {
           console.error(err);
           return `⚠️ Error: ${err.message}`;
       }
   };
   
   const pushMessage = (role, text) => {
       if (!activeSessionId) newSession();
       const s = sessions.find(x => x.id === activeSessionId);
       const msg = { role, text, ts: nowPH() };
       s.messages.push(msg);
       saveSessions();
       renderChatList();
       const el = createMessageElement(msg);
       chatsContainer.appendChild(el);
       autoscrollSmooth();
       return msg;
   };
   
   const handleUserSend = async (promptText) => {
       if (!promptText) return;
       pushMessage("user", promptText);
       promptInput.value = "";
       typingIndicator.style.display = "flex";
       try {
           const reply = await callApiForReply(promptText);
           typingIndicator.style.display = "none";
           pushMessage("bot", reply);
           speakText(reply);
       } catch (err) {
           typingIndicator.style.display = "none";
           pushMessage("bot", "⚠️ Failed to fetch response.");
       }
   };
   
   promptForm.addEventListener("submit", async (e) => {
       e.preventDefault();
       const text = promptInput.value.trim();
       if (!text) return;
       await handleUserSend(text);
   });
   
   newChatBtn.addEventListener("click", () => {
       newSession("New Chat");
   });
   
   deleteChatBtn.addEventListener("click", () => {
       if (!activeSessionId) return;
       if (confirm("Delete this conversation?")) {
           deleteActiveSession();
       }
   });
   
   exportChatBtn.addEventListener("click", () => {
       if (!activeSessionId) return;
       exportSession(activeSessionId);
   });
   
   exportAllBtn.addEventListener("click", exportAll);
   clearAllBtn.addEventListener("click", clearAll);
   
   menuBtn.addEventListener("click", () => {
       sidebar.classList.toggle("show");
   });
   
   themeToggle.addEventListener("click", () => {
       document.body.classList.toggle("dark");
       themeToggle.textContent = document.body.classList.contains("dark") ? "☀️" : "🌙";
   });
   
   micBtn.addEventListener("click", toggleListening);
   
   const createMessageElement = (msg) => {
       const el = document.createElement("div");
       el.className = `message ${msg.role}`;
       const inner = document.createElement("div");
       inner.className = "message-inner";
       inner.innerHTML = escapeHtml(msg.text).replace(/\n/g, "<br>");
       const ts = document.createElement("span");
       ts.className = "timestamp";
       ts.textContent = msg.ts;
       inner.appendChild(ts);
       el.appendChild(inner);
       return el;
   };
   
   const hydrate = () => {
       loadSessions();
       if (sessions.length === 0) {
           newSession("New Chat");
       } else {
           activeSessionId = sessions[0].id;
       }
       renderChatList();
       renderMessages();
   };
   
   hydrate();
   initSpeechRecognition();
   