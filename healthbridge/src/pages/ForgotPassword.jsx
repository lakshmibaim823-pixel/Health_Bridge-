
import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Mail, CheckCircle } from "lucide-react";
import { supabase } from "../lib/supabase";
import "./ForgotPassword.css";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!email.trim()) {
      setError("Please enter your registered email address.");
      return;
    }

    try {
      setLoading(true);

      const { error: resetError } =
        await supabase.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo: `${window.location.origin}/update-password`,
          }
        );

      if (resetError) throw resetError;

      setSuccess(
        "Password reset instructions have been sent if this email is registered. Please check your inbox."
      );
    } catch (err) {
      console.error("Password reset error:", err);
      setError(err.message || "Unable to send password reset email.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="forgot-password-page">
      <div className="forgot-password-card">

        <div className="forgot-password-icon">
          <Mail size={30} />
        </div>

        <h1>Forgot Password?</h1>

        <p className="forgot-subtitle">
          Enter your registered email address to receive
          password reset instructions.
        </p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="reset-email">Email Address</label>

          <div className="forgot-input-wrapper">
            <Mail size={19} />
            <input
              id="reset-email"
              type="email"
              placeholder="Enter your registered email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          {error && (
            <div className="forgot-error">
              {error}
            </div>
          )}

          {success && (
            <div className="forgot-success">
              <CheckCircle size={18} />
              {success}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="forgot-submit-button"
          >
            {loading ? "Sending..." : "Send Reset Link"}
          </button>
        </form>

        <Link to="/hospital-login" className="forgot-back-link">
          <ArrowLeft size={17} />
          Back to Hospital Login
        </Link>

      </div>
    </div>
  );
}
