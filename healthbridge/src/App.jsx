import { Link, Routes, Route } from "react-router-dom";

import HospitalRegister from "./pages/HospitalRegister";
import HospitalDashboard from "./pages/HospitalDashboard";
import HospitalCreateRequest from "./pages/HospitalCreateRequest";
import HospitalResponses from "./pages/HospitalResponses";
import HospitalNotifications from "./pages/HospitalNotifications";
import HospitalProfile from "./pages/HospitalProfile";
import HospitalEmergencyRequests from "./pages/HospitalEmergencyRequests";
import DonorDonationHistory from "./pages/DonorDonationHistory";
import ForgotPassword from "./pages/ForgotPassword";
import DonorBloodRequests from "./pages/DonorBloodRequests";
import DonorMyResponses from "./pages/DonorMyResponses";
import DonorMyProfile from "./pages/DonorMyProfile";
import DonorCertificates from "./pages/DonorCertificates";
import VerifyDonationCertificate from "./pages/VerifyDonationCertificate";
import HospitalBloodRequests from "./pages/HospitalBloodRequests";
import DonorRegister from "./pages/DonorRegister";
import DonorLogin from "./pages/DonorLogin";
import DonorDashboard from "./pages/DonorDashboard";
import DonorLiveTracking from "./pages/DonorLiveTracking";
import Notifications from "./pages/Notifications";
import DonorNotifications from "./pages/DonorNotifications";
import HospitalLogin from "./pages/HospitalLogin";

import {
  HeartPulse,
  Hospital,
  Droplet,
  ShieldCheck,
  MapPin,
  ArrowRight,
  HeartHandshake,
  Activity,
} from "lucide-react";

import "./App.css";

// HOME PAGE
function Home() {
  return (
    <div className="home-page">

      {/* Navigation */}
      <nav className="navbar">
        <Link to="/" className="brand">
          <div className="brand-icon">
            <HeartPulse size={30} />
          </div>

          <span>
            Health <span className="brand-green">Bridge</span>
          </span>
        </Link>

        <div className="nav-links">
          <a href="#about">About</a>
          <a href="#features">Features</a>
          <a href="#portals">Get Started</a>
        </div>

        <Link to="/hospital-login" className="nav-button">
          Login <ArrowRight size={16} />
        </Link>
      </nav>

      {/* Hero Section */}
      <section className="hero" id="about">
        <div className="hero-content">

          <div className="hero-badge">
            <HeartPulse size={16} />
            Connecting Communities to Better Healthcare
          </div>

          <h1>
            Connecting Lives,
            <span>Saving Lives.</span>
          </h1>

          <p>
            Health Bridge connects hospitals and blood donors
            through one platform. Find blood donors, send
            emergency requests and make a difference.
          </p>

          <div className="hero-buttons">
            <a href="#portals" className="primary-button">
              Get Started <ArrowRight size={18} />
            </a>

            <a href="#features" className="secondary-button">
              Explore Features
            </a>
          </div>

          <div className="hero-trust">
            <ShieldCheck size={19} />
            Secure Healthcare Community
          </div>

        </div>

        {/* Hero Illustration */}
        <div className="hero-visual">

          <div className="hero-circle">
            <HeartPulse size={120} strokeWidth={1.3} />
          </div>

          <div className="floating-card card-one">
            <Droplet color="#E34B55" size={24} />

            <div>
              <strong>Blood Donation</strong>
              <small>Give the gift of life</small>
            </div>
          </div>

          <div className="floating-card card-two">
            <HeartHandshake color="#159B68" size={25} />

            <div>
              <strong>Healthcare for All</strong>
              <small>Connected communities</small>
            </div>
          </div>

        </div>
      </section>

      {/* Portal Section */}
      <section className="portal-section" id="portals">

        <div className="section-heading">
          <span>GET STARTED</span>
          <h2>Choose Your Portal</h2>
          <p>
            Select how you want to connect with Health Bridge.
          </p>
        </div>

        <div className="portal-container">

          {/* Hospital Portal */}
          <div className="portal-card hospital-card">

            <div className="portal-icon hospital-icon">
              <Hospital size={36} />
            </div>

            <h3>Hospital Portal</h3>

            <p>
              Manage emergency blood requests, find matching
              donors and track donation responses.
            </p>

            <ul>
              <li>Send emergency blood requests</li>
              <li>Find nearby blood donors</li>
              <li>Track donor journeys</li>
              <li>Manage hospital information</li>
            </ul>

            <Link
              to="/hospital-login"
              className="portal-button hospital-button"
            >
              Hospital Login <ArrowRight size={18} />
            </Link>

            <div className="register-link">
              New hospital?
              <Link to="/hospital-register"> Create Account</Link>
            </div>

          </div>

          {/* Donor Portal */}
          <div className="portal-card donor-card">

            <div className="portal-icon donor-icon">
              <Droplet size={36} />
            </div>

            <h3>Blood Donor Portal</h3>

            <p>
              Help people in emergencies, accept blood requests
              and participate in health camps.
            </p>

            <ul>
              <li>View emergency blood requests</li>
              <li>Accept or reject requests</li>
              <li>Track your donation journey</li>
              <li>View donation and camp history</li>
            </ul>

            <Link
              to="/donor-login"
              className="portal-button donor-button"
            >
              Donor Login <ArrowRight size={18} />
            </Link>

            <div className="register-link">
              New donor?
              <Link to="/donor-register"> Create Account</Link>
            </div>

          </div>

        </div>
      </section>

      {/* Features Section */}
      <section className="features-section" id="features">

        <div className="section-heading">
          <span>OUR SERVICES</span>
          <h2>Making Healthcare Accessible</h2>
          <p>
            Everything hospitals and donors need in one place.
          </p>
        </div>

        <div className="features-grid">

          <div className="feature-card">
            <Droplet size={32} color="#E34B55" />
            <h3>Emergency Blood Requests</h3>
            <p>
              Connect hospitals with matching blood donors.
            </p>
          </div>

          <div className="feature-card">
            <MapPin size={32} color="#2878B8" />
            <h3>Live Location Tracking</h3>
            <p>
              Share donation journey location with consent.
            </p>
          </div>

          <div className="feature-card">
            <Activity size={32} color="#159B68" />
            <h3>Donation Participation</h3>
            <p>
              Track completed donations and health camp attendance.
            </p>
          </div>

        </div>
      </section>

      {/* Footer */}
      <footer className="footer">

        <div className="brand footer-brand">
          <HeartPulse size={25} />

          <span>
            Health <span className="brand-green">Bridge</span>
          </span>
        </div>

        <p>
          Connecting Communities to Better Healthcare.
        </p>

        <small>
          © 2026 Health Bridge. All rights reserved.
        </small>

      </footer>

    </div>
  );
}

// APPLICATION ROUTES
function AppLayout() {
  return (
    <div className="healthbridge-app">

      <Routes>

        {/* Home */}
        <Route path="/" element={<Home />} />
        <Route path="/home" element={<Home />} />

        {/* Hospital Routes */}
        <Route
          path="/hospital-login"
          element={<HospitalLogin />}
        />

        <Route
          path="/hospital-register"
          element={<HospitalRegister />}
        />

        <Route
          path="/hospital-dashboard"
          element={<HospitalDashboard />}
        />

        <Route
          path="/hospital-create-request"
          element={<HospitalCreateRequest />}
        />

        <Route
          path="/hospital-responses"
          element={<HospitalResponses />}
        />

        <Route
          path="/hospital-emergency-requests"
          element={<HospitalEmergencyRequests />}
        />

        <Route
          path="/hospital-blood-requests"
          element={<HospitalBloodRequests />}
        />

        <Route
          path="/hospital-notifications"
          element={<HospitalNotifications />}
        />

        <Route
          path="/hospital-profile"
          element={<HospitalProfile />}
        />

        {/* Donor Routes */}
        <Route
          path="/donor-donation-history"
          element={<DonorDonationHistory />}
        />

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route
          path="/donor-blood-requests"
          element={<DonorBloodRequests />}
        />

        <Route
          path="/donor-my-responses"
          element={<DonorMyResponses />}
        />

        <Route
          path="/donor-my-profile"
          element={<DonorMyProfile />}
        />

        <Route
          path="/donor-certificates"
          element={<DonorCertificates />}
        />

        <Route
          path="/verify-certificate/:token"
          element={<VerifyDonationCertificate />}
        />

        <Route
          path="/donor-register"
          element={<DonorRegister />}
        />

        <Route
          path="/donor-login"
          element={<DonorLogin />}
        />

        <Route
          path="/donor-dashboard"
          element={<DonorDashboard />}
        />

        <Route
          path="/donor-live-tracking"
          element={<DonorLiveTracking />}
        />

        <Route
          path="/notifications"
          element={<Notifications />}
        />

        <Route
          path="/donor-notifications"
          element={<DonorNotifications />}
        />

      </Routes>

    </div>
  );
}

export default AppLayout;
