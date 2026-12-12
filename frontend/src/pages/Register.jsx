
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

import {
  ArrowLeft,
  ArrowUpRight,
  LoaderCircle,
  AlertCircle,
  Eye,
  EyeOff
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../services/api";

import "../styles/auth.css";

export default function Register() {
  const { register, login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    username: "",
    password: "",
    registration_code: ""
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function handleChange(event) {
    setForm({
      ...form,
      [event.target.name]: event.target.value
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      await register(form);
    } catch (error) {
      setError(getErrorMessage(error));
      setLoading(false);
      return;
    }

    try {
      await login(form.username, form.password);
      navigate("/dashboard", { replace: true });
    } catch {
      navigate("/login", { replace: true });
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
          <span>BUILD YOUR NEXT CHAPTER</span>
          <h2>Great work.<br />Starts here.</h2>
          <p>
            Create your workspace and take control
            of your construction projects.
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

          <span className="auth-eyebrow">
            ENGINEER REGISTRATION
          </span>

          <h1>Start building.</h1>

          <p className="auth-description">
            Create your Nirmaan engineer account.
          </p>

          <form className="auth-form" onSubmit={handleSubmit}>

            <label htmlFor="name">Full name</label>

            <input
              id="name"
              name="name"
              placeholder="Your full name"
              autoComplete="name"
              value={form.name}
              onChange={handleChange}
              maxLength={100}
              required
            />

            <label htmlFor="username">Username</label>

            <input
              id="username"
              name="username"
              placeholder="Choose a username"
              autoComplete="username"
              value={form.username}
              onChange={handleChange}
              minLength={3}
              maxLength={100}
              required
            />

            <label htmlFor="password">Password</label>

            <div className="password-field">

              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="At least 8 characters"
                autoComplete="new-password"
                value={form.password}
                onChange={handleChange}
                minLength={8}
                maxLength={128}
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

            <label htmlFor="registration_code">
              Engineer registration code
            </label>

            <input
              id="registration_code"
              name="registration_code"
              type="password"
              placeholder="Enter your private registration code"
              autoComplete="off"
              value={form.registration_code}
              onChange={handleChange}
              maxLength={128}
              required
            />

            <p className="auth-description">
              Contact the administrator for your registration code.
            </p>

            {error && (
              <div className="auth-error" role="alert">
                <AlertCircle size={18} />
                {error}
              </div>
            )}

            <button
              type="submit"
              className="auth-submit"
              disabled={loading}
            >
              {loading ? (
                <>
                  <LoaderCircle className="spinner" size={20} />
                  Creating account...
                </>
              ) : (
                <>
                  Create workspace <ArrowUpRight size={20} />
                </>
              )}
            </button>

          </form>

          <p className="auth-switch">
            Already have an account?{" "}
            <Link to="/login">Sign in</Link>
          </p>

        </motion.div>

        <div className="auth-footer">
          Nirmaan &copy; {new Date().getFullYear()}
        </div>

      </div>

    </div>
  );
}
