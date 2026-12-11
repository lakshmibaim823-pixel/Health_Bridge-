import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import {
  ArrowLeft,
  Droplet,
  CheckCircle,
  XCircle,
  RefreshCw,
  User,
  MapPin,
  Navigation,
  Hospital,
  Clock,
  Route,
} from "lucide-react";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";

import L from "leaflet";
import { supabase } from "../lib/supabase";
import "./HospitalResponses.css";

const ROUTING_URL =
  "https://router.project-osrm.org/route/v1/driving";

const donorIcon = new L.Icon({
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const hospitalIcon = new L.Icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

function distanceBetween(a, b) {
  const rad = (value) => (value * Math.PI) / 180;
  const earthRadius = 6371000;

  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);

  const value =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) *
      Math.cos(rad(b.lat)) *
      Math.sin(dLng / 2) ** 2;

  return (
    earthRadius *
    2 *
    Math.atan2(Math.sqrt(value), Math.sqrt(1 - value))
  );
}

function getInstruction(step) {
  const type = step.maneuver?.type;
  const modifier = step.maneuver?.modifier;
  const road = step.name || "the road";

  if (type === "depart") return `Start on ${road}`;
  if (type === "arrive") return "You have reached the hospital";
  if (type === "turn") return `Turn ${modifier || ""} onto ${road}`;
  if (type === "continue") return `Continue on ${road}`;
  if (type === "new name") return `Continue onto ${road}`;
  if (type === "merge") return `Merge onto ${road}`;
  if (type === "on ramp") return `Take the ramp onto ${road}`;
  if (type === "off ramp") return `Take the exit onto ${road}`;
  if (type === "fork") {
    return `At the fork, keep ${modifier || "straight"}`;
  }

  if (type === "roundabout" || type === "rotary") {
    return `Enter the roundabout and continue onto ${road}`;
  }

  if (type === "end of road") {
    return `At the end of the road, turn ${modifier || ""}`;
  }

  return `Continue on ${road}`;
}

function RouteViewport({ route, donor }) {
  const map = useMap();
  const firstFit = useRef(true);

  useEffect(() => {
    if (route?.coordinates?.length && firstFit.current) {
      map.fitBounds(L.latLngBounds(route.coordinates), {
        padding: [40, 40],
      });

      firstFit.current = false;
    }
  }, [route, map]);

  useEffect(() => {
    if (donor && !firstFit.current) {
      map.panTo([donor.lat, donor.lng], {
        animate: true,
      });
    }
  }, [donor, map]);

  return null;
}

export default function HospitalResponses() {
  const navigate = useNavigate();

  // Read the selected blood request ID from the URL.
  const [searchParams] = useSearchParams();
  const selectedRequestId = searchParams.get("request");

  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [verifyingId, setVerifyingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [selectedTracking, setSelectedTracking] = useState(null);
  const [liveLocation, setLiveLocation] = useState(null);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingError, setTrackingError] = useState("");
  const [routeError, setRouteError] = useState("");
  const [route, setRoute] = useState(null);
  const [instructions, setInstructions] = useState([]);

  const lastRouteRequest = useRef(null);
  const routeRequestNumber = useRef(0);

  useEffect(() => {
    loadResponses();
  }, [selectedRequestId]);

  async function loadResponses() {
    setLoading(true);
    setError("");

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      if (!authData.user) {
        navigate("/hospital-login");
        return;
      }

      const { data: hospital, error: hospitalError } =
        await supabase
          .from("hospitals")
          .select("id")
          .eq("user_id", authData.user.id)
          .single();

      if (hospitalError) throw hospitalError;

      // Fetch requests belonging to this hospital.
      const { data: requests, error: requestError } =
        await supabase
          .from("blood_requests")
          .select(`
            id,
            patient_name,
            blood_group,
            urgency,
            status,
            hospital_name,
            hospital_address,
            city,
            latitude,
            longitude
          `)
          .eq("hospital_id", hospital.id);

      if (requestError) throw requestError;

      // Filter by the selected request ID.
      const selectedRequests = selectedRequestId
        ? (requests || []).filter(
            (request) => request.id === selectedRequestId
          )
        : requests || [];

      if (
        selectedRequestId &&
        selectedRequests.length === 0
      ) {
        throw new Error(
          "Selected blood request was not found."
        );
      }

      if (selectedRequests.length === 0) {
        setResponses([]);
        return;
      }

      const requestIds = selectedRequests.map(
        (request) => request.id
      );

      // Fetch only donors who responded to these selected requests.
      const { data: donorResponses, error: responseError } =
        await supabase
          .from("donor_responses")
          .select(`
            id,
            request_id,
            donor_id,
            response_status,
            journey_status,
            responded_at
          `)
          .in("request_id", requestIds)
          .order("responded_at", { ascending: false });

      if (responseError) throw responseError;

      const donorIds = [
        ...new Set(
          (donorResponses || []).map((response) => response.donor_id)
        ),
      ];

      let donorMap = {};

      if (donorIds.length > 0) {
        const { data: donors, error: donorsError } =
          await supabase
            .from("donors")
            .select("id, blood_group, user_id")
            .in("id", donorIds);

        if (donorsError) throw donorsError;

        const userIds = [
          ...new Set((donors || []).map((donor) => donor.user_id)),
        ];

        let profiles = [];

        if (userIds.length > 0) {
          const { data: profileData, error: profileError } =
            await supabase
              .from("profiles")
              .select("id, full_name, phone, email")
              .in("id", userIds);

          if (profileError) throw profileError;

          profiles = profileData || [];
        }

        donorMap = Object.fromEntries(
          (donors || []).map((donor) => {
            const profile = profiles.find(
              (item) => item.id === donor.user_id
            );

            return [
              donor.id,
              {
                ...donor,
                full_name: profile?.full_name || "Donor",
                phone: profile?.phone || "Not available",
                email: profile?.email || "Not available",
              },
            ];
          })
        );
      }

      const combined = (donorResponses || []).map((response) => ({
        ...response,
        donor: donorMap[response.donor_id] || null,
        request: selectedRequests.find(
          (request) => request.id === response.request_id
        ),
      }));

      setResponses(combined);
    } catch (err) {
      console.error("Hospital responses error:", err);
      setError(err.message || "Unable to load donor responses.");
    } finally {
      setLoading(false);
    }
  }

  async function updateResponse(responseId, newStatus) {
    const confirmed = window.confirm(
      `Are you sure you want to ${newStatus} this donor response?`
    );

    if (!confirmed) return;

    setUpdatingId(responseId);
    setError("");
    setSuccess("");

    try {
      const { error: updateError } = await supabase
        .from("donor_responses")
        .update({ response_status: newStatus })
        .eq("id", responseId);

      if (updateError) throw updateError;

      setSuccess(
        `Donor response ${newStatus} successfully.`
      );

      if (selectedTracking?.id === responseId) {
        closeTracking();
      }

      await loadResponses();
    } catch (err) {
      console.error("Update response error:", err);
      setError(err.message || "Unable to update response.");
    } finally {
      setUpdatingId(null);
    }
  }

  async function confirmDonation(response) {
    const units = window.prompt(
      "Enter the actual number of blood units donated:"
    );

    if (units === null) return;

    const donatedUnits = Number(units);

    if (
      !Number.isFinite(donatedUnits) ||
      donatedUnits <= 0
    ) {
      setError("Please enter a valid number of units.");
      return;
    }

    const notes = window.prompt(
      "Enter donation notes (optional):"
    );

    if (notes === null) return;

    const confirmed = window.confirm(
      "Confirm that this donor has actually completed the blood donation?"
    );

    if (!confirmed) return;

    try {
      setVerifyingId(response.id);
      setError("");
      setSuccess("");

      const { error: verificationError } =
        await supabase.rpc(
          "confirm_donation_completion",
          {
            p_response_id: response.id,
            p_units_donated: donatedUnits,
            p_notes: notes.trim() || null,
          }
        );

      if (verificationError) throw verificationError;

      setSuccess("Donation verified successfully!");

      if (selectedTracking?.id === response.id) {
        closeTracking();
      }

      await loadResponses();
    } catch (err) {
      console.error("Donation verification error:", err);
      setError(
        err.message || "Unable to verify donation."
      );
    } finally {
      setVerifyingId(null);
    }
  }

  function closeTracking() {
    setSelectedTracking(null);
    setLiveLocation(null);
    setRoute(null);
    setInstructions([]);
    setTrackingError("");
    setRouteError("");
    lastRouteRequest.current = null;
    routeRequestNumber.current += 1;
  }

  async function loadLatestLocation(responseId) {
    try {
      const { data, error: locationError } =
        await supabase
          .from("donor_locations")
          .select(
            "latitude, longitude, recorded_at, sharing_active"
          )
          .eq("response_id", responseId)
          .order("recorded_at", { ascending: false })
          .limit(1)
          .maybeSingle();

      if (locationError) throw locationError;

      if (!data) {
        setLiveLocation(null);
        setTrackingError(
          "No donor location has been received yet. Ask the donor to start sharing."
        );
        return;
      }

      const lat = Number(data.latitude);
      const lng = Number(data.longitude);

      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng)
      ) {
        throw new Error("Donor coordinates are invalid.");
      }

      setLiveLocation({
        lat,
        lng,
        recordedAt: data.recorded_at,
        sharingActive: data.sharing_active,
      });

      setTrackingError("");
    } catch (err) {
      console.error("Live location error:", err);
      setTrackingError(
        err.message || "Unable to fetch donor location."
      );
    }
  }

  function trackDonor(response) {
    const request = response.request;

    const hospitalLat = Number(request?.latitude);
    const hospitalLng = Number(request?.longitude);

    if (
      request?.latitude == null ||
      request?.longitude == null ||
      !Number.isFinite(hospitalLat) ||
      !Number.isFinite(hospitalLng)
    ) {
      setTrackingError(
        "Hospital coordinates are missing from this blood request. Please update the request coordinates first."
      );

      setSelectedTracking(null);
      return;
    }

    setSelectedTracking({
      id: response.id,
      name: response.donor?.full_name || "Donor",
      hospital: {
        name: request.hospital_name || "Hospital",
        address: request.hospital_address || "",
        city: request.city || "",
        lat: hospitalLat,
        lng: hospitalLng,
      },
    });

    setLiveLocation(null);
    setRoute(null);
    setInstructions([]);
    setTrackingError("");
    setRouteError("");
    setTrackingLoading(true);
    lastRouteRequest.current = null;
  }

  // Refresh donor location every five seconds.
  useEffect(() => {
    if (!selectedTracking?.id) return;

    let active = true;

    async function refreshLocation() {
      if (!active) return;

      await loadLatestLocation(selectedTracking.id);

      if (active) {
        setTrackingLoading(false);
      }
    }

    refreshLocation();

    const intervalId = setInterval(
      refreshLocation,
      5000
    );

    return () => {
      active = false;
      clearInterval(intervalId);
    };
  }, [selectedTracking?.id]);

  // Recalculate road route when donor moves or time passes.
  useEffect(() => {
    if (!liveLocation || !selectedTracking?.hospital) {
      return;
    }

    const previous = lastRouteRequest.current;

    const movedEnough =
      !previous ||
      distanceBetween(
        previous.location,
        liveLocation
      ) >= 75;

    const timePassed =
      !previous ||
      Date.now() - previous.time >= 30000;

    if (!movedEnough && !timePassed) return;

    lastRouteRequest.current = {
      location: liveLocation,
      time: Date.now(),
    };

    calculateRoadRoute(
      liveLocation,
      selectedTracking.hospital
    );
  }, [liveLocation, selectedTracking?.id]);

  async function calculateRoadRoute(donor, hospital) {
    const currentRequest = ++routeRequestNumber.current;

    setRouteError("");

    try {
      const url =
        `${ROUTING_URL}/${donor.lng},${donor.lat};` +
        `${hospital.lng},${hospital.lat}` +
        "?overview=full&geometries=geojson&steps=true";

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(
          "Routing service is unavailable."
        );
      }

      const result = await response.json();

      if (
        result.code !== "Ok" ||
        !result.routes?.length
      ) {
        throw new Error("No road route was found.");
      }

      if (currentRequest !== routeRequestNumber.current) {
        return;
      }

      const bestRoute = result.routes[0];

      const coordinates =
        bestRoute.geometry.coordinates.map(
          ([lng, lat]) => [lat, lng]
        );

      const steps = bestRoute.legs.flatMap((leg) =>
        leg.steps.map((step) => ({
          instruction: getInstruction(step),
          distance: step.distance,
        }))
      );

      setRoute({
        coordinates,
        distance: bestRoute.distance,
        duration: bestRoute.duration,
      });

      setInstructions(steps);
    } catch (err) {
      if (
        currentRequest === routeRequestNumber.current
      ) {
        setRouteError(
          err.message || "Unable to calculate road route."
        );
      }
    }
  }

  function recalculateRoute() {
    if (!liveLocation || !selectedTracking?.hospital) {
      return;
    }

    lastRouteRequest.current = {
      location: liveLocation,
      time: Date.now(),
    };

    calculateRoadRoute(
      liveLocation,
      selectedTracking.hospital
    );
  }

  function formatDistance(metres) {
    return metres >= 1000
      ? `${(metres / 1000).toFixed(2)} km`
      : `${Math.round(metres)} m`;
  }

  function formatDuration(seconds) {
    const minutes = Math.ceil(seconds / 60);

    if (minutes < 60) {
      return `${minutes} minutes`;
    }

    const hours = Math.floor(minutes / 60);
    const remaining = minutes % 60;

    return `${hours} hr ${remaining} min`;
  }

  return (
    <div className="hospital-responses-page">
      <div className="responses-container">

        <button
          className="responses-back-button"
          onClick={() =>
            navigate(
              selectedRequestId
                ? "/hospital-blood-requests"
                : "/hospital-dashboard"
            )
          }
        >
          <ArrowLeft size={18} />
          Back to {selectedRequestId ? "Blood Requests" : "Dashboard"}
        </button>

        <div className="responses-heading">
          <div className="responses-heading-icon">
            <Droplet size={27} />
          </div>

          <div>
            <h1>
              {selectedRequestId
                ? `Donor Responses - ${
                    responses[0]?.request?.patient_name ||
                    "Selected Request"
                  }`
                : "Donor Responses"}
            </h1>

            <p>
              {selectedRequestId
                ? "Showing only donors who responded to this blood request."
                : "Review donors who responded to your blood requests."}
            </p>
          </div>

          <button
            className="refresh-responses-button"
            onClick={loadResponses}
            disabled={loading}
          >
            <RefreshCw size={18} />
          </button>
        </div>

        {error && (
          <p className="responses-error">{error}</p>
        )}

        {success && (
          <p className="responses-success">{success}</p>
        )}

        {loading ? (
          <p className="responses-loading">
            Loading donor responses...
          </p>
        ) : responses.length === 0 ? (
          <div className="no-responses">
            <Droplet size={45} />
            <h2>No donor responses yet</h2>
            <p>
              No donors have responded to this blood request yet.
              Responses will appear here when donors respond.
            </p>
          </div>
        ) : (
          <div className="responses-list">

            {responses.map((response) => {
              const donor = response.donor;
              const hospital = selectedTracking?.hospital;

              return (
                <div
                  className="donor-response-card"
                  key={response.id}
                >

                  <div className="response-card-top">
                    <div>
                      <h2>
                        <User size={19} />
                        {donor?.full_name || "Donor"}
                      </h2>

                      <p>
                        Patient:{" "}
                        {response.request?.patient_name || "Patient"}
                      </p>
                    </div>

                    <span
                      className={`response-status ${response.response_status}`}
                    >
                      {response.response_status}
                    </span>
                  </div>

                  <div className="response-details">
                    <p>
                      <strong>Donor Blood Group:</strong>{" "}
                      {donor?.blood_group || "Not available"}
                    </p>

                    <p>
                      <strong>Phone:</strong>{" "}
                      {donor?.phone || "Not available"}
                    </p>

                    <p>
                      <strong>Email:</strong>{" "}
                      {donor?.email || "Not available"}
                    </p>

                    <p>
                      <strong>Required Blood Group:</strong>{" "}
                      {response.request?.blood_group || "Not available"}
                    </p>

                    <p>
                      <strong>Urgency:</strong>{" "}
                      {response.request?.urgency || "Not available"}
                    </p>

                    <p>
                      <strong>Journey:</strong>{" "}
                      {response.journey_status?.replaceAll("_", " ") ||
                        "Not started"}
                    </p>
                  </div>

                  {/* Confirm actual donation */}
                  {response.response_status === "accepted" &&
                    response.journey_status === "reached_hospital" && (
                      <button
                        className="accept-response-button"
                        style={{ marginTop: "14px" }}
                        disabled={verifyingId === response.id}
                        onClick={() => confirmDonation(response)}
                      >
                        <CheckCircle size={17} />

                        {verifyingId === response.id
                          ? "Verifying..."
                          : "Confirm Donation Completed"}
                      </button>
                    )}

                  {/* Verified donation status */}
                  {response.journey_status === "completed" && (
                    <p className="responses-success">
                      <CheckCircle size={17} />
                      Donation Successfully Verified
                    </p>
                  )}

                  {/* Accept and Reject */}
                  {response.response_status === "pending" ? (
                    <div className="response-actions">

                      <button
                        className="accept-response-button"
                        disabled={updatingId === response.id}
                        onClick={() =>
                          updateResponse(response.id, "accepted")
                        }
                      >
                        <CheckCircle size={17} />

                        {updatingId === response.id
                          ? "Updating..."
                          : "Accept"}
                      </button>

                      <button
                        className="reject-response-button"
                        disabled={updatingId === response.id}
                        onClick={() =>
                          updateResponse(response.id, "rejected")
                        }
                      >
                        <XCircle size={17} />
                        Reject
                      </button>

                    </div>
                  ) : (
                    <p className="response-final-status">
                      Response {response.response_status}
                    </p>
                  )}

                  {/* Live donor tracking */}
                  {response.response_status === "accepted" &&
                    ["travelling", "reached_hospital"].includes(
                      response.journey_status
                    ) && (
                      <button
                        className="accept-response-button"
                        style={{ marginTop: "14px" }}
                        onClick={() => trackDonor(response)}
                      >
                        <Navigation size={17} />
                        Track Donor Live Location
                      </button>
                    )}

                  {/* Live map */}
                  {selectedTracking?.id === response.id && (
                    <div style={{ marginTop: "20px" }}>

                      <h3>
                        <MapPin size={18} />
                        Live Tracking: {selectedTracking.name}
                      </h3>

                      <div
                        style={{
                          padding: "14px",
                          marginTop: "12px",
                          borderRadius: "10px",
                          background: "#eef6ff",
                        }}
                      >
                        <h3>
                          <Hospital size={18} />
                          Hospital Destination
                        </h3>

                        <p>
                          <strong>{hospital.name}</strong>
                        </p>

                        <p>{hospital.address}</p>
                        <p>{hospital.city}</p>
                      </div>

                      <p style={{ marginTop: "12px" }}>
                        <strong>Location sharing:</strong>{" "}
                        {liveLocation?.sharingActive
                          ? "Active"
                          : liveLocation
                            ? "Stopped - showing last known location"
                            : "Waiting for donor"}
                      </p>

                      {trackingLoading && (
                        <p>Loading donor location...</p>
                      )}

                      {trackingError && (
                        <p className="responses-error">
                          {trackingError}
                        </p>
                      )}

                      {routeError && (
                        <p className="responses-error">
                          {routeError}
                        </p>
                      )}

                      {liveLocation && (
                        <>
                          <div
                            style={{
                              display: "flex",
                              gap: "15px",
                              flexWrap: "wrap",
                              marginTop: "12px",
                              marginBottom: "10px",
                            }}
                          >
                            <span>🔵 Donor Location</span>
                            <span>🔴 Hospital</span>
                            <span>🟢 Road Route</span>
                          </div>

                          <MapContainer
                            key={response.id}
                            center={[
                              liveLocation.lat,
                              liveLocation.lng,
                            ]}
                            zoom={13}
                            scrollWheelZoom
                            style={{
                              height: "400px",
                              width: "100%",
                              borderRadius: "12px",
                              marginTop: "12px",
                            }}
                          >
                            <TileLayer
                              attribution="&copy; OpenStreetMap contributors"
                              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            />

                            <RouteViewport
                              route={route}
                              donor={liveLocation}
                            />

                            <Marker
                              position={[
                                liveLocation.lat,
                                liveLocation.lng,
                              ]}
                              icon={donorIcon}
                            >
                              <Popup>
                                {selectedTracking.name}'s latest location
                              </Popup>
                            </Marker>

                            <Marker
                              position={[
                                hospital.lat,
                                hospital.lng,
                              ]}
                              icon={hospitalIcon}
                            >
                              <Popup>
                                {hospital.name} - Hospital
                              </Popup>
                            </Marker>

                            {route && (
                              <Polyline
                                positions={route.coordinates}
                                pathOptions={{
                                  color: "green",
                                  weight: 6,
                                  opacity: 0.85,
                                }}
                              />
                            )}
                          </MapContainer>

                          <div style={{ marginTop: "14px" }}>
                            <p>
                              <strong>Donor Latitude:</strong>{" "}
                              {liveLocation.lat.toFixed(6)}
                            </p>

                            <p>
                              <strong>Donor Longitude:</strong>{" "}
                              {liveLocation.lng.toFixed(6)}
                            </p>

                            <p>
                              <strong>Hospital Latitude:</strong>{" "}
                              {hospital.lat.toFixed(6)}
                            </p>

                            <p>
                              <strong>Hospital Longitude:</strong>{" "}
                              {hospital.lng.toFixed(6)}
                            </p>

                            <p>
                              <strong>Last updated:</strong>{" "}
                              {new Date(
                                liveLocation.recordedAt
                              ).toLocaleTimeString()}
                            </p>
                          </div>
                        </>
                      )}

                      {/* Road route information */}
                      {route && (
                        <div style={{ marginTop: "18px" }}>
                          <h3>
                            <Route size={18} />
                            Road Route Information
                          </h3>

                          <p>
                            <MapPin size={16} />
                            Distance:{" "}
                            <strong>
                              {formatDistance(route.distance)}
                            </strong>
                          </p>

                          <p>
                            <Clock size={16} />
                            Estimated travel time:{" "}
                            <strong>
                              {formatDuration(route.duration)}
                            </strong>
                          </p>

                          <button
                            className="accept-response-button"
                            onClick={recalculateRoute}
                          >
                            <RefreshCw size={16} />
                            Recalculate Route
                          </button>
                        </div>
                      )}

                      {/* Road directions */}
                      {instructions.length > 0 && (
                        <div style={{ marginTop: "18px" }}>
                          <h3>
                            <Navigation size={18} />
                            Road Directions
                          </h3>

                          <ol>
                            {instructions.map((step, index) => (
                              <li
                                key={index}
                                style={{ marginBottom: "8px" }}
                              >
                                {step.instruction} (
                                {formatDistance(step.distance)})
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}

                      <button
                        className="reject-response-button"
                        style={{ marginTop: "12px" }}
                        onClick={closeTracking}
                      >
                        Close Live Tracking
                      </button>

                    </div>
                  )}

                </div>
              );
            })}

          </div>
        )}

      </div>
    </div>
  );
}