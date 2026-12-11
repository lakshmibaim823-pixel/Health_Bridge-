
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Hospital,
  User,
  Mail,
  Phone,
  MapPin,
  FileText,
  Building2,
  RefreshCw,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import "./HospitalProfile.css";

export default function HospitalProfile() {
  const navigate = useNavigate();

  const [hospital, setHospital] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadHospitalProfile();
  }, []);

  async function loadHospitalProfile() {
    try {
      setLoading(true);
      setError("");

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      const user = authData?.user;

      if (!user) {
        navigate("/hospital-login");
        return;
      }

      const { data, error: profileError } = await supabase
        .from("hospitals")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (profileError) throw profileError;

      if (!data) {
        setError("Hospital profile not found.");
        return;
      }

      setHospital(data);
    } catch (err) {
      setError(err.message || "Unable to load hospital profile.");
    } finally {
      setLoading(false);
    }
  }

  function ProfileItem({ icon: Icon, label, value }) {
    return (
      <div className="hospital-profile-item">
        <div className="hospital-profile-item-icon">
          <Icon size={20} />
        </div>

        <div>
          <span>{label}</span>
          <strong>{value || "Not provided"}</strong>
        </div>
      </div>
    );
  }

  return (
    <div className="hospital-profile-page">
      <div className="hospital-profile-container">

        <button
          className="hospital-profile-back"
          onClick={() => navigate("/hospital-dashboard")}
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <div className="hospital-profile-header">
          <div className="hospital-profile-header-icon">
            <Hospital size={35} />
          </div>

          <div>
            <h1>Hospital Profile</h1>
            <p>Your registered hospital information</p>
          </div>

          <button
            className="hospital-profile-refresh"
            onClick={loadHospitalProfile}
            title="Refresh profile"
          >
            <RefreshCw size={19} />
          </button>
        </div>

        {loading ? (
          <div className="hospital-profile-message">
            Loading hospital details...
          </div>
        ) : error ? (
          <div className="hospital-profile-error">
            {error}
          </div>
        ) : hospital ? (
          <>
            <div className="hospital-profile-card">
              <div className="hospital-profile-card-heading">
                <div>
                  <Building2 size={25} />
                  <h2>{hospital.hospital_name}</h2>
                </div>

                <span className="hospital-profile-status">
                  {hospital.verification_status || "Registered"}
                </span>
              </div>

              <p className="hospital-profile-description">
                Hospital registration information
              </p>

              <div className="hospital-profile-grid">

                <ProfileItem
                  icon={Hospital}
                  label="Hospital Name"
                  value={hospital.hospital_name}
                />

                <ProfileItem
                  icon={FileText}
                  label="Registration Number"
                  value={hospital.registration_number}
                />

                <ProfileItem
                  icon={Building2}
                  label="Hospital Type"
                  value={hospital.hospital_type}
                />

                <ProfileItem
                  icon={User}
                  label="Contact Person"
                  value={hospital.contact_person}
                />

                <ProfileItem
                  icon={Mail}
                  label="Hospital Email"
                  value={hospital.email}
                />

                <ProfileItem
                  icon={Phone}
                  label="Contact Number"
                  value={hospital.phone}
                />

                <ProfileItem
                  icon={MapPin}
                  label="Hospital Address"
                  value={hospital.address}
                />

                <ProfileItem
                  icon={MapPin}
                  label="City"
                  value={hospital.city}
                />

              </div>
            </div>
          </>
        ) : null}

      </div>
    </div>
  );
}
