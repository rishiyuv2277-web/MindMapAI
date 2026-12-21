import { useState, useEffect } from "react";
import "./App.css";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

const API = (
  import.meta.env.VITE_API_URL || "https://mindmapai-y8ci.onrender.com"
).replace(/\/$/, "");
const NETWORK_ERROR =
  "Could not reach the server. If it was idle it may still be waking up - wait about a minute and try again.";

// FastAPI returns `detail` as a string, or as a list for validation errors
function detailToMessage(detail, fallback) {
  if (!detail) return fallback;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((d) => {
        const field = Array.isArray(d.loc) ? d.loc[d.loc.length - 1] : "";
        return field ? `${field}: ${d.msg}` : d.msg;
      })
      .join(". ");
  }
  return fallback;
}
const MAX_DESCRIPTION = 6000;

const SAMPLE_PROMPTS = [
  {
    label: "Explain notes",
    topic: "Neural Networks",
    description:
      "A neural network has layers of neurons. Each neuron multiplies inputs by weights and adds a bias, then applies an activation function. Training adjusts the weights using backpropagation.",
  },
  {
    label: "Check a concept",
    topic: "Overfitting",
    description:
      "I think overfitting is when a model is too simple and cannot learn the pattern in the data. Please correct me if I am wrong.",
  },
  {
    label: "Topic only",
    topic: "Binary Search",
    description: "",
  },
];

function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function levelClass(level) {
  return `level-${String(level || "beginner").toLowerCase()}`;
}

function Markdown({ children }) {
  return (
    <div className="answer-text markdown-answer">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
      >
        {children || ""}
      </ReactMarkdown>
    </div>
  );
}
function App() {
  // ---------- AUTH ----------
  const [isAuthenticated, setIsAuthenticated] = useState(false);
const [authMode, setAuthMode] = useState("signin");
const [authName, setAuthName] = useState("");
const [authEmail, setAuthEmail] = useState("");
const [authPassword, setAuthPassword] = useState("");
const [showPassword, setShowPassword] = useState(false);
const [rememberMe, setRememberMe] = useState(true);

const [authLoading, setAuthLoading] = useState(false);
const [authToken, setAuthToken] = useState("");
const [currentUser, setCurrentUser] = useState(null);

  // "checking" | "waking" | "ready" | "down"  (Render free tier sleeps when idle)
  const [backendStatus, setBackendStatus] = useState("checking");

  // ---------- APP ----------
  const [studentName, setStudentName] = useState("");
  const [activeTab, setActiveTab] = useState("dashboard");

  const [topic, setTopic] = useState("");
  const [description, setDescription] = useState(""); // NEW: student's own content
  const [level, setLevel] = useState("beginner");

  const [loading, setLoading] = useState(false);
  const [loadingAction, setLoadingAction] = useState("");
  const [explanation, setExplanation] = useState("");
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [results, setResults] = useState(null);
  const [error, setError] = useState("");

  // ---------- PROGRESS (from /quiz-history and /student-progress) ----------
  const [history, setHistory] = useState([]);
  const [topicProgress, setTopicProgress] = useState([]);
  const [progressLoading, setProgressLoading] = useState(false);
  const [progressError, setProgressError] = useState("");

  async function loadProgress(name = studentName) {
    if (!name) return;

    setProgressLoading(true);
    setProgressError("");

    try {
      const encoded = encodeURIComponent(name);
      const [historyRes, progressRes] = await Promise.all([
        fetch(`${API}/quiz-history/${encoded}`),
        fetch(`${API}/student-progress/${encoded}`),
      ]);

      if (!historyRes.ok || !progressRes.ok) {
        throw new Error("Could not load your progress.");
      }

      setHistory(await historyRes.json());
      setTopicProgress(await progressRes.json());
    } catch (err) {
      setProgressError(
        err instanceof TypeError
          ? NETWORK_ERROR
          : err.message
      );
    } finally {
      setProgressLoading(false);
    }
  }

  // Wake the backend up as soon as the page opens
  useEffect(() => {
    let cancelled = false;
    async function wake() {
      for (let i = 0; i < 25 && !cancelled; i++) {
        try {
          const res = await fetch(`${API}/`, { cache: "no-store" });
          if (res.ok) {
            if (!cancelled) setBackendStatus("ready");
            return;
          }
        } catch {
          /* server asleep or unreachable, try again */
        }
        if (!cancelled) setBackendStatus("waking");
        await new Promise((r) => setTimeout(r, 4000));
      }
      if (!cancelled) setBackendStatus("down");
    }
    wake();
    return () => {
      cancelled = true;
    };
  }, []);

  // Restore a saved session after a page refresh ("Remember me")
  useEffect(() => {
    try {
      const store = localStorage.getItem("mindmap_token")
        ? localStorage
        : sessionStorage.getItem("mindmap_token")
        ? sessionStorage
        : null;
      if (!store) return;
      const token = store.getItem("mindmap_token");
      const user = JSON.parse(store.getItem("mindmap_user") || "null");
      const name = user?.username || user?.name;
      if (!token || !name) return;
      setAuthToken(token);
      setCurrentUser(user);
      setStudentName(name);
      setIsAuthenticated(true);
      loadProgress(name);
    } catch {
      /* ignore corrupted storage */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cursor spotlight on cards (purely visual)
  useEffect(() => {
    function onMove(e) {
      const card = e.target.closest?.(
        ".feature-card, .question-card, .review-card, .learning-card, .panel, .answer-card"
      );
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      card.style.setProperty("--my", `${e.clientY - rect.top}px`);
    }
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  // ---------- AUTH ----------
  async function handleAuth(event) {
  event.preventDefault();

  setError("");

  if (!authEmail.trim() || !authPassword.trim()) {
    setError("Please enter your email and password.");
    return;
  }

  if (authMode === "signup" && !authName.trim()) {
    setError("Please enter your name.");
    return;
  }

  setAuthLoading(true);

  try {
    const endpoint =
      authMode === "signup"
        ? `${API}/register`
        : `${API}/login`;

    const payload =
      authMode === "signup"
        ? {
            username: authName.trim(),
            email: authEmail.trim(),
            password: authPassword,
          }
        : {
            email: authEmail.trim(),
            password: authPassword,
          };

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      setError(
        detailToMessage(
          data.detail,
          `Authentication failed (server returned ${response.status}).`
        )
      );
      return;
    }

    // Store JWT token
    const token = data.access_token || data.token;

    if (!token) {
      throw new Error("Token was not returned by the backend.");
    }

    const user = data.user || {
      username: authName.trim() || authEmail.split("@")[0],
      email: authEmail.trim(),
    };

    // Remember me controls persistence
    if (rememberMe) {
      localStorage.setItem("mindmap_token", token);
      localStorage.setItem("mindmap_user", JSON.stringify(user));
    } else {
      sessionStorage.setItem("mindmap_token", token);
      sessionStorage.setItem("mindmap_user", JSON.stringify(user));
    }

    setAuthToken(token);
    setCurrentUser(user);

    const name = user.username || user.name;

    setStudentName(name);
    setIsAuthenticated(true);
    setActiveTab("dashboard");

    setAuthPassword("");
    setError("");

    loadProgress(name);

  } catch (err) {
    setError(
      err instanceof TypeError
        ? NETWORK_ERROR
        : err.message
    );
  } finally {
    setAuthLoading(false);
  }
}
function handleLogout() {
  localStorage.removeItem("mindmap_token");
  localStorage.removeItem("mindmap_user");

  sessionStorage.removeItem("mindmap_token");
  sessionStorage.removeItem("mindmap_user");

  setAuthToken("");
  setCurrentUser(null);
  setIsAuthenticated(false);

  setAuthMode("signin");
  setAuthPassword("");
  setAuthName("");
  setAuthEmail("");

  setExplanation("");
  setQuiz(null);
  setAnswers({});
  setResults(null);

  setTopic("");
  setDescription("");

  setHistory([]);
  setTopicProgress([]);
  setProgressError("");
  setError("");
}
  // ---------- SHARED HELPERS ----------
  function hasInput() {
    return topic.trim().length > 0 || description.trim().length > 0;
  }

  function buildPayload() {
    return {
      topic: topic.trim(),
      description: description.trim(),
      level,
    };
  }

  function applySample(sample) {
    setTopic(sample.topic);
    setDescription(sample.description);
    setError("");
  }

  function clearInputs() {
    setTopic("");
    setDescription("");
    setError("");
  }

  // ---------- EXPLAIN ----------
  async function handleExplain() {
    if (!hasInput()) {
      setError("Enter a topic or write a description first.");
      return;
    }

    setLoading(true);
    setLoadingAction("explain");
    setError("");
    setExplanation("");

    try {
      const response = await fetch(`${API}/explain`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload()),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.detail || "Failed to get explanation.");
      }

      setExplanation(
        typeof data === "string"
          ? data
          : data.explanation || data.response || JSON.stringify(data)
      );
      setActiveTab("learn");
    } catch (err) {
      setError(
        err instanceof TypeError
          ? NETWORK_ERROR
          : err.message
      );
    } finally {
      setLoading(false);
      setLoadingAction("");
    }
  }

  // ---------- GENERATE QUIZ ----------
  async function handleGenerateQuiz() {
    if (!hasInput()) {
      setError("Enter a topic or write a description before generating a quiz.");
      return;
    }

    setLoading(true);
    setLoadingAction("quiz");
    setError("");
    setQuiz(null);
    setAnswers({});
    setResults(null);

    try {
      const response = await fetch(`${API}/generate-quiz`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload()),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        console.error("Backend quiz error:", data);
        throw new Error(
          data.detail || `Quiz generation failed (${response.status})`
        );
      }

      if (!data.quiz_id || !Array.isArray(data.questions)) {
        throw new Error("Backend returned an invalid quiz format.");
      }

      setQuiz(data);
      setActiveTab("quiz");
    } catch (err) {
      console.error("Quiz generation error:", err);
      setError(
        err instanceof TypeError
          ? NETWORK_ERROR
          : err.message || "Unable to generate quiz."
      );
    } finally {
      setLoading(false);
      setLoadingAction("");
    }
  }

  // ---------- SUBMIT QUIZ ----------
  async function handleSubmitQuiz() {
    if (!quiz) {
      setError("Please generate a quiz first.");
      return;
    }

    if (Object.keys(answers).length !== quiz.questions.length) {
      setError(`Please answer all ${quiz.questions.length} questions before submitting.`);
      return;
    }

    setLoading(true);
    setLoadingAction("submit");
    setError("");

    try {
      const response = await fetch(`${API}/submit-quiz`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student_name: studentName || "Student",
          quiz_id: quiz.quiz_id,
          answers: answers,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.detail || "Quiz submission failed.");
      }

      setResults(data);
      setActiveTab("results");
      loadProgress();
    } catch (err) {
      console.error("Quiz submission error:", err);
      setError(err.message || "Unable to submit quiz.");
    } finally {
      setLoading(false);
      setLoadingAction("");
    }
  }

  function goToTab(tab) {
    setError("");
    setActiveTab(tab);
    if (tab === "progress") loadProgress();
  }

  // ---------- SHARED INPUT FORM (a function, not a component, so typing keeps focus) ----------
  function renderInputForm({ showExplain = true, showQuiz = true }) {
    return (
      <div className="learning-form">
        <div className="form-row">
          <div className="field">
            <label>Topic</label>
            <input
              type="text"
              placeholder="e.g. Neural Networks"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            />
          </div>
          <div className="field">
          <label>Level</label>
          <div className="level-toggle">
            {["beginner", "intermediate", "advanced"].map((option) => (
              <button
                type="button"
                key={option}
                className={level === option ? "active" : ""}
                onClick={() => setLevel(option)}
              >
                {option.charAt(0).toUpperCase() + option.slice(1)}
              </button>
            ))}
          </div>
          </div>
        </div>

        <div className="label-row">
          <label>
            Describe it in your own words <em>(optional)</em>
          </label>
          <span
            className={`char-count ${
              description.length > MAX_DESCRIPTION * 0.9 ? "near-limit" : ""
            }`}
          >
            {description.length} / {MAX_DESCRIPTION}
          </span>
        </div>

        <div className="content-box">
          <textarea
            rows={4}
            maxLength={MAX_DESCRIPTION}
            placeholder="Paste your notes, write what you already understand, or ask a question. The AI will build the explanation and quiz around it."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="content-box-footer">
            <div className="chip-row">
              {SAMPLE_PROMPTS.map((sample) => (
                <button
                  type="button"
                  key={sample.label}
                  className="chip"
                  onClick={() => applySample(sample)}
                >
                  ✦ {sample.label}
                </button>
              ))}
            </div>

            {(topic || description) && (
              <button type="button" className="chip chip-clear" onClick={clearInputs}>
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="action-buttons">
          {showExplain && (
            <button
              className="primary-button"
              onClick={handleExplain}
              disabled={loading}
            >
              {loading && loadingAction === "explain"
                ? "Generating..."
                : "Explain →"}
            </button>
          )}

          {showQuiz && (
            <button
              className="secondary-button"
              onClick={handleGenerateQuiz}
              disabled={loading}
            >
              {loading && loadingAction === "quiz"
                ? "Building quiz..."
                : "Generate Quiz"}
            </button>
          )}
        </div>
      </div>
    );
  }

  // ======================================================
  // AUTHENTICATION SCREEN
  // ======================================================
  if (!isAuthenticated) {
    return (
      <div className="auth-page">
        <div className="auth-background-glow"></div>
        <div className="blob blob-1"></div>
        <div className="blob blob-2"></div>

        <div className="auth-left">
          <div className="brand">
            <div className="brand-icon">M</div>
            <span>
              MindMap <strong>AI</strong>
            </span>
          </div>

          <div className="auth-hero">
            <span className="hero-tag">AI POWERED LEARNING</span>

            <h1>
              Learn smarter.
              <br />
              <span>Think deeper.</span>
            </h1>

            <p>
              Your personal AI learning assistant. Understand concepts,
              practice with quizzes, and improve your mastery every day.
            </p>

            <div className="hero-features">
              <div>
                <span className="feature-icon">✦</span>
                <span>Personalized AI explanations</span>
              </div>
              <div>
                <span className="feature-icon">⌘</span>
                <span>Smart quizzes built from your own notes</span>
              </div>
              <div>
                <span className="feature-icon">↗</span>
                <span>Adaptive learning experience</span>
              </div>
            </div>
          </div>

          <div className="auth-footer">
            © 2026 MindMap AI · Your learning journey starts here
          </div>
        </div>

        <div className="auth-right">
          <div className="auth-card">
            <div className="mobile-brand">
              <div className="brand-icon">M</div>
              <span>
                MindMap <strong>AI</strong>
              </span>
            </div>

            <div className="auth-heading">
              <h2>
                {authMode === "signin" ? "Welcome back" : "Create your account"}
              </h2>
              <p>
                {authMode === "signin"
                  ? "Sign in to continue your learning journey."
                  : "Start building your knowledge with MindMap AI."}
              </p>
            </div>

            <div className="auth-tabs">
              <button
                type="button"
                className={authMode === "signin" ? "active" : ""}
                onClick={() => {
                  setAuthMode("signin");
                  setError("");
                }}
              >
                Sign In
              </button>

              <button
                type="button"
                className={authMode === "signup" ? "active" : ""}
                onClick={() => {
                  setAuthMode("signup");
                  setError("");
                }}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleAuth}>
              {authMode === "signup" && (
                <div className="form-group">
                  <label>Full Name</label>
                  <input
                    type="text"
                    placeholder="Enter your full name"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                  />
                </div>
              )}

              <div className="form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Password</label>
                <div className="password-field">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="show-password"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {authMode === "signin" && (
                <div className="auth-options">
                  <label className="remember-label">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    Remember me
                  </label>
                  <span className="forgot-password">Forgot password?</span>
                </div>
              )}

              {backendStatus === "waking" && (
                <div
                  className="error-message"
                  style={{ borderColor: "#6366f1", color: "#c7d2fe", background: "rgba(99,102,241,0.12)" }}
                >
                  Waking up the server (free hosting sleeps when idle). This
                  can take up to a minute...
                </div>
              )}
              {backendStatus === "down" && (
                <div className="error-message">
                  The server is not responding. Check the backend logs on Render.
                </div>
              )}

              {error && <div className="error-message">{error}</div>}

             <button
  type="submit"
  className="auth-submit"
  disabled={authLoading}
>
  {authLoading
    ? "Please wait..."
    : authMode === "signin"
    ? "Sign In to MindMap AI"
    : "Create My Account"}

  {!authLoading && <span>→</span>}
</button>
            </form>

            <div className="auth-bottom">
              {authMode === "signin"
                ? "Don't have an account?"
                : "Already have an account?"}
              <button
                type="button"
                onClick={() =>
                  setAuthMode(authMode === "signin" ? "signup" : "signin")
                }
              >
                {authMode === "signin" ? "Sign up" : "Sign in"}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ======================================================
  // MAIN APP
  // ======================================================
  const answeredCount = Object.keys(answers).length;
  const totalQuestions = quiz?.questions?.length || 0;
  const progressPct = totalQuestions
    ? Math.round((answeredCount / totalQuestions) * 100)
    : 0;

  // History comes newest first from the backend
  const totalAttempts = history.length;
  const avgScore = totalAttempts
    ? Math.round(history.reduce((sum, item) => sum + item.percentage, 0) / totalAttempts)
    : 0;
  const bestScore = totalAttempts
    ? Math.max(...history.map((item) => item.percentage))
    : 0;
  const trend = history.slice(0, 8).reverse();
  const recentHistory = history.slice(0, 10);

  const navItems = [
    { id: "dashboard", icon: "⌂", label: "Dashboard" },
    { id: "learn", icon: "✦", label: "AI Tutor" },
    { id: "quiz", icon: "▤", label: "Practice Quiz" },
    { id: "results", icon: "◷", label: "Quiz Results" },
    { id: "progress", icon: "◈", label: "My Progress" },
  ];

  const tabTitles = {
    dashboard: "Dashboard",
    learn: "AI Tutor",
    quiz: "Practice Quiz",
    results: "Quiz Results",
    progress: "My Progress",
  };

  return (
    <div className="app-layout">
      <div className="blob blob-1"></div>
      <div className="blob blob-2"></div>

      {loading && (
        <div className="loading-overlay">
          <div className="loading-card">
            <div className="spinner"></div>
            <strong>
              {loadingAction === "explain" && "Your AI tutor is writing..."}
              {loadingAction === "quiz" && "Building your quiz..."}
              {loadingAction === "submit" && "Checking your answers..."}
            </strong>
            <small>This can take a few seconds.</small>
          </div>
        </div>
      )}

      <aside className="sidebar">
        <div className="brand sidebar-brand">
          <div className="brand-icon">M</div>
          <span>
            MindMap <strong>AI</strong>
          </span>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        {navItems.map((item) => (
          <button
            key={item.id}
            className={`nav-item ${activeTab === item.id ? "selected" : ""}`}
            onClick={() => goToTab(item.id)}
          >
            <span>{item.icon}</span> {item.label}
          </button>
        ))}

        <div className="sidebar-bottom">
          <div className="profile-card">
            <div className="avatar">{studentName.charAt(0).toUpperCase()}</div>
            <div>
              <strong>{studentName}</strong>
              <small>Student</small>
            </div>
          </div>

          <button className="logout-button" onClick={handleLogout}>
            ↪ Sign Out
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="breadcrumb">Workspace / </span>
            <strong>{tabTitles[activeTab]}</strong>
          </div>

          <div className="topbar-user">
            <span className="online-dot"></span>
            AI Learning Assistant
          </div>
        </header>

        {error && (
          <div className="error-message" role="alert">
            {error}
          </div>
        )}

        {/* ---------------- DASHBOARD ---------------- */}
        {activeTab === "dashboard" && (
          <section className="page-content">
            <div className="welcome-section">
              <div>
                <span className="hero-tag">YOUR PERSONAL LEARNING SPACE</span>
                <h1>
                  Welcome back, {studentName} <span>✦</span>
                </h1>
                <p>What would you like to understand today?</p>
              </div>

              {results?.student_progress && (
                <div className="mastery-card">
                  <small>Latest mastery</small>
                  <strong>{results.student_progress.mastery_level}</strong>
                  <span>
                    {results.student_progress.average_score}% avg ·{" "}
                    {results.student_progress.total_quizzes} quiz
                    {results.student_progress.total_quizzes === 1 ? "" : "zes"}
                  </span>
                </div>
              )}
            </div>

            {totalAttempts > 0 && (
              <div className="stat-strip">
                <div className="stat-tile">
                  <small>Quizzes taken</small>
                  <strong>{totalAttempts}</strong>
                </div>
                <div className="stat-tile">
                  <small>Average score</small>
                  <strong>{avgScore}%</strong>
                </div>
                <div className="stat-tile">
                  <small>Best score</small>
                  <strong>{bestScore}%</strong>
                </div>
                <div className="stat-tile">
                  <small>Topics studied</small>
                  <strong>{topicProgress.length}</strong>
                </div>
              </div>
            )}

            <div className="learning-card">
              <div className="learning-card-text">
                <span className="hero-tag">AI TUTOR</span>
                <h2>Make complex topics simple.</h2>
                <p>
                  Type a topic, or write your own description or notes. Get a
                  personalized explanation and a quiz that is built from what
                  you wrote.
                </p>

                <ul className="how-it-works">
                  <li><b>1</b><span>Add a topic and / or your notes</span></li>
                  <li><b>2</b><span>Read the AI explanation</span></li>
                  <li><b>3</b><span>Take the quiz and see your gaps</span></li>
                </ul>

                <div className="tip-box">
                  <strong>Tip</strong>
                  Pasting your class notes gives the most accurate quiz.
                </div>
              </div>

              {renderInputForm({ showExplain: true, showQuiz: true })}
            </div>

            <div className="feature-grid">
              <div className="feature-card">
                <div className="feature-icon">✦</div>
                <h3>AI Tutor</h3>
                <p>Understand topics through simple, personalized explanations.</p>
                <button onClick={() => goToTab("learn")}>Open Tutor →</button>
              </div>

              <div className="feature-card">
                <div className="feature-icon">▤</div>
                <h3>Smart Quiz</h3>
                <p>Test your knowledge with AI-generated questions.</p>
                <button onClick={() => goToTab("quiz")}>Start Practice →</button>
              </div>

              <div className="feature-card">
                <div className="feature-icon">↗</div>
                <h3>Adaptive Learning</h3>
                <p>Review your quiz feedback and identify topics to improve.</p>
                <button onClick={() => goToTab("progress")}>View Progress →</button>
              </div>
            </div>
          </section>
        )}

        {/* ---------------- AI TUTOR ---------------- */}
        {activeTab === "learn" && (
          <section className="page-content">
            <div className="section-heading">
              <span className="hero-tag">PERSONAL AI TUTOR</span>
              <h1>Learn a new concept</h1>
              <p>Ask your AI tutor to explain any topic or your own notes.</p>
            </div>

            <div className="panel">
              {renderInputForm({ showExplain: true, showQuiz: false })}
            </div>

            {explanation && (
              <div className="answer-card">
                <h2>✦ AI Explanation</h2>
                <Markdown>{explanation}</Markdown>

                <div className="inline-actions">
                  <button
                    className="primary-button"
                    onClick={handleGenerateQuiz}
                    disabled={loading}
                  >
                    Quiz me on this →
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* ---------------- QUIZ ---------------- */}
        {activeTab === "quiz" && (
          <section className="page-content">
            <div className="section-heading">
              <span className="hero-tag">KNOWLEDGE CHECK</span>
              <h1>Practice Quiz</h1>
              <p>Choose your answers and submit when you're ready.</p>
            </div>

            {!quiz ? (
              <div className="panel">
                {renderInputForm({ showExplain: false, showQuiz: true })}
              </div>
            ) : (
              <div className="quiz-container">
                <div className="quiz-header">
                  <div>
                    <h2>{quiz.topic || topic}</h2>
                    <span>
                      {answeredCount} of {totalQuestions} answered
                    </span>
                  </div>

                  <button
                    className="secondary-button small"
                    onClick={() => {
                      setQuiz(null);
                      setAnswers({});
                    }}
                  >
                    New quiz
                  </button>
                </div>

                <div className="progress-bar">
                  <div style={{ width: `${progressPct}%` }}></div>
                </div>

                {quiz.questions?.map((question, index) => (
                  <div className="question-card" key={index}>
                    <h3>
                      <span className="question-number">{index + 1}</span>
                      {question.question}
                    </h3>

                    <div className="options-list">
                      {Object.entries(question.options).map(([key, value]) => (
                        <label
                          className={`quiz-option ${
                            answers[index] === key ? "chosen" : ""
                          }`}
                          key={key}
                        >
                          <input
                            type="radio"
                            name={`question-${index}`}
                            value={key}
                            checked={answers[index] === key}
                            onChange={() =>
                              setAnswers({ ...answers, [index]: key })
                            }
                          />
                          <span className="option-letter">{key}</span>
                          <span>{value}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}

                <button
                  className="primary-button submit-quiz"
                  onClick={handleSubmitQuiz}
                  disabled={loading}
                >
                  {loading && loadingAction === "submit"
                    ? "Submitting..."
                    : "Submit Quiz"}
                </button>
              </div>
            )}
          </section>
        )}

        {/* ---------------- RESULTS ---------------- */}
        {activeTab === "results" && (
          <section className="page-content">
            {results ? (
              <div className="quiz-results-page">
                <div className="results-header">
                  <span className="results-badge">QUIZ COMPLETED</span>
                  <h1>Your Learning Report</h1>
                  <p>Here is your performance and personalized feedback.</p>
                </div>

                <div className="score-card">
                  <div
                    className="score-circle"
                    style={{ "--pct": `${results.percentage}%` }}
                  >
                    <span>{results.percentage}%</span>
                    <small>Score</small>
                  </div>

                  <div className="score-details">
                    <h2>{results.topic}</h2>
                    <p>
                      You answered {results.correct_answers} out of{" "}
                      {results.total_questions} questions correctly.
                    </p>

                    <div className="score-stats">
                      <span className="correct-stat">
                        ✓ {results.correct_answers} Correct
                      </span>
                      <span className="wrong-stat">
                        ✕ {results.incorrect_answers} Incorrect
                      </span>
                      {results.student_progress && (
                        <span className="level-stat">
                          ★ {results.student_progress.mastery_level}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <h2 className="review-title">Review Your Answers</h2>

                <div className="question-review-list">
                  {results.results?.map((item, index) => (
                    <div
                      className={`review-card ${
                        item.is_correct ? "answer-correct" : "answer-wrong"
                      }`}
                      key={index}
                    >
                      <div className="review-card-header">
                        <span className="question-number-label">
                          Question {index + 1}
                        </span>

                        <span
                          className={`answer-status ${
                            item.is_correct ? "status-correct" : "status-wrong"
                          }`}
                        >
                          {item.is_correct ? "✓ Correct" : "✕ Incorrect"}
                        </span>
                      </div>

                      <h3>{item.question}</h3>

                      <div className="answer-box">
                        <p>
                          <strong>Your answer:</strong>{" "}
                          {item.your_answer
                            ? `${item.your_answer}. ${item.your_answer_text || ""}`
                            : "Not answered"}
                        </p>
                        <p>
                          <strong>Correct answer:</strong>{" "}
                          {item.correct_answer}. {item.correct_answer_text}
                        </p>
                      </div>

                      <div className="explanation-box">
                        <h4>💡 Explanation</h4>
                        <Markdown>{item.explanation}</Markdown>
                      </div>

                      {!item.is_correct && item.personalized_feedback && (
                        <div className="ai-feedback-box">
                          <h4>🤖 AI Tutor Feedback</h4>
                          {item.predicted_misconception && (
                            <span className="misconception-tag">
                              Possible misconception: {item.predicted_misconception}
                            </span>
                          )}
                          <Markdown>{item.personalized_feedback}</Markdown>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="recommendation-card">
                  <h2>🎯 Your Next Learning Step</h2>
                  <Markdown>{results.adaptive_recommendation}</Markdown>
                </div>

                <button
                  className="primary-button"
                  onClick={() => {
                    setQuiz(null);
                    setAnswers({});
                    setResults(null);
                    goToTab("quiz");
                  }}
                >
                  Take Another Quiz →
                </button>

                <button
                  className="secondary-button results-progress-link"
                  onClick={() => goToTab("progress")}
                >
                  View My Progress
                </button>
              </div>
            ) : (
              <div className="panel empty-state">
                <div className="empty-orb">▤</div>
                <h2>No quiz results yet</h2>
                <p>Complete a quiz to view your performance here.</p>
                <button
                  className="primary-button"
                  onClick={() => goToTab("quiz")}
                >
                  Start a Quiz →
                </button>
              </div>
            )}
          </section>
        )}

        {/* ---------------- PROGRESS ---------------- */}
        {activeTab === "progress" && (
          <section className="page-content">
            <div className="section-heading">
              <span className="hero-tag">YOUR JOURNEY</span>
              <h1>My Progress</h1>
              <p>Track your quiz history and topic mastery over time.</p>
            </div>

            {progressError && (
              <div className="error-message" role="alert">
                {progressError}{" "}
                <button className="retry-link" onClick={() => loadProgress()}>
                  Retry
                </button>
              </div>
            )}

            {progressLoading && totalAttempts === 0 ? (
              <div className="panel empty-state">
                <div className="spinner"></div>
                <p>Loading your progress...</p>
              </div>
            ) : totalAttempts === 0 ? (
              <div className="panel empty-state">
                <div className="empty-orb">◈</div>
                <h2>No quizzes taken yet</h2>
                <p>Take your first quiz and your progress will show up here.</p>
                <button className="primary-button" onClick={() => goToTab("quiz")}>
                  Start a Quiz →
                </button>
              </div>
            ) : (
              <>
                <div className="stat-strip">
                  <div className="stat-tile">
                    <small>Quizzes taken</small>
                    <strong>{totalAttempts}</strong>
                  </div>
                  <div className="stat-tile">
                    <small>Average score</small>
                    <strong>{avgScore}%</strong>
                  </div>
                  <div className="stat-tile">
                    <small>Best score</small>
                    <strong>{bestScore}%</strong>
                  </div>
                  <div className="stat-tile">
                    <small>Topics studied</small>
                    <strong>{topicProgress.length}</strong>
                  </div>
                </div>

                <div className="progress-grid">
                  <div className="panel">
                    <h2 className="panel-title">Topic mastery</h2>

                    <div className="topic-list">
                      {topicProgress.map((item) => (
                        <div className="topic-card" key={item.topic}>
                          <div className="topic-card-top">
                            <strong>{item.topic}</strong>
                            <span className={`mastery-pill ${levelClass(item.mastery_level)}`}>
                              {item.mastery_level}
                            </span>
                          </div>

                          <div className="meter">
                            <div style={{ width: `${Math.min(item.average_score, 100)}%` }}></div>
                          </div>

                          <small>
                            {item.average_score}% average · {item.total_quizzes} quiz
                            {item.total_quizzes === 1 ? "" : "zes"}
                          </small>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="panel">
                    <h2 className="panel-title">Recent scores</h2>

                    <div className="trend-bars">
                      {trend.map((item) => (
                        <div
                          className="trend-col"
                          key={item.id}
                          title={`${item.topic}: ${item.percentage}%`}
                        >
                          <span className="trend-value">{Math.round(item.percentage)}%</span>
                          <div className="trend-track">
                            <div style={{ height: `${Math.max(item.percentage, 4)}%` }}></div>
                          </div>
                        </div>
                      ))}
                    </div>
                    <small className="trend-caption">Oldest to newest</small>
                  </div>
                </div>

                <div className="panel">
                  <h2 className="panel-title">Quiz history</h2>

                  <div className="history-list">
                    {recentHistory.map((item) => (
                      <div className="history-item" key={item.id}>
                        <div className="history-main">
                          <strong>{item.topic}</strong>
                          <small>{formatDate(item.created_at)}</small>
                        </div>

                        {item.misconception && (
                          <span className="misconception-tag">{item.misconception}</span>
                        )}

                        <span className="history-score">
                          {item.score}/{item.total_questions}
                        </span>

                        <span
                          className={`score-pill ${
                            item.percentage >= 70 ? "good" : item.percentage >= 40 ? "mid" : "low"
                          }`}
                        >
                          {Math.round(item.percentage)}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

export default App;