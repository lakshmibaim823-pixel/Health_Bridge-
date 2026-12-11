
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Heart,
  UserPlus,
  Eye,
  EyeOff,
  MapPin,
  Droplet,
  Calendar,
  Weight,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import "./DonorRegister.css";

const groups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

function calculateAge(dateOfBirth) {
  if (!dateOfBirth) return null;

  const birthDate = new Date(`${dateOfBirth}T00:00:00`);
  const today = new Date();

  if (
    Number.isNaN(birthDate.getTime()) ||
    birthDate > today
  ) {
    return null;
  }

  let age = today.getFullYear() - birthDate.getFullYear();

  const monthDifference = today.getMonth() - birthDate.getMonth();

  if (
    monthDifference < 0 ||
    (monthDifference === 0 && today.getDate() < birthDate.getDate())
  ) {
    age--;
  }

  return age;
}

function getDateLimit(years) {
  const date = new Date();
  date.setFullYear(date.getFullYear() - years);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function DonorRegister() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    blood_group: "",
    location: "",
    date_of_birth: "",
    weight_kg: "",
    gender: "",
    password: "",
    confirmPassword: "",
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  function change(e) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function submit(e) {
    e.preventDefault();

    setMessage("");
    setMessageType("");

    if (!/^[0-9]{10}$/.test(form.phone)) {
      setMessage("Enter a valid 10-digit phone number.");
      setMessageType("error");
      return;
    }

    if (!form.date_of_birth) {
      setMessage("Please enter your date of birth.");
      setMessageType("error");
      return;
    }

    // Donor age eligibility: 18 to 65 years.
    const age = calculateAge(form.date_of_birth);

    if (age === null || age < 18 || age > 65) {
      setMessage(
        "Sorry! Only donors aged between 18 and 65 years can register."
      );
      setMessageType("error");
      return;
    }

    // Minimum donor weight validation.
    const weight = Number(form.weight_kg);

    if (!Number.isFinite(weight) || weight < 45) {
      setMessage("Minimum donor weight must be 45 kg.");
      setMessageType("error");
      return;
    }

    if (weight > 300) {
      setMessage("Please enter a valid weight.");
      setMessageType("error");
      return;
    }

    if (form.password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      setMessageType("error");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setMessage("Passwords do not match.");
      setMessageType("error");
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: form.email.trim(),
        password: form.password,
        options: {
          data: {
            role: "donor",
            full_name: form.full_name.trim(),
            phone: form.phone,
            blood_group: form.blood_group,
            location: form.location.trim(),
            date_of_birth: form.date_of_birth,
            weight_kg: weight,
            gender: form.gender,
          },
        },
      });

      if (error) throw error;

      if (!data.user) {
        throw new Error("Registration could not be completed.");
      }

      if (data.session) {
        await supabase.auth.signOut();
      }

      setMessage(
        data.session
          ? "Registration successful! Please login."
          : "Registration successful! Please verify your email before logging in."
      );

      setMessageType("success");

      setForm({
        full_name: "",
        email: "",
        phone: "",
        blood_group: "",
        location: "",
        date_of_birth: "",
        weight_kg: "",
        gender: "",
        password: "",
        confirmPassword: "",
      });

      setTimeout(() => navigate("/donor-login"), 3000);

    } catch (err) {
      console.error("Donor registration error:", err);
      setMessage(err.message || "Registration failed.");
      setMessageType("error");

    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="donor-register-page">

      <section className="donor-register-left">
        <Heart size={55} />

        <h1>Become a Life Saver</h1>

        <p>
          Your blood donation can give someone another chance at life.
          Join Health Bridge and connect with patients who need help.
        </p>

        <div className="donor-register-feature">
          <Droplet size={21} />
          Donate Blood, Save Lives
        </div>

        <div className="donor-register-feature">
          <UserPlus size={21} />
          Connect With Hospitals
        </div>
      </section>

      <section className="donor-register-right">

        <form className="donor-register-form" onSubmit={submit}>

          <div className="donor-register-heading">
            <UserPlus size={30} />
            <h2>Donor Registration</h2>
            <p>Create your Health Bridge donor account.</p>
          </div>

          {message && (
            <div className={`donor-register-message ${messageType}`}>
              {message}
            </div>
          )}

          <div className="donor-register-grid">

            <div className="donor-register-field">
              <label>Full Name *</label>
              <input
                name="full_name"
                value={form.full_name}
                onChange={change}
                placeholder="Enter your full name"
                required
              />
            </div>

            <div className="donor-register-field">
              <label>Email Address *</label>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={change}
                placeholder="Enter your email"
                required
              />
            </div>

            <div className="donor-register-field">
              <label>Phone Number *</label>
              <input
                type="tel"
                name="phone"
                value={form.phone}
                onChange={change}
                placeholder="10-digit mobile number"
                maxLength={10}
                pattern="[0-9]{10}"
                required
              />
            </div>

            <div className="donor-register-field">
              <label>Blood Group *</label>
              <select
                name="blood_group"
                value={form.blood_group}
                onChange={change}
                required
              >
                <option value="">Select blood group</option>
                {groups.map((group) => (
                  <option key={group} value={group}>
                    {group}
                  </option>
                ))}
              </select>
            </div>

            <div className="donor-register-field">
              <label>Location / City *</label>
              <div className="donor-register-input-icon">
                <MapPin size={17} />
                <input
                  name="location"
                  value={form.location}
                  onChange={change}
                  placeholder="Enter your city"
                  required
                />
              </div>
            </div>

            <div className="donor-register-field">
              <label>Date of Birth *</label>
              <div className="donor-register-input-icon">
                <Calendar size={17} />
                <input
                  type="date"
                  name="date_of_birth"
                  value={form.date_of_birth}
                  onChange={change}
                  min={getDateLimit(65)}
                  max={getDateLimit(18)}
                  required
                />
              </div>
              <small>Eligible age: 18 to 65 years</small>
            </div>

            <div className="donor-register-field">
              <label>Weight (kg) *</label>
              <div className="donor-register-input-icon">
                <Weight size={17} />
                <input
                  type="number"
                  name="weight_kg"
                  value={form.weight_kg}
                  onChange={change}
                  placeholder="Enter weight in kg"
                  min="45"
                  max="300"
                  step="0.1"
                  required
                />
              </div>
              <small>Minimum required weight: 45 kg</small>
            </div>

            <div className="donor-register-field">
              <label>Gender *</label>
              <select
                name="gender"
                value={form.gender}
                onChange={change}
                required
              >
                <option value="">Select gender</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </div>

            <div className="donor-register-field">
              <label>Password *</label>
              <div className="donor-register-password">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={form.password}
                  onChange={change}
                  placeholder="Minimum 8 characters"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="donor-register-field">
              <label>Confirm Password *</label>
              <div className="donor-register-password">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirmPassword"
                  value={form.confirmPassword}
                  onChange={change}
                  placeholder="Confirm your password"
                  required
                />
                <button
                  type="button"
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
            className="donor-register-submit"
            disabled={loading}
          >
            {loading ? "Creating Account..." : "Register as Donor"}
          </button>

          <p className="donor-register-login">
            Already registered? <Link to="/donor-login">Login here</Link>
          </p>

          <p className="donor-register-login">
            <Link to="/">Back to Home</Link>
          </p>

        </form>
      </section>
    </div>
  );
}
