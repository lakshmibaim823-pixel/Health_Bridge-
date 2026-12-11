import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Droplet, Send } from "lucide-react";
import { supabase } from "../lib/supabase";
import "./HospitalCreateRequest.css";

export default function HospitalCreateRequest() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    patient_name: "",
    blood_group: "",
    units_required: "1",
    urgency: "high",
    required_date: "",
    from_time: "",
    to_time: "",
    hospital_name: "",
    address: "",
    city: "",
    contact_person: "",
    contact_number: "",
    additional_information: "",
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setLoading(true);
    setMessage("");
    setError("");

    try {
      // 1. Get logged-in user
      const {
        data: authData,
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!authData.user) {
        throw new Error("Please login again.");
      }

      const user = authData.user;

      // 2. Find hospital linked to this logged-in user
      const {
        data: hospital,
        error: hospitalError,
      } = await supabase
        .from("hospitals")
        .select("id, hospital_name, verification_status")
        .eq("user_id", user.id)
        .maybeSingle();

      if (hospitalError) {
        throw new Error(
          "Hospital lookup failed: " + hospitalError.message
        );
      }

      if (!hospital) {
        throw new Error(
          "No hospital record is linked to this login. Please check the hospitals table and its user_id."
        );
      }

      // 3. Verify hospital account
      if (
        hospital.verification_status?.toLowerCase() !== "verified"
      ) {
        throw new Error(
          "Your hospital account is awaiting verification."
        );
      }

      // 4. Validate required fields
      if (!form.patient_name.trim()) {
        throw new Error("Please enter the patient name.");
      }

      if (!form.blood_group) {
        throw new Error("Please select a blood group.");
      }

      if (Number(form.units_required) < 1) {
        throw new Error("Units required must be at least 1.");
      }

      if (!form.required_date) {
        throw new Error("Please select the required date.");
      }

      if (!form.from_time || !form.to_time) {
        throw new Error("Please select both start and end times.");
      }

      if (form.to_time <= form.from_time) {
        throw new Error(
          "End time must be later than start time."
        );
      }

      if (
        !form.hospital_name.trim() ||
        !form.address.trim() ||
        !form.city.trim() ||
        !form.contact_person.trim() ||
        !form.contact_number.trim()
      ) {
        throw new Error(
          "Please complete all required hospital information."
        );
      }

      // 5. Create blood request using actual hospital ID
      const requestData = {
        hospital_id: hospital.id,
        patient_name: form.patient_name.trim(),
        blood_group: form.blood_group,
        units_required: Number(form.units_required),
        urgency: form.urgency,
        required_date: form.required_date,
        from_time: form.from_time,
        to_time: form.to_time,
        hospital_name: form.hospital_name.trim(),
        hospital_address: form.address.trim(),
        city: form.city.trim(),
        contact_person: form.contact_person.trim(),
        contact_number: form.contact_number.trim(),
        additional_information:
          form.additional_information.trim(),
        status: "pending",
      };

      const {
        data: createdRequest,
        error: insertError,
      } = await supabase
        .from("blood_requests")
        .insert(requestData)
        .select("id")
        .single();

      if (insertError) {
        throw new Error(
          "Unable to create blood request: " +
          insertError.message
        );
      }

      if (!createdRequest) {
        throw new Error("Blood request was not created.");
      }

      setMessage("Blood request created successfully!");

      setTimeout(() => {
        navigate("/hospital-dashboard");
      }, 1500);

    } catch (err) {
      console.error("Blood request error:", err);
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="create-request-page">
      <div className="create-request-container">

        <button
          type="button"
          className="back-button"
          onClick={() => navigate("/hospital-dashboard")}
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <div className="create-request-heading">
          <div className="heading-icon">
            <Droplet size={28} />
          </div>

          <div>
            <h1>Create Blood Request</h1>
            <p>
              Enter patient and blood requirement details.
            </p>
          </div>
        </div>

        <form
          className="blood-request-form"
          onSubmit={handleSubmit}
        >
          <h3>Patient Information</h3>

          <label>Patient Name *</label>
          <input
            name="patient_name"
            value={form.patient_name}
            onChange={handleChange}
            placeholder="Enter patient name"
            required
          />

          <div className="request-form-grid">
            <div>
              <label>Blood Group *</label>
              <select
                name="blood_group"
                value={form.blood_group}
                onChange={handleChange}
                required
              >
                <option value="">Select blood group</option>

                {[
                  "A+", "A-", "B+", "B-",
                  "AB+", "AB-", "O+", "O-",
                ].map((group) => (
                  <option key={group} value={group}>
                    {group}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label>Units Required *</label>
              <input
                type="number"
                name="units_required"
                min="1"
                max="20"
                value={form.units_required}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <label>Urgency *</label>
          <select
            name="urgency"
            value={form.urgency}
            onChange={handleChange}
            required
          >
            <option value="critical">Critical - Emergency</option>
            <option value="high">High</option>
            <option value="normal">Normal</option>
          </select>

          <h3>Required Date and Time</h3>

          <label>Required Date *</label>
          <input
            type="date"
            name="required_date"
            min={new Date().toLocaleDateString("en-CA")}
            value={form.required_date}
            onChange={handleChange}
            required
          />

          <div className="request-form-grid">
            <div>
              <label>From Time *</label>
              <input
                type="time"
                name="from_time"
                value={form.from_time}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label>To Time *</label>
              <input
                type="time"
                name="to_time"
                value={form.to_time}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <h3>Hospital Information</h3>

          <label>Hospital Name *</label>
          <input
            name="hospital_name"
            value={form.hospital_name}
            onChange={handleChange}
            placeholder="Enter hospital name"
            required
          />

          <label>Hospital Address *</label>
          <textarea
            name="address"
            value={form.address}
            onChange={handleChange}
            placeholder="Enter full hospital address"
            required
          />

          <label>City *</label>
          <input
            name="city"
            value={form.city}
            onChange={handleChange}
            placeholder="Enter city"
            required
          />

          <div className="request-form-grid">
            <div>
              <label>Contact Person *</label>
              <input
                name="contact_person"
                value={form.contact_person}
                onChange={handleChange}
                placeholder="Contact person"
                required
              />
            </div>

            <div>
              <label>Contact Number *</label>
              <input
                type="tel"
                name="contact_number"
                value={form.contact_number}
                onChange={handleChange}
                placeholder="Phone number"
                pattern="[0-9]{10}"
                title="Enter a 10-digit phone number"
                required
              />
            </div>
          </div>

          <label>Additional Information</label>
          <textarea
            name="additional_information"
            value={form.additional_information}
            onChange={handleChange}
            placeholder="Any additional details..."
          />

          {message && (
            <p className="success-message">{message}</p>
          )}

          {error && (
            <p className="error-message">{error}</p>
          )}

          <button
            type="submit"
            className="submit-request-button"
            disabled={loading}
          >
            <Send size={18} />
            {loading ? "Submitting..." : "Submit Blood Request"}
          </button>
        </form>
      </div>
    </div>
  );
}