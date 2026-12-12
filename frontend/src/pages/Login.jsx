import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

import {
  ArrowUpRight,
  ArrowLeft,
  Eye,
  EyeOff,
  LoaderCircle,
  AlertCircle
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../services/api";

import "../styles/auth.css";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(username, password);
      navigate("/dashboard", { replace: true });
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">

      <div className="auth-visual">

        <Link to="/" className="brand">
          nirmaan<span>.</span>
        </Link>

        <div className="architecture-art">
          <div className="tower tower-one" />
          <div className="tower tower-two" />
          <div className="tower tower-three" />
          <div className="art-orbit" />
        </div>

        <div className="auth-visual-copy">
          <span>THE NIRMAAN WORKSPACE</span>
          <h2>Better together.<br />Better built.</h2>
          <p>
            Every great construction project begins
            with a connected team.
          </p>
        </div>

      </div>

      <div className="auth-content">

        <Link to="/" className="back-link">
          <ArrowLeft size={17} /> Back to home
        </Link>

        <motion.div
          className="auth-form-container"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >

          <span className="auth-eyebrow">WELCOME BACK</span>

          <h1>Let's get to work.</h1>

          <p className="auth-description">
            Sign in to your construction workspace.
          </p>

          <form onSubmit={handleSubmit} className="auth-form">

            <label htmlFor="username">Username</label>

            <input
              id="username"
              placeholder="Enter your username"
              autoComplete="username"
              value={username}
              onChange={e => setUsername(e.target.value)}
              required
            />

            <label htmlFor="password">Password</label>

            <div className="password-field">

              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                autoComplete="current-password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />

              <button
                type="button"
                aria-label={
                  showPassword ? "Hide password" : "Show password"
                }
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword
                  ? <EyeOff size={19} />
                  : <Eye size={19} />}
              </button>

            </div>

            {error && (
              <div className="auth-error" role="alert">
                <AlertCircle size={18} />
                {error}
              </div>
            )}

            <button
              className="auth-submit"
              disabled={loading}
              type="submit"
            >
              {loading ? (
                <>
                  <LoaderCircle className="spinner" size={20} />
                  Signing in...
                </>
              ) : (
                <>
                  Sign in <ArrowUpRight size={20} />
                </>
              )}
            </button>

          </form>

          <p className="auth-switch">
            New engineer?{" "}
            <Link to="/register">Create an account</Link>
          </p>

          <div className="auth-note">
            Supervisors and owners receive their login
            credentials from their project engineer.
          </div>

        </motion.div>

        <div className="auth-footer">
          Nirmaan © {new Date().getFullYear()}
        </div>

      </div>

    </div>
  );
}