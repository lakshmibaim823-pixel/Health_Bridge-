import { useState } from "react";
import { Link } from "react-router-dom";
import {
  HeartPulse,
  Hospital,
  User,
  Mail,
  Phone,
  MapPin,
  Lock,
  Eye,
  EyeOff,
  Building2,
  FileText,
  ShieldCheck,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import "./Register.css";

export default function HospitalRegister() {
  const [form, setForm] = useState({
    hospital_name: "",
    registration_number: "",
    hospital_type: "",
    contact_person: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    password: "",
    confirm_password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function handleChange(e) {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  }

  async function handleRegister(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (form.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (form.password !== form.confirm_password) {
      setError("Passwords do not match.");
      return;
    }

    if (!/^[0-9]{10}$/.test(form.phone)) {
      setError("Please enter a valid 10-digit contact number.");
      return;
    }

    setLoading(true);

    try {
      const { data, error: signupError } =
        await supabase.auth.signUp({
          email: form.email.trim(),
          password: form.password,
          options: {
            data: {
              role: "hospital",
              full_name: form.contact_person.trim(),
              hospital_name: form.hospital_name.trim(),
              registration_number: form.registration_number.trim(),
              hospital_type: form.hospital_type,
              contact_person: form.contact_person.trim(),
              phone: form.phone.trim(),
              address: form.address.trim(),
              city: form.city.trim(),
            },
          },
        });

      if (signupError) throw signupError;

      if (data.user && data.user.identities?.length === 0) {
        throw new Error("An account with this email may already exist.");
      }

      if (!data.user) {
        throw new Error("Hospital registration could not be completed.");
      }

      if (data.session) {
        await supabase.auth.signOut();
      }

      setSuccess(
        data.session
          ? "Hospital account created successfully. Please log in."
          : "Registration successful! Please verify your email before logging in."
      );

      setForm({
        hospital_name: "",
        registration_number: "",
        hospital_type: "",
        contact_person: "",
        email: "",
        phone: "",
        address: "",
        city: "",
        password: "",
        confirm_password: "",
      });
    } catch (err) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="register-page">
      <Link to="/" className="register-back-home">
        ← Back to Home
      </Link>

      <div className="register-container">
        <section className="register-left">
          <div className="register-brand">
            <HeartPulse size={38} />
            <h2>
              Health<span>Bridge</span>
            </h2>
          </div>

          <div className="register-illustration">
            <Hospital size={90} strokeWidth={1.3} />
          </div>

          <h2>Join HealthBridge as a Hospital</h2>

          <p>
            Connect with blood donors, manage emergency
            requirements and become part of a healthcare
            community dedicated to saving lives.
          </p>

          <div className="register-benefit">
            <ShieldCheck size={20} />
            Secure Hospital Registration
          </div>
        </section>

        <section className="register-right">
          <form onSubmit={handleRegister}>
            <div className="register-heading">
              <div className="register-icon">
                <Building2 size={29} />
              </div>

              <h1>Hospital Registration</h1>
              <p>Create your hospital account.</p>
            </div>

            {error && (
              <div className="register-error">{error}</div>
            )}

            {success && (
              <div className="register-success">{success}</div>
            )}

            <div className="register-fields">
              <div className="register-field">
                <label>Hospital Name *</label>
                <div className="register-input">
                  <Hospital size={18} />
                  <input
                    name="hospital_name"
                    placeholder="Enter hospital name"
                    value={form.hospital_name}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="register-field">
                <label>Registration Number</label>
                <div className="register-input">
                  <FileText size={18} />
                  <input
                    name="registration_number"
                    placeholder="Enter registration number"
                    value={form.registration_number}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="register-field">
                <label>Hospital Type *</label>
                <select
                  name="hospital_type"
                  value={form.hospital_type}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select hospital type</option>
                  <option value="Government">Government Hospital</option>
                  <option value="Private">Private Hospital</option>
                  <option value="Multi-Speciality">Multi-Speciality Hospital</option>
                  <option value="Clinic">Clinic</option>
                  <option value="Blood Bank">Blood Bank</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="register-field">
                <label>Contact Person *</label>
                <div className="register-input">
                  <User size={18} />
                  <input
                    name="contact_person"
                    placeholder="Enter contact person's name"
                    value={form.contact_person}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="register-field">
                <label>Hospital Email *</label>
                <div className="register-input">
                  <Mail size={18} />
                  <input
                    type="email"
                    name="email"
                    placeholder="hospital@example.com"
                    value={form.email}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="register-field">
                <label>Contact Number *</label>
                <div className="register-input">
                  <Phone size={18} />
                  <input
                    type="tel"
                    name="phone"
                    placeholder="10-digit contact number"
                    value={form.phone}
                    onChange={handleChange}
                    maxLength={10}
                    required
                  />
                </div>
              </div>

              <div className="register-field">
                <label>Hospital Address *</label>
                <div className="register-input">
                  <MapPin size={18} />
                  <input
                    name="address"
                    placeholder="Enter full address"
                    value={form.address}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="register-field">
                <label>City *</label>
                <div className="register-input">
                  <MapPin size={18} />
                  <input
                    name="city"
                    placeholder="Enter city"
                    value={form.city}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="register-field">
                <label>Password *</label>
                <div className="register-input register-password">
                  <Lock size={18} />
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    placeholder="Minimum 8 characters"
                    value={form.password}
                    onChange={handleChange}
                    minLength={8}
                    required
                  />
                  <button
                    type="button"
                    className="register-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div className="register-field">
                <label>Confirm Password *</label>
                <div className="register-input register-password">
                  <Lock size={18} />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirm_password"
                    placeholder="Confirm your password"
                    value={form.confirm_password}
                    onChange={handleChange}
                    minLength={8}
                    required
                  />
                  <button
                    type="button"
                    className="register-toggle"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    aria-label="Toggle confirm password visibility"
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="register-submit"
              disabled={loading}
            >
              {loading ? "Creating Account..." : "Create Hospital Account"}
            </button>

            <div className="register-login">
              Already have an account?
              <Link to="/hospital-login"> Login Here</Link>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}