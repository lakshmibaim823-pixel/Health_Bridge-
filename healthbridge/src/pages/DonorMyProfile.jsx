
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  UserCircle,
  Droplet,
  Mail,
  Phone,
  MapPin,
  Calendar,
  RefreshCw,
  Pencil,
  Save,
  X,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import "./DonorMyProfile.css";

export default function DonorMyProfile() {
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [formData, setFormData] = useState({
    full_name: "",
    phone: "",
    address: "",
    blood_group: "",
  });

  useEffect(() => {
    loadProfile();
  }, []);

  async function loadProfile() {
    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      const user = authData?.user;

      if (!user) {
        navigate("/donor-login");
        return;
      }

      // Fetch donor information including date of birth.
      const { data: donor, error: donorError } =
        await supabase
          .from("donors")
          .select(
            "id, user_id, blood_group, address, date_of_birth"
          )
          .eq("user_id", user.id)
          .single();

      if (donorError) throw donorError;

      // Fetch personal information.
      const { data: profileData, error: profileError } =
        await supabase
          .from("profiles")
          .select("id, full_name, email, phone")
          .eq("id", user.id)
          .maybeSingle();

      if (profileError) throw profileError;

      const loadedProfile = {
        full_name:
          profileData?.full_name ||
          user.user_metadata?.full_name ||
          user.user_metadata?.name ||
          "Donor",

        email:
          profileData?.email ||
          user.email ||
          "Not available",

        phone: profileData?.phone || "",

        address: donor.address || "",

        blood_group: donor.blood_group || "",

        date_of_birth: donor.date_of_birth || "",
      };

      setProfile(loadedProfile);

      setFormData({
        full_name: loadedProfile.full_name,
        phone: loadedProfile.phone,
        address: loadedProfile.address,
        blood_group: loadedProfile.blood_group,
      });

    } catch (err) {
      console.error("Donor profile error:", err);
      setError(err.message || "Unable to load donor profile.");
    } finally {
      setLoading(false);
    }
  }

  function handleChange(e) {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function formatDate(dateValue) {
    if (!dateValue) return "Not available";

    const date = new Date(dateValue + "T00:00:00");

    if (Number.isNaN(date.getTime())) {
      return "Not available";
    }

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  }

  async function saveProfile() {
    try {
      if (!formData.full_name.trim()) {
        setError("Please enter your full name.");
        return;
      }

      if (!formData.blood_group) {
        setError("Please select your blood group.");
        return;
      }

      setSaving(true);
      setError("");
      setSuccess("");

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      const user = authData?.user;

      if (!user) {
        navigate("/donor-login");
        return;
      }

      // Update personal information.
      const profileUpdate = {
        full_name: formData.full_name.trim(),
        phone: formData.phone.trim(),
      };

      const { error: profileUpdateError } =
        await supabase
          .from("profiles")
          .update(profileUpdate)
          .eq("id", user.id);

      if (profileUpdateError) throw profileUpdateError;

      // Update donor information.
      const donorUpdate = {
        address: formData.address.trim(),
        blood_group: formData.blood_group,
      };

      const { error: donorUpdateError } =
        await supabase
          .from("donors")
          .update(donorUpdate)
          .eq("user_id", user.id);

      if (donorUpdateError) throw donorUpdateError;

      setProfile((previous) => ({
        ...previous,
        full_name: formData.full_name.trim(),
        phone: formData.phone.trim(),
        address: formData.address.trim(),
        blood_group: formData.blood_group,
      }));

      setEditing(false);
      setSuccess("Profile updated successfully!");

    } catch (err) {
      console.error("Profile update error:", err);
      setError(err.message || "Unable to update profile.");
    } finally {
      setSaving(false);
    }
  }

  function cancelEditing() {
    setEditing(false);
    setError("");
    setSuccess("");

    if (profile) {
      setFormData({
        full_name: profile.full_name || "",
        phone: profile.phone || "",
        address: profile.address || "",
        blood_group: profile.blood_group || "",
      });
    }
  }

  return (
    <div className="donor-profile-page">
      <div className="donor-profile-container">

        <button
          className="donor-profile-back"
          onClick={() => navigate("/donor-dashboard")}
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <header className="donor-profile-header">
          <div>
            <h1>My Profile</h1>
            <p>
              View and manage your personal and donor information.
            </p>
          </div>

          <button
            className="donor-profile-refresh"
            onClick={loadProfile}
            disabled={loading || saving}
          >
            <RefreshCw size={18} />
            Refresh
          </button>
        </header>

        {error && (
          <div className="donor-profile-error">
            {error}
          </div>
        )}

        {success && (
          <div className="donor-profile-success">
            {success}
          </div>
        )}

        {loading ? (
          <div className="donor-profile-loading">
            Loading your profile...
          </div>
        ) : profile ? (
          <>

            <section className="donor-profile-banner">

              <div className="donor-profile-avatar">
                <UserCircle size={55} />
              </div>

              <div>
                <h2>{profile.full_name}</h2>
                <p>Registered Blood Donor</p>
              </div>

              <span className="donor-profile-blood-badge">
                <Droplet size={18} />
                {profile.blood_group || "Blood group not set"}
              </span>

            </section>

            <section className="donor-profile-card">

              <div className="donor-profile-card-heading">
                <h2>Personal Information</h2>

                {!editing ? (
                  <button
                    className="donor-profile-edit"
                    onClick={() => {
                      setError("");
                      setSuccess("");
                      setEditing(true);
                    }}
                  >
                    <Pencil size={17} />
                    Edit Profile
                  </button>
                ) : (
                  <div className="donor-profile-edit-actions">

                    <button
                      className="donor-profile-save"
                      onClick={saveProfile}
                      disabled={saving}
                    >
                      <Save size={17} />
                      {saving ? "Saving..." : "Save"}
                    </button>

                    <button
                      className="donor-profile-cancel"
                      onClick={cancelEditing}
                      disabled={saving}
                    >
                      <X size={17} />
                      Cancel
                    </button>

                  </div>
                )}
              </div>

              {editing ? (
                <div className="donor-profile-edit-grid">

                  <label>
                    Full Name
                    <input
                      name="full_name"
                      type="text"
                      value={formData.full_name}
                      onChange={handleChange}
                      placeholder="Enter your full name"
                    />
                  </label>

                  <label>
                    Contact Number
                    <input
                      name="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="Enter phone number"
                    />
                  </label>

                  <label>
                    Blood Group
                    <select
                      name="blood_group"
                      value={formData.blood_group}
                      onChange={handleChange}
                    >
                      <option value="">Select Blood Group</option>

                      {[
                        "A+", "A-", "B+", "B-",
                        "AB+", "AB-", "O+", "O-",
                      ].map((group) => (
                        <option key={group} value={group}>
                          {group}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Address
                    <textarea
                      name="address"
                      value={formData.address}
                      onChange={handleChange}
                      placeholder="Enter your address"
                      rows={3}
                    />
                  </label>

                  <p className="donor-profile-email-note">
                    Email address: {profile.email}
                    <br />
                    Date of Birth: {formatDate(profile.date_of_birth)}
                    <br />
                    Email and Date of Birth cannot be edited.
                  </p>

                </div>
              ) : (
                <div className="donor-profile-grid">

                  <div className="donor-profile-field">
                    <UserCircle size={21} />
                    <div>
                      <span>Full Name</span>
                      <strong>{profile.full_name}</strong>
                    </div>
                  </div>

                  <div className="donor-profile-field">
                    <Mail size={21} />
                    <div>
                      <span>Email Address</span>
                      <strong>{profile.email}</strong>
                    </div>
                  </div>

                  <div className="donor-profile-field">
                    <Calendar size={21} />
                    <div>
                      <span>Date of Birth</span>
                      <strong>
                        {formatDate(profile.date_of_birth)}
                      </strong>
                    </div>
                  </div>

                  <div className="donor-profile-field">
                    <Phone size={21} />
                    <div>
                      <span>Contact Number</span>
                      <strong>
                        {profile.phone || "Not available"}
                      </strong>
                    </div>
                  </div>

                  <div className="donor-profile-field">
                    <Droplet size={21} />
                    <div>
                      <span>Blood Group</span>
                      <strong>
                        {profile.blood_group || "Not available"}
                      </strong>
                    </div>
                  </div>

                  <div className="donor-profile-field">
                    <MapPin size={21} />
                    <div>
                      <span>Address</span>
                      <strong>
                        {profile.address || "Not available"}
                      </strong>
                    </div>
                  </div>

                </div>
              )}

            </section>
          </>
        ) : null}

      </div>
    </div>
  );
}
