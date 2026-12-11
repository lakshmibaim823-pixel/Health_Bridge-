
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import QRCode from "qrcode";
import { jsPDF } from "jspdf";
import { supabase } from "../lib/supabase";
import { Award, Download, ArrowLeft, ShieldCheck } from "lucide-react";
import "./DonorCertificates.css";

function DonorCertificates() {
  const navigate = useNavigate();

  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchCertificates();
  }, []);

  const fetchCertificates = async () => {
    setLoading(true);
    setError("");

    try {
      const { data, error } = await supabase.rpc(
        "get_my_donation_certificates"
      );

      if (error) throw error;

      const verifiedCertificates = (data || []).filter(
        (item) => item.certificate_status === "VALID"
      );

      const certificatesWithQR = await Promise.all(
        verifiedCertificates.map(async (item) => {
          const verificationUrl =
            `${window.location.origin}/verify-certificate/${item.verification_token}`;

          const qrCode = await QRCode.toDataURL(verificationUrl, {
            width: 220,
            margin: 1,
          });

          return {
            ...item,
            qrCode,
            verificationUrl,
          };
        })
      );

      setCertificates(certificatesWithQR);
    } catch (err) {
      console.error("Certificate loading error:", err);
      setError(err.message || "Unable to load certificates.");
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

  const downloadCertificate = (certificate) => {
    try {
      const pdf = new jsPDF("landscape", "mm", "a4");

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();

      pdf.setDrawColor(15, 125, 120);
      pdf.setLineWidth(2);
      pdf.rect(8, 8, pageWidth - 16, pageHeight - 16);

      pdf.setDrawColor(210, 170, 80);
      pdf.setLineWidth(0.6);
      pdf.rect(12, 12, pageWidth - 24, pageHeight - 24);

      pdf.setTextColor(15, 125, 120);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(25);
      pdf.text("HEALTHBRIDGE", pageWidth / 2, 29, {
        align: "center",
      });

      pdf.setTextColor(60, 60, 60);
      pdf.setFontSize(19);
      pdf.text("BLOOD DONATION CERTIFICATE", pageWidth / 2, 43, {
        align: "center",
      });

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(12);
      pdf.text("This certificate is proudly presented to", pageWidth / 2, 59, {
        align: "center",
      });

      pdf.setTextColor(15, 125, 120);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(23);
      pdf.text(certificate.donor_name || "Donor", pageWidth / 2, 72, {
        align: "center",
      });

      pdf.setTextColor(50, 50, 50);
      pdf.setFontSize(14);
      pdf.text("For donating one unit of blood", pageWidth / 2, 86, {
        align: "center",
      });

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(11);

      pdf.text(
        `Hospital: ${certificate.hospital_name || "Hospital"}`,
        35,
        108
      );

      pdf.text(
        `Donation Date: ${formatDate(certificate.donation_date)}`,
        35,
        120
      );

      pdf.text(
        `Donation Time (recorded): ${formatTime(certificate.donation_time)}`,
        35,
        132
      );

      pdf.text(
        `Certificate ID: ${certificate.certificate_code}`,
        35,
        144
      );

      pdf.setTextColor(15, 125, 120);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(12);
      pdf.text("HOSPITAL VERIFIED", 35, 164);

      pdf.addImage(
        certificate.qrCode,
        "PNG",
        pageWidth - 65,
        105,
        35,
        35
      );

      pdf.setTextColor(80, 80, 80);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8);
      pdf.text("Scan QR code to verify this certificate", pageWidth - 47.5, 145, {
        align: "center",
      });

      pdf.setFontSize(10);
      pdf.text(
        "Thank you for helping save lives.",
        pageWidth / 2,
        pageHeight - 22,
        { align: "center" }
      );

      pdf.save(`HealthBridge-${certificate.certificate_code}.pdf`);
    } catch (err) {
      console.error("PDF download error:", err);
      alert("Unable to download certificate. Please try again.");
    }
  };

  return (
    <div className="certificates-page">
      <div className="certificates-header">
        <button className="certificate-back-btn" onClick={() => navigate(-1)}>
          <ArrowLeft size={18} />
          Back
        </button>

        <div className="certificates-heading">
          <Award size={34} />
          <div>
            <h1>My Donation Certificates</h1>
            <p>Your verified blood donation appreciation certificates</p>
          </div>
        </div>
      </div>

      {loading && (
        <div className="certificate-message">
          Loading your certificates...
        </div>
      )}

      {!loading && error && (
        <div className="certificate-error">
          {error}
          <button onClick={fetchCertificates}>Try Again</button>
        </div>
      )}

      {!loading && !error && certificates.length === 0 && (
        <div className="certificate-empty">
          <Award size={55} />
          <h2>No Certificates Yet</h2>
          <p>
            Your certificate will appear here after the hospital verifies
            your blood donation.
          </p>
        </div>
      )}

      {!loading && certificates.length > 0 && (
        <div className="certificates-grid">
          {certificates.map((certificate) => (
            <div
              className="donation-certificate-card"
              key={certificate.donation_id}
            >
              <div className="certificate-card-top">
                <Award size={28} />
                <span>HealthBridge</span>
                <span className="certificate-valid">
                  <ShieldCheck size={15} />
                  Verified
                </span>
              </div>

              <h2>Blood Donation Certificate</h2>
              <p className="certificate-presented">Presented to</p>

              <h3>{certificate.donor_name}</h3>

              <div className="certificate-unit">1 UNIT OF BLOOD</div>

              <div className="certificate-details">
                <p>
                  <strong>Hospital:</strong> {certificate.hospital_name}
                </p>
                <p>
                  <strong>Date:</strong>{" "}
                  {formatDate(certificate.donation_date)}
                </p>
                <p>
                  <strong>Time recorded:</strong>{" "}
                  {formatTime(certificate.donation_time)}
                </p>
                <p>
                  <strong>Certificate ID:</strong>{" "}
                  {certificate.certificate_code}
                </p>
              </div>

              <div className="certificate-qr">
                <img src={certificate.qrCode} alt="Certificate verification QR code" />
                <span>Scan to verify</span>
              </div>

              <button
                className="certificate-download-btn"
                onClick={() => downloadCertificate(certificate)}
              >
                <Download size={18} />
                Download PDF
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default DonorCertificates;
