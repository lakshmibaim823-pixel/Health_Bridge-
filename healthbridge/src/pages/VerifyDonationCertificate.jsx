
import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { ShieldCheck, ShieldAlert, Award } from "lucide-react";
import { supabase } from "../lib/supabase";
import "./VerifyDonationCertificate.css";

function VerifyDonationCertificate() {
  const { token } = useParams();

  const [certificate, setCertificate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    verifyCertificate();
  }, [token]);

  const verifyCertificate = async () => {
    setLoading(true);
    setError("");
    setCertificate(null);

    try {
      const { data, error } = await supabase.rpc(
        "verify_donation_certificate",
        { p_token: token }
      );

      if (error) throw error;

      if (!data || data.length === 0) {
        setError("Certificate not found. This certificate could not be verified.");
      } else {
        setCertificate(data[0]);
      }
    } catch (err) {
      console.error("Certificate verification error:", err);
      setError("Unable to verify this certificate. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  const formatTime = (time) => {
    if (!time) return "Not available";

    return new Date(time).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  return (
    <div className="verify-certificate-page">
      <div className="verify-certificate-card">
        <div className="verify-brand">
          <Award size={35} />
          <h2>HealthBridge</h2>
        </div>

        <h1>Certificate Verification</h1>

        {loading && <p>Verifying certificate...</p>}

        {!loading && error && (
          <div className="verification-status invalid">
            <ShieldAlert size={42} />
            <h2>Verification Failed</h2>
            <p>{error}</p>
          </div>
        )}

        {!loading && certificate && (
          <>
            <div
              className={`verification-status ${
                certificate.certificate_status === "VALID"
                  ? "valid"
                  : "invalid"
              }`}
            >
              {certificate.certificate_status === "VALID" ? (
                <ShieldCheck size={45} />
              ) : (
                <ShieldAlert size={45} />
              )}

              <h2>
                {certificate.certificate_status === "VALID"
                  ? "Valid Certificate"
                  : certificate.certificate_status === "REVOKED"
                  ? "Certificate Revoked"
                  : "Invalid Certificate"}
              </h2>

              <p>
                {certificate.certificate_status === "VALID"
                  ? "This certificate is authentic and has been verified by HealthBridge."
                  : "This certificate is not currently valid."}
              </p>
            </div>

            <div className="verified-details">
              <h3>Donation Details</h3>

              <p>
                <strong>Donor Name:</strong> {certificate.donor_name}
              </p>

              <p>
                <strong>Hospital:</strong> {certificate.hospital_name}
              </p>

              <p>
                <strong>Blood Donated:</strong>{" "}
                {certificate.units_donated} unit(s)
              </p>

              <p>
                <strong>Donation Date:</strong>{" "}
                {formatDate(certificate.donation_date)}
              </p>

              <p>
                <strong>Recorded Time:</strong>{" "}
                {formatTime(certificate.donation_time)}
              </p>

              <p>
                <strong>Certificate ID:</strong>{" "}
                {certificate.certificate_code}
              </p>
            </div>
          </>
        )}

        <p className="verification-footer">
          HealthBridge – Connecting Donors and Hospitals
        </p>
      </div>
    </div>
  );
}

export default VerifyDonationCertificate;
