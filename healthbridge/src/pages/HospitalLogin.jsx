import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import {
  HeartPulse,
  Hospital,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  ShieldCheck
} from "lucide-react";
import "./Login.css";

function HospitalLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      const role = data.user?.user_metadata?.role;

      if (role !== "hospital") {
        await supabase.auth.signOut();
        throw new Error("This account is not registered as a hospital account.");
      }

      navigate("/hospital-dashboard");
    } catch (err) {
      setError(err.message || "Unable to login. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">

      <Link to="/" className="back-home">
        <ArrowLeft size={18} /> Back to Home
      </Link>

      <div className="login-container">

        <div className="login-left">
          <div className="login-brand">
            <HeartPulse size={38} />
            <h2>Health<span>Bridge</span></h2>
          </div>

          <div className="login-illustration">
            <Hospital size={95} strokeWidth={1.3} />
          </div>

          <h2>Welcome, Healthcare Partner!</h2>
          <p>
            Connect with blood donors, manage emergency
            requests and help save lives through HealthBridge.
          </p>

          <div className="login-security">
            <ShieldCheck size={19} />
            Secure Hospital Access
          </div>
        </div>

        <div className="login-right">

          <div className="login-heading">
            <div className="login-icon hospital-login-icon">
              <Hospital size={30} />
            </div>

            <h1>Hospital Login</h1>
            <p>Sign in to your hospital account</p>
          </div>

          <form onSubmit={handleLogin}>

            <label>Hospital Email Address</label>
            <div className="login-input">
              <Mail size={19} />
              <input
                type="email"
                placeholder="Enter hospital email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <label>Password</label>
            <div className="login-input">
              <Lock size={19} />
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>

            <div className="forgot-password">
              <Link to="/forgot-password">Forgot Password?</Link>
            </div>

            {error && <div className="login-error">{error}</div>}

            <button
              type="submit"
              className="login-submit"
              disabled={loading}
            >
              {loading ? "Signing in..." : "Login to Hospital Portal"}
              {!loading && <ArrowRight size={18} />}
            </button>

          </form>

          <div className="login-divider">
            <span>New to HealthBridge?</span>
          </div>

          <Link to="/hospital-register" className="create-account">
            Create Hospital Account
          </Link>

          <p className="login-footer">
            By continuing, you agree to use HealthBridge responsibly.
          </p>

        </div>
      </div>
    </div>
  );
}

export default HospitalLogin;