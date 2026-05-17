/**
 * ═══════════════════════════════════════════
 * BIG BRO — LEARN WITH BIG BRO v2.0
 * Main JavaScript — Modular & Clean
 * ═══════════════════════════════════════════
 */

// ─── STATE ───────────────────────────────────
const state = {
  xp: 0,
  level: 1,
  streak: 0,
  chatCount: 0,
  expandedCards: new Set(),
  completedTopics: new Set(),
  unlockedBadges: new Set(),
  chatHistory: [],
  isChatOpen: false,
  isSending: false
};

const XP_PER_LEVEL = 100;

// ─── DOM SHORTCUTS ────────────────────────────
const $ = id => document.getElementById(id);

// ─── INIT ─────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  loadState();
  initParticles();
  initScrollAnimations();
  initMascotEyes();
  updateXPDisplay();
  renderBadges();

  // Show FAB notification after 3s
  setTimeout(() => {
    const notif = $('fabNotif');
    if (notif) notif.style.display = 'flex';
  }, 3000);
});

// ─── PERSISTENCE ──────────────────────────────
function saveState() {
  try {
    localStorage.setItem('bigbro_state', JSON.stringify({
      xp: state.xp,
      level: state.level,
      streak: state.streak,
      chatCount: state.chatCount,
      expandedCards: [...state.expandedCards],
      completedTopics: [...state.completedTopics],
      unlockedBadges: [...state.unlockedBadges],
      lastVisit: Date.now()
    }));
  } catch (e) { /* storage unavailable */ }
}

function loadState() {
  try {
    const saved = localStorage.getItem('bigbro_state');
    if (!saved) return;
    const s = JSON.parse(saved);

    state.xp            = s.xp || 0;
    state.level         = s.level || 1;
    state.chatCount     = s.chatCount || 0;
    state.expandedCards = new Set(s.expandedCards || []);
    state.completedTopics = new Set(s.completedTopics || []);
    state.unlockedBadges  = new Set(s.unlockedBadges || []);

    // Streak calculation
    if (s.lastVisit) {
      const days = Math.floor((Date.now() - s.lastVisit) / 86400000);
      state.streak = days === 0 ? (s.streak || 0) :
                     days === 1 ? (s.streak || 0) + 1 : 0;
    }

    // Restore visual state
    state.expandedCards.forEach(t => setCardExpanded(t, true, false));
    state.completedTopics.forEach(t => {
      if (!t.startsWith('hiw-')) setCardProgress(t, 100, 'Completed! 🎉');
    });
  } catch (e) { /* ignore */ }
}

// ─── XP SYSTEM ───────────────────────────────
function addXP(amount) {
  state.xp += amount;
  const newLevel = Math.floor(state.xp / XP_PER_LEVEL) + 1;

  if (newLevel > state.level) {
    state.level = newLevel;
    showAchievement('⬆️', 'LEVEL UP!', `You reached Level ${state.level}! You're on fire! 🔥`);
    checkBadge('levelUp');
  }

  updateXPDisplay();
  showXPToast(`+${amount} XP`);
  saveState();
}

function updateXPDisplay() {
  const levelXP = state.xp % XP_PER_LEVEL;
  const pct = (levelXP / XP_PER_LEVEL) * 100;

  const xpFill = $('xpFill');
  const currentXPEl = $('currentXP');
  const maxXPEl = $('maxXP');
  const userLevelEl = $('userLevel');
  const totalXPEl = $('totalXPDisplay');
  const navXP = $('navXP');
  const streakEl = $('streakCount');

  if (xpFill) xpFill.style.width = `${pct}%`;
  if (currentXPEl) currentXPEl.textContent = levelXP;
  if (maxXPEl) maxXPEl.textContent = XP_PER_LEVEL;
  if (userLevelEl) userLevelEl.textContent = state.level;
  if (totalXPEl) totalXPEl.textContent = state.xp;
  if (navXP) navXP.textContent = `${state.xp} XP`;
  if (streakEl) streakEl.textContent = state.streak;
}

function showXPToast(text) {
  const toast = $('xpToast');
  if (!toast) return;
  $('xpToastAmount').textContent = text;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 1800);
}

// ─── ACHIEVEMENTS / BADGES ────────────────────
const BADGES = {
  firstLesson: { id: 'badge-firstLesson', name: 'First Steps',   icon: '🌟', desc: 'First topic explored!' },
  curious:     { id: 'badge-curious',     name: 'Curious Mind',  icon: '🔍', desc: '5 questions asked!'   },
  aiMaster:    { id: 'badge-aiMaster',    name: 'AI Master',     icon: '🤖', desc: 'AI topic mastered!'   },
  apiWizard:   { id: 'badge-apiWizard',   name: 'API Wizard',    icon: '🧙‍♂️', desc: 'API topic mastered!' },
  levelUp:     { id: 'badge-levelUp',     name: 'Level Up!',     icon: '⬆️', desc: 'Reached Level 2!'    },
  chatterbox:  { id: 'badge-chatterbox',  name: 'Chatterbox',    icon: '💬', desc: '10 messages sent!'   }
};

function checkBadge(key) {
  if (state.unlockedBadges.has(key)) return;
  const badge = BADGES[key];
  if (!badge) return;
  state.unlockedBadges.add(key);
  saveState();
  renderBadges();
  showAchievement(badge.icon, 'BADGE UNLOCKED!', `${badge.name} — ${badge.desc}`);
}

function renderBadges() {
  Object.keys(BADGES).forEach(key => {
    const el = $(BADGES[key].id);
    if (!el) return;
    if (state.unlockedBadges.has(key)) {
      el.classList.remove('locked');
      el.classList.add('unlocked');
    }
  });
}

function showAchievement(icon, title, desc) {
  const toast = $('achieveToast');
  if (!toast) return;
  $('toastIcon').textContent  = icon;
  $('toastTitle').textContent = title;
  $('toastDesc').textContent  = desc;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 4000);
}

// ─── TOPIC CARDS ──────────────────────────────
function toggleCard(topic) {
  const isOpen = state.expandedCards.has(topic);
  if (isOpen) {
    setCardExpanded(topic, false);
    state.expandedCards.delete(topic);
  } else {
    setCardExpanded(topic, true);
    state.expandedCards.add(topic);

    // Award XP on first expand
    if (!state.completedTopics.has(topic)) {
      const card = $(`card-${topic}`);
      const xpAmt = parseInt(card?.dataset.xp || '15');
      addXP(xpAmt);
      setCardProgress(topic, 60, 'In Progress ⚡');

      if (state.expandedCards.size === 1) checkBadge('firstLesson');
      if (topic === 'ai')   checkBadge('aiMaster');
      if (topic === 'api')  checkBadge('apiWizard');
    }
    saveState();
  }
}

function setCardExpanded(topic, open) {
  const card = $(`card-${topic}`);
  const subs = $(`subtopics-${topic}`);
  const btn  = card?.querySelector('.btn-expand');
  if (!card || !subs) return;

  if (open) {
    subs.classList.add('open');
    card.classList.add('expanded');
    if (btn) btn.querySelector('.expand-text').textContent = 'Collapse';
  } else {
    subs.classList.remove('open');
    card.classList.remove('expanded');
    if (btn) btn.querySelector('.expand-text').textContent = 'Explore';
  }
}

function setCardProgress(topic, pct, label) {
  const fill = $(`prog-${topic}`);
  const lbl  = $(`prog-label-${topic}`);
  if (fill) fill.style.width = `${pct}%`;
  if (lbl)  lbl.textContent  = label;
  if (pct >= 100) state.completedTopics.add(topic);
}

// ─── HOW IT WORKS MODAL ──────────────────────
const HOW_IT_WORKS_DATA = {
  ai: {
    title: '🧠 How AI Works',
    subtitle: 'Discover how machines learn to think — step by step!',
    steps: [
      { icon: '📚', title: 'Big Data Goes In',         desc: 'AI learns from MILLIONS of examples — like reading every book in a huge library! The more data it sees, the smarter it gets.' },
      { icon: '🔍', title: 'Pattern Finding',           desc: 'The AI spots hidden patterns — just like noticing puzzle pieces with straight edges go on the outside. It finds rules in the data!' },
      { icon: '🧬', title: 'Neural Networks Fire Up',   desc: 'Inside AI are "neurons" — tiny virtual brain cells that pass signals around. They work together like a team to solve hard problems.' },
      { icon: '🏋️', title: 'Training & Practice',      desc: 'AI makes guesses, checks if they\'re right, and adjusts — like learning to shoot hoops. Miss, adjust, try again. Thousands of times!' },
      { icon: '✅', title: 'The Smart Answer!',         desc: 'After all that training, AI can answer your question accurately. It finds the best match from everything it practiced!' }
    ],
    funFact: '💡 Fun Fact: ChatGPT was trained on over 570 GB of text — that\'s like reading 570 million books! No wonder it knows so much 😮'
  },
  api: {
    title: '🚪 How APIs Work',
    subtitle: 'The secret handshake that apps use to talk to each other!',
    steps: [
      { icon: '📱', title: 'You Ask Something',       desc: 'You tap a button in an app — "What\'s the weather?" Your phone gets ready to shoot a question out into the internet!' },
      { icon: '📬', title: 'The Request Flies Out',   desc: 'Your phone sends a tiny message called a Request to a faraway computer — like a letter, but delivered in under a second!' },
      { icon: '🖥️', title: 'The Server Gets It',     desc: 'A powerful computer called a Server receives your request. It\'s like a super-smart librarian who knows where EVERYTHING is.' },
      { icon: '⚡', title: 'The API Translates',      desc: 'The API reads your request and tells the server exactly what to find. It\'s the translator between your app and the data!' },
      { icon: '📩', title: 'The Answer Arrives!',     desc: 'The server sends back a Response — the weather info, song, or data you asked for — and it shows on your screen instantly! ✨' }
    ],
    funFact: '💡 Fun Fact: When you open Instagram, your phone makes dozens of API calls at once — fetching photos, likes, and stories. All in under a second! 🤯'
  },
  ml: {
    title: '🔬 How Machine Learning Works',
    subtitle: 'Teaching computers the way you learned to walk — by practice!',
    steps: [
      { icon: '🎯', title: 'Show the Computer Examples', desc: 'We give AI thousands of examples — showing it cat pictures and saying "this is a cat!" It memorizes the patterns it sees.' },
      { icon: '🤔', title: 'The Algorithm Guesses',      desc: 'When it sees something new, the AI guesses based on what it learned. "Furry, four legs, pointy ears... probably a cat?"' },
      { icon: '❌', title: 'Wrong? No Problem!',         desc: 'If the guess is wrong, AI adjusts its thinking — making tiny changes so it does better next time. This IS the learning!' },
      { icon: '🔁', title: 'Repeat Millions of Times',   desc: 'This guess-and-adjust loop runs millions of times until the AI gets really accurate — just like riding a bike takes practice!' },
      { icon: '🏆', title: 'Now It\'s Smart!',           desc: 'After enough training, the AI can recognize things it\'s never seen before — cats, spam emails, fake news, anything!' }
    ],
    funFact: '💡 Fun Fact: Google\'s AlphaGo learned the board game "Go" by playing itself millions of times and became the world\'s best player! 🎮'
  },
  code: {
    title: '💻 How Coding Works',
    subtitle: 'You\'re the chef — code is the recipe — the computer is the kitchen!',
    steps: [
      { icon: '💡', title: 'You Have an Idea',           desc: 'Every app starts with a dream! You want to make a game, website, or calculator. That idea is the spark that starts everything.' },
      { icon: '✍️', title: 'You Write Instructions',    desc: 'Code is like a super-detailed recipe. Every step must be exact! One wrong character and it breaks. Computers are picky eaters 😄' },
      { icon: '🔍', title: 'The Computer Reads It',      desc: 'Your computer reads code line by line — like reading a book. It does EXACTLY what you say — no more, no less.' },
      { icon: '🐛', title: 'Bugs Happen — That\'s OK!', desc: 'Mistakes in code are called "bugs." Even the best coders fix bugs all day! Finding and fixing them is called debugging 🔍' },
      { icon: '🚀', title: 'It Comes Alive!',            desc: 'When everything works, your creation runs! Code transforms into a working app, game, or website that real people can use. You built that! 💪' }
    ],
    funFact: '💡 Fun Fact: Minecraft was first coded by just ONE person — Markus "Notch" Persson — in a few days. You could build the next one! 🎮'
  }
};

function showHowItWorks(topic) {
  const data = HOW_IT_WORKS_DATA[topic];
  if (!data) return;

  const overlay = $('modalOverlay');
  const content = $('modalContent');
  if (!overlay || !content) return;

  let stepsHTML = '';
  data.steps.forEach((step, i) => {
    stepsHTML += `
      <div class="flow-step">
        <div class="flow-icon">${step.icon}</div>
        <div class="flow-text">
          <div class="flow-step-title">Step ${i + 1}: ${step.title}</div>
          <div class="flow-step-desc">${step.desc}</div>
        </div>
      </div>
      ${i < data.steps.length - 1 ? '<div class="flow-connector"><div class="connector-line"></div></div>' : ''}
    `;
  });

  content.innerHTML = `
    <div class="modal-title">${data.title}</div>
    <div class="modal-subtitle">${data.subtitle}</div>
    <div class="flow-diagram">${stepsHTML}</div>
    <div class="modal-fun-fact">${data.funFact}</div>
  `;

  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';

  // Award XP for using How It Works
  const hiwKey = `hiw-${topic}`;
  if (!state.completedTopics.has(hiwKey)) {
    state.completedTopics.add(hiwKey);
    addXP(10);
    setCardProgress(topic, 100, 'Completed! 🎉');
    saveState();
  }
}

function closeModal() {
  const overlay = $('modalOverlay');
  if (overlay) overlay.classList.remove('open');
  document.body.style.overflow = '';
}

// Close modal on overlay click (not on modal box click)
document.addEventListener('DOMContentLoaded', () => {
  const overlay = $('modalOverlay');
  if (overlay) {
    overlay.addEventListener('click', function(e) {
      if (e.target === overlay) closeModal();
    });
  }
});

// ─── CHATBOT ──────────────────────────────────
function openChat() {
  const panel = $('chatPanel');
  if (!panel) return;
  panel.classList.add('open');
  state.isChatOpen = true;
  const notif = $('fabNotif');
  if (notif) notif.style.display = 'none';
  setTimeout(() => {
    const input = $('chatInput');
    if (input) input.focus();
  }, 400);
  scrollChat();
}

function closeChat() {
  const panel = $('chatPanel');
  if (panel) panel.classList.remove('open');
  state.isChatOpen = false;
}

function handleChatKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
}

function sendQuick(text) {
  const input = $('chatInput');
  if (input) input.value = text;
  sendMessage();
  const qa = $('quickActions');
  if (qa) {
    qa.style.transition = 'opacity 0.3s ease';
    qa.style.opacity = '0';
    setTimeout(() => qa.style.display = 'none', 300);
  }
}

async function sendMessage() {
  const input = $('chatInput');
  const send  = $('chatSend');
  const text  = input?.value.trim();
  if (!text || state.isSending) return;

  input.value = '';
  state.isSending = true;
  if (send) send.disabled = true;

  appendUserMessage(text);

  state.chatCount++;
  if (state.chatCount >= 5)  checkBadge('curious');
  if (state.chatCount >= 10) checkBadge('chatterbox');
  if (state.chatCount % 5 === 0) addXP(5);

  state.chatHistory.push({ role: 'user', content: text });
  if (state.chatHistory.length > 20) {
    state.chatHistory = state.chatHistory.slice(-20);
  }

  const typingId = showTypingIndicator();

  try {
    const reply = await fetchAIResponse(text);
    removeTypingIndicator(typingId);
    appendBotMessage(reply);
    state.chatHistory.push({ role: 'assistant', content: reply });
  } catch (err) {
    removeTypingIndicator(typingId);
    appendBotMessage("Oops! Big Bro's brain got a tiny glitch 😅 Try asking me something else! I love curious questions 🚀");
  } finally {
    state.isSending = false;
    if (send) send.disabled = false;
    if (input) input.focus();
    saveState();
  }
}

// ─── AI API CALL ──────────────────────────────
async function fetchAIResponse(message) {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        history: state.chatHistory.slice(-10)
      }),
      signal: controller.signal
    });

    clearTimeout(timeout);
    if (!res.ok) throw new Error(`Server ${res.status}`);
    const data = await res.json();
    return data.response;
  } catch (err) {
    // Backend unavailable — use rich local fallback
    return getLocalFallback(message);
  }
}

// ─── LOCAL FALLBACK RESPONSES ─────────────────
function getLocalFallback(message) {
  const msg = message.toLowerCase();

  const rules = [
    {
      keys: ['hello', 'hi ', 'hey', 'sup', 'what\'s up'],
      reply: "Hey hey hey! 👋 Big Bro's in the house! What awesome tech thing are we learning today? AI? Coding? APIs? Robots? Let's GOOOO! 🚀✨"
    },
    {
      keys: ['ai', 'artificial intelligence'],
      reply: "AI = Artificial Intelligence! 🤖✨ It's teaching computers to be smart by showing them millions of examples. Like how you recognized dogs by seeing LOTS of dogs — AI does the same but waaaaay faster! 🐶💨"
    },
    {
      keys: ['api'],
      reply: "An API is like a waiter at a restaurant! 🍕 You (the app) tell the waiter (API) what you want. The waiter runs to the kitchen (server), grabs your food (data), and delivers it! Every app uses APIs — Spotify, YouTube, everything! 🎵"
    },
    {
      keys: ['machine learning', ' ml '],
      reply: "Machine Learning is teaching by example! 📊 Show AI 1,000 cat photos, 1,000 dog photos — now it can tell the difference! It learns patterns, just like you recognize your friend's face even in a dark photo 🐱🐶"
    },
    {
      keys: ['code', 'coding', 'programming', 'python', 'javascript'],
      reply: "Coding is writing instructions for computers! 💻 It's like a recipe — step by step, super precise. Miss a step? 🐛 Bug! Get it right? MAGIC! 🪄 Python is perfect for beginners — even 10-year-olds use it. Want to start? 🚀"
    },
    {
      keys: ['robot'],
      reply: "Robots follow instructions to do physical tasks! 🤖 Some build cars 🏎️, some explore Mars 🚀, some do surgery! With AI they're getting smarter every year. Future robots might be your best friends! 🤝"
    },
    {
      keys: ['internet'],
      reply: "The internet is a GIGANTIC spider web connecting billions of computers! 🌐🕸️ When you watch YouTube, data travels through underwater cables to reach you — in milliseconds! Faster than a blink! ⚡ Mind = blown? 🤯"
    },
    {
      keys: ['game', 'minecraft', 'roblox', 'fortnite'],
      reply: "Games are just CODE! 🎮 Every enemy, every coin, every level was typed by someone writing instructions. Minecraft was made by ONE person first! 😮 If you learn to code, you could build the next big game! 🏆"
    },
    {
      keys: ['why', 'how', 'what', 'explain'],
      reply: "Great question, future genius! 🔍✨ Curiosity is the #1 superpower of every scientist, coder, and inventor. The best discoveries start with exactly that question. Keep asking — Big Bro loves curious minds! 💪🧠"
    },
    {
      keys: ['smart', 'genius', 'intelligent'],
      reply: "You already ARE smart — you're learning about AI and tech! 🌟 Intelligence isn't what you know, it's how curious you are. And you're SUPER curious. That means you'll go far! 🚀"
    }
  ];

  for (const rule of rules) {
    if (rule.keys.some(k => msg.includes(k))) return rule.reply;
  }

  const generics = [
    "Hmm, that's a really interesting thought! 🤔✨ Every great invention started with someone asking a question just like that. Here's a fun fact: the first computer bug was an actual bug 🐛 — a moth stuck in a machine in 1947! Keep exploring!",
    "Big Bro loves your curiosity! 🧠💫 Did you know the internet was invented so scientists could share research? Now we use it for memes and cat videos — tech always surprises us! Keep asking questions! 🚀",
    "Ooh, Big Bro is connecting neurons! ⚡🧬 Everything digital — photos, music, games — is just 0s and 1s called binary. TWO digits create EVERY website, video, and app ever made. Isn't that wild? 🤯",
    "Great topic explorer vibes! 🌟 You know what makes a great coder? Not math skills — it's patience and creativity. Break big problems into tiny steps. That's literally all programming is! 🎯",
    "Big Bro tip: the best way to learn tech is to BUILD something! 🏗️ Start small — a webpage, a calculator, a quiz. Every big app you love started as a tiny project by a curious person just like you! 💪"
  ];

  return generics[Math.floor(Math.random() * generics.length)];
}

// ─── CHAT DOM HELPERS ─────────────────────────
function appendUserMessage(text) {
  const messages = $('chatMessages');
  if (!messages) return;

  const row = document.createElement('div');
  row.className = 'msg-row user-row';
  row.innerHTML = `
    <div class="msg-avatar user-avatar-sm">👦</div>
    <div class="msg-bubble user-bubble">${escapeHTML(text)}</div>
  `;
  messages.appendChild(row);
  scrollChat();
}

function appendBotMessage(text) {
  const messages = $('chatMessages');
  if (!messages) return;

  const row = document.createElement('div');
  row.className = 'msg-row';
  row.innerHTML = `
    <div class="msg-avatar bot-avatar-sm">🧠</div>
    <div class="msg-bubble bot-bubble"></div>
  `;
  messages.appendChild(row);
  scrollChat();

  // Typewriter effect
  const bubble = row.querySelector('.bot-bubble');
  typewriterEffect(bubble, text);
}

function typewriterEffect(el, text, speed = 16) {
  let i = 0;
  el.textContent = '';
  const tick = () => {
    if (i < text.length) {
      el.textContent += text[i++];
      scrollChat();
      setTimeout(tick, speed);
    }
  };
  tick();
}

let typingCounter = 0;
function showTypingIndicator() {
  const messages = $('chatMessages');
  if (!messages) return null;

  const id = `typing-${++typingCounter}`;
  const row = document.createElement('div');
  row.className = 'typing-row';
  row.id = id;
  row.innerHTML = `
    <div class="msg-avatar bot-avatar-sm">🧠</div>
    <div class="typing-dots">
      <div class="dot"></div>
      <div class="dot"></div>
      <div class="dot"></div>
    </div>
  `;
  messages.appendChild(row);
  scrollChat();
  return id;
}

function removeTypingIndicator(id) {
  if (!id) return;
  const el = $(id);
  if (el) el.remove();
}

function scrollChat() {
  const messages = $('chatMessages');
  if (messages) {
    requestAnimationFrame(() => {
      messages.scrollTop = messages.scrollHeight;
    });
  }
}

function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ─── SCROLL ANIMATIONS ────────────────────────
function initScrollAnimations() {
  const targets = document.querySelectorAll('.topic-card, .badge-card, .brain-node, .section-header');
  targets.forEach(el => el.classList.add('fade-up'));

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  targets.forEach(el => observer.observe(el));
}

// ─── PARTICLE CANVAS ─────────────────────────
function initParticles() {
  const canvas = $('particleCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W, H, particles = [];

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  function Particle() {
    this.reset = function() {
      this.x  = Math.random() * W;
      this.y  = Math.random() * H;
      this.vx = (Math.random() - 0.5) * 0.4;
      this.vy = (Math.random() - 0.5) * 0.4;
      this.r  = Math.random() * 1.5 + 0.4;
      this.a  = Math.random() * 0.5 + 0.1;
      this.color = Math.random() < 0.6
        ? `rgba(139,92,246,${this.a})`
        : `rgba(192,132,252,${this.a})`;
    };
    this.reset();

    this.update = function() {
      this.x += this.vx;
      this.y += this.vy;
      if (this.x < 0 || this.x > W) this.vx *= -1;
      if (this.y < 0 || this.y > H) this.vy *= -1;
    };

    this.draw = function() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
      ctx.fillStyle = this.color;
      ctx.fill();
    };
  }

  const COUNT = Math.min(window.innerWidth < 600 ? 60 : 120, 120);
  for (let i = 0; i < COUNT; i++) {
    particles.push(new Particle());
  }

  // Draw connecting lines between close particles
  function drawConnections() {
    const DIST = 100;
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < DIST) {
          const alpha = (1 - dist / DIST) * 0.08;
          ctx.beginPath();
          ctx.strokeStyle = `rgba(139,92,246,${alpha})`;
          ctx.lineWidth = 0.5;
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.stroke();
        }
      }
    }
  }

  function animate() {
    ctx.clearRect(0, 0, W, H);
    drawConnections();
    particles.forEach(p => { p.update(); p.draw(); });
    requestAnimationFrame(animate);
  }
  animate();
}

// ─── MASCOT EYE TRACKING ──────────────────────
function initMascotEyes() {
  const pupils = document.querySelectorAll('.pupil');
  if (!pupils.length) return;

  document.addEventListener('mousemove', (e) => {
    pupils.forEach(pupil => {
      const eye   = pupil.parentElement;
      const rect  = eye.getBoundingClientRect();
      const eyeX  = rect.left + rect.width / 2;
      const eyeY  = rect.top  + rect.height / 2;
      const angle = Math.atan2(e.clientY - eyeY, e.clientX - eyeX);
      const dist  = 3;
      const x = Math.cos(angle) * dist;
      const y = Math.sin(angle) * dist;
      pupil.style.transform = `translate(${x}px, ${y}px)`;
    });
  });
}

// ─── NAVIGATION HELPERS ───────────────────────
function scrollToTopics() {
  const el = $('topics');
  if (el) el.scrollIntoView({ behavior: 'smooth' });
}

// Active nav link highlighting on scroll
window.addEventListener('scroll', () => {
  const sections = ['topics', 'howItWorks', 'achievements'];
  const links    = document.querySelectorAll('.nav-link');

  let current = '';
  sections.forEach(id => {
    const el = $(id);
    if (!el) return;
    if (window.scrollY >= el.offsetTop - 100) current = id;
  });

  links.forEach(link => {
    link.classList.toggle('active', link.getAttribute('href') === `#${current}`);
  });
}, { passive: true });

// Ripple effect on buttons
document.addEventListener('click', function(e) {
  const btn = e.target.closest('button, .btn-primary, .btn-ghost');
  if (!btn) return;
  const ripple = document.createElement('span');
  const rect   = btn.getBoundingClientRect();
  const size   = Math.max(rect.width, rect.height);

  Object.assign(ripple.style, {
    position:  'absolute',
    width:     `${size}px`,
    height:    `${size}px`,
    left:      `${e.clientX - rect.left - size / 2}px`,
    top:       `${e.clientY - rect.top  - size / 2}px`,
    background: 'rgba(255,255,255,0.12)',
    borderRadius: '50%',
    transform: 'scale(0)',
    animation: 'rippleAnim 0.5s ease-out forwards',
    pointerEvents: 'none'
  });

  if (getComputedStyle(btn).position === 'static') {
    btn.style.position = 'relative';
  }
  btn.style.overflow = 'hidden';
  btn.appendChild(ripple);
  setTimeout(() => ripple.remove(), 600);
});

// Inject ripple keyframes once
(function() {
  const style = document.createElement('style');
  style.textContent = `
    @keyframes rippleAnim {
      to { transform: scale(2.5); opacity: 0; }
    }
    .nav-link.active { color: var(--clr-neon) !important; }
  `;
  document.head.appendChild(style);
})();