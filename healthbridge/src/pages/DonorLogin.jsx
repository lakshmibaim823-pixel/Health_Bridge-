import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Heart, Eye, EyeOff } from "lucide-react";
import { supabase } from "../lib/supabase";
import "./DonorLogin.css";

export default function DonorLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (loginError) throw loginError;

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profileError) throw profileError;

      if (profile?.role !== "donor") {
        await supabase.auth.signOut();
        throw new Error("This account is not registered as a donor.");
      }

      navigate("/donor-dashboard");
    } catch (err) {
      setError(err.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="donor-login-page">
      <div className="donor-login-left">
        <Heart size={55} />
        <h1>Welcome Back, Donor!</h1>
        <p>
          Your kindness can save lives. Login to view blood requests
          and help patients in need.
        </p>
        <div className="donor-login-heart">
          <Heart size={75} />
        </div>
      </div>

      <div className="donor-login-right">
        <form className="donor-login-form" onSubmit={handleSubmit}>
          <div className="donor-login-title">
            <Heart size={30} />
            <h2>Donor Login</h2>
            <p>Login to your Health Bridge account.</p>
          </div>

          {error && <p className="donor-login-error">{error}</p>}

          <label>Email Address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your registered email"
            required
          />

          <label>Password</label>
          <div className="donor-login-password">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label="Toggle password visibility"
            >
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>

          <button
            type="submit"
            className="donor-login-submit"
            disabled={loading}
          >
            {loading ? "Logging in..." : "Login as Donor"}
          </button>

          <p className="donor-login-link">
            New donor? <Link to="/donor-register">Register here</Link>
          </p>

          <p className="donor-login-link">
            <Link to="/">Back to Home</Link>
          </p>
        </form>
      </div>
    </div>
  );
}