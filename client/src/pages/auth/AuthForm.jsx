import React, { useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Eye, EyeOff, ArrowRight, KeyRound, AlertCircle } from "../../components/AnimatedIcons";
import { toast } from "react-toastify";
import { useAuth } from "../../context/AuthContext";
import { useViewNavigate } from "../../utils/useViewNavigate";

function computeStrength(password) {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  return score;
}

export default function AuthForm({ mode = "login", role = "user" }) {
  const isRegister = mode === "register";
  const isAdmin = role === "admin";
  const { loginUser, registerUser, loginAdmin, registerAdmin } = useAuth();
  const viewNavigate = useViewNavigate();
  const location = useLocation();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const emailRef = useRef(null);
  const usernameRef = useRef(null);
  const passwordRef = useRef(null);

  const validateField = (field, value) => {
    if (field === "username" && isRegister) {
      if (!value || value.trim().length < 3) return "Username must be at least 3 characters.";
    }
    if (field === "email") {
      if (!value || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Enter a valid email address.";
    }
    if (field === "password") {
      if (!value) return "Password is required.";
      if (isRegister && value.length < 8) return "Password must be at least 8 characters.";
    }
    return "";
  };

  const handleBlur = (field, value) => {
    const msg = validateField(field, value);
    setErrors((prev) => ({ ...prev, [field]: msg }));
  };

  const fillDemo = () => {
    setErrors({});
    setServerError("");
    if (isAdmin) {
      setEmail("admin@imovies.app");
      setPassword("AdminPass@123");
    } else {
      setEmail("sarah@imovies.app");
      setPassword("MovieFan@123");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");

    const nextErrors = {
      ...(isRegister ? { username: validateField("username", username) } : {}),
      email: validateField("email", email),
      password: validateField("password", password),
    };

    const hasError = Object.values(nextErrors).some(Boolean);
    setErrors(nextErrors);
    if (hasError) {
      if (nextErrors.username) usernameRef.current?.focus();
      else if (nextErrors.email) emailRef.current?.focus();
      else if (nextErrors.password) passwordRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      if (isAdmin) {
        if (isRegister) {
          await registerAdmin({ username, email, password });
        } else {
          await loginAdmin({ email, password });
        }
        toast.success(isRegister ? "Admin account created!" : "Welcome back, Director.");
        viewNavigate(location.state?.from || "/admin", { replace: true });
      } else {
        if (isRegister) {
          await registerUser({ username, email, password, phone });
        } else {
          await loginUser({ email, password });
        }
        toast.success(isRegister ? "Account ready! Pick a movie." : "Signed in to iMovies.");
        viewNavigate(location.state?.from || "/home", { replace: true });
      }
    } catch (err) {
      const msg = err.response?.data?.message || "Authentication failed. Please check your credentials.";
      setServerError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const strength = computeStrength(password);
  const strengthLabels = ["Weak", "Fair", "Good", "Strong"];
  const strengthColors = ["#ef4444", "#f59e0b", "#38bdf8", "#22c55e"];

  return (
    <div
      className="surface-card"
      style={{
        padding: "clamp(1.5rem, 3vw, 2.25rem)",
        background: "rgba(10, 11, 16, 0.32)",
        backdropFilter: "blur(16px) saturate(135%)",
        WebkitBackdropFilter: "blur(16px) saturate(135%)",
        border: "none",
        borderRadius: "24px",
        boxShadow: "0 20px 56px rgba(0, 0, 0, 0.45)",
      }}
    >
      <div style={{ marginBottom: "1.5rem" }}>
        <div className="eyebrow-label" style={{ marginBottom: "0.55rem", color: "#f1f5f9" }}>
          {isAdmin ? "ADMIN ACCESS" : "MEMBER ACCESS"}
        </div>
        <h1 tabIndex={-1} style={{ fontSize: "1.85rem", fontWeight: 700, marginBottom: "0.35rem" }}>
          {isRegister
            ? isAdmin
              ? "Register Admin Studio"
              : "Create your account"
            : isAdmin
              ? "Admin Sign In"
              : "Welcome back"}
        </h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "0.92rem", margin: 0 }}>
          {isRegister
            ? "Join iMovies for instant seat booking and digital tickets."
            : "Sign in with your email and password to continue."}
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          aria-live="polite"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.6rem",
            padding: "0.75rem 0.9rem",
            marginBottom: "1.1rem",
            borderRadius: 8,
            background: "rgba(229, 9, 20, 0.14)",
            border: "1px solid rgba(229, 9, 20, 0.5)",
            color: "#ff8c93",
            fontSize: "0.87rem",
          }}
        >
          <AlertCircle size={17} style={{ flexShrink: 0 }} />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        {isRegister && (
          <div className="form-field">
            <label htmlFor="auth-username" className="form-label">
              Username <span aria-hidden="true" style={{ color: "var(--red-primary)" }}>*</span>
            </label>
            <input
              ref={usernameRef}
              id="auth-username"
              name="username"
              type="text"
              className="form-input"
              placeholder="e.g. sarah_cinema"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (errors.username) setErrors((p) => ({ ...p, username: "" }));
              }}
              onBlur={(e) => handleBlur("username", e.target.value)}
              autoComplete="nickname"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              aria-invalid={Boolean(errors.username)}
              aria-describedby={errors.username ? "err-username" : undefined}
              required
            />
            {errors.username && (
              <span id="err-username" className="field-error">
                {errors.username}
              </span>
            )}
          </div>
        )}

        <div className="form-field">
          <label htmlFor="auth-email" className="form-label">
            Email address <span aria-hidden="true" style={{ color: "var(--red-primary)" }}>*</span>
          </label>
          <input
            ref={emailRef}
            id="auth-email"
            name="email"
            type="email"
            className="form-input"
            placeholder={isAdmin ? "admin@imovies.app" : "you@example.com"}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors((p) => ({ ...p, email: "" }));
            }}
            onBlur={(e) => handleBlur("email", e.target.value)}
            autoComplete="username"
            spellCheck={false}
            enterKeyHint="next"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "err-email" : undefined}
            required
          />
          {errors.email && (
            <span id="err-email" className="field-error">
              {errors.email}
            </span>
          )}
        </div>

        {isRegister && !isAdmin && (
          <div className="form-field">
            <label htmlFor="auth-phone" className="form-label">
              Phone number <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>(optional)</span>
            </label>
            <input
              id="auth-phone"
              name="phone"
              type="tel"
              className="form-input"
              placeholder="+1 555 204 8810"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoComplete="tel"
              enterKeyHint="next"
            />
          </div>
        )}

        <div className="form-field">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <label htmlFor="auth-password" className="form-label">
              Password <span aria-hidden="true" style={{ color: "var(--red-primary)" }}>*</span>
            </label>
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-pressed={showPassword}
              aria-label={showPassword ? "Hide password" : "Show password"}
              style={{
                background: "none",
                border: "none",
                color: "var(--text-secondary)",
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                fontSize: "0.8rem",
                cursor: "pointer",
                padding: "2px 4px",
              }}
            >
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          <input
            ref={passwordRef}
            id="auth-password"
            name="password"
            type={showPassword ? "text" : "password"}
            className="form-input"
            placeholder="••••••••"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) setErrors((p) => ({ ...p, password: "" }));
            }}
            onBlur={(e) => handleBlur("password", e.target.value)}
            autoComplete={isRegister ? "new-password" : "current-password"}
            minLength={isRegister ? 8 : undefined}
            enterKeyHint="done"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "err-password" : "hint-password"}
            required
          />
          {isRegister && (
            <div id="hint-password" style={{ marginTop: 4 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 4, height: 4 }}>
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    style={{
                      borderRadius: 99,
                      background:
                        password.length > 0 && idx < strength
                          ? strengthColors[Math.max(0, strength - 1)]
                          : "rgba(255,255,255,0.1)",
                      transition: "background-color 200ms ease",
                    }}
                  />
                ))}
              </div>
              <span style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>
                Minimum 8 characters {password.length > 0 ? `• Strength: ${strengthLabels[Math.max(0, strength - 1)]}` : ""}
              </span>
            </div>
          )}
          {errors.password && (
            <span id="err-password" className="field-error">
              {errors.password}
            </span>
          )}
        </div>

        <button type="submit" className="btn btn-red btn-lg" style={{ width: "100%", marginTop: "0.4rem" }} disabled={submitting}>
          {submitting
            ? "Authenticating..."
            : isRegister
              ? isAdmin
                ? "Create Admin Account"
                : "Create Account"
              : isAdmin
                ? "Sign In to Studio"
                : "Sign In"}
          <ArrowRight size={17} />
        </button>

        {!isRegister && (
          <button
            type="button"
            className="btn btn-white btn-sm"
            onClick={fillDemo}
            style={{ width: "100%", marginTop: "0.75rem" }}
          >
            <KeyRound size={15} />
            {isAdmin ? "Use Demo Admin (admin@imovies.app)" : "Use Demo Account (sarah@imovies.app)"}
          </button>
        )}
      </form>

      <div
        style={{
          marginTop: "1.5rem",
          paddingTop: "1.2rem",
          borderTop: "1px solid var(--border-subtle)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.75rem",
          fontSize: "0.88rem",
          color: "var(--text-secondary)",
        }}
      >
        <span>{isRegister ? "Already registered?" : "New to iMovies?"}</span>
        <Link
          to={isAdmin ? (isRegister ? "/admin/login" : "/admin/register") : isRegister ? "/login" : "/register"}
          className="btn btn-white-outline btn-sm"
        >
          {isRegister ? "Sign In Instead" : "Create Account"}
        </Link>
      </div>
    </div>
  );
}

