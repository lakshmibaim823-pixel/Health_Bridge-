
import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import {
  ArrowLeft,
  MapPin,
  Square,
  Navigation,
  Hospital,
  RefreshCw,
  Clock,
  Route,
  CheckCircle,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import "./DonorLiveTracking.css";

const ROUTING_URL = "https://router.project-osrm.org/route/v1/driving";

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
  if (type === "fork") return `At the fork, keep ${modifier || "straight"}`;

  if (type === "roundabout" || type === "rotary") {
    return `Enter the roundabout and continue onto ${road}`;
  }

  if (type === "end of road") {
    return `At the end of the road, turn ${modifier || ""}`;
  }

  if (type === "use lane") {
    return `Use the appropriate lane on ${road}`;
  }

  return `Continue on ${road}`;
}

function RouteViewport({ route, donor }) {
  const map = useMap();
  const firstRouteRef = useRef(true);

  useEffect(() => {
    if (route?.coordinates?.length && firstRouteRef.current) {
      map.fitBounds(L.latLngBounds(route.coordinates), {
        padding: [45, 45],
      });
      firstRouteRef.current = false;
    }
  }, [route, map]);

  useEffect(() => {
    if (donor && !firstRouteRef.current) {
      map.panTo([donor.lat, donor.lng], { animate: true });
    }
  }, [donor, map]);

  return null;
}

export default function DonorLiveTracking() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const responseId = searchParams.get("response");

  const watchIdRef = useRef(null);
  const activeRef = useRef(false);
  const lastRouteRequestRef = useRef(null);
  const routeRequestRef = useRef(0);

  const [donorId, setDonorId] = useState(null);
  const [location, setLocation] = useState(null);
  const [hospital, setHospital] = useState(null);
  const [route, setRoute] = useState(null);
  const [instructions, setInstructions] = useState([]);

  const [sharing, setSharing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [routeLoading, setRouteLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [journeyStatus, setJourneyStatus] = useState("travelling");
  const [arrivalUpdating, setArrivalUpdating] = useState(false);

  // Load donor, response and hospital information.
  useEffect(() => {
    let mounted = true;

    async function loadTrackingDetails() {
      try {
        setLoading(true);
        setError("");

        const { data: authData, error: authError } =
          await supabase.auth.getUser();

        if (authError) throw authError;

        if (!authData.user) {
          navigate("/donor-login");
          return;
        }

        if (!responseId) {
          throw new Error("Journey response ID is missing.");
        }

        const { data: donor, error: donorError } = await supabase
          .from("donors")
          .select("id")
          .eq("user_id", authData.user.id)
          .single();

        if (donorError) throw donorError;

        const { data: response, error: responseError } = await supabase
          .from("donor_responses")
          .select(
            "id, donor_id, request_id, response_status, journey_status"
          )
          .eq("id", responseId)
          .eq("donor_id", donor.id)
          .single();

        if (responseError) throw responseError;

        if (response.response_status !== "accepted") {
          throw new Error("The hospital must accept your response first.");
        }

        if (
          !["travelling", "reached_hospital"].includes(
            response.journey_status
          )
        ) {
          throw new Error(
            "Please start your journey from the dashboard first."
          );
        }

        if (!mounted) return;

        setJourneyStatus(response.journey_status);
        setDonorId(donor.id);

        const { data: request, error: requestError } = await supabase
          .from("blood_requests")
          .select(
            "hospital_name, hospital_address, city, latitude, longitude"
          )
          .eq("id", response.request_id)
          .single();

        if (requestError) throw requestError;

        if (
          request.latitude === null ||
          request.longitude === null
        ) {
          throw new Error("Hospital coordinates are missing.");
        }

        const hospitalLat = Number(request.latitude);
        const hospitalLng = Number(request.longitude);

        if (
          !Number.isFinite(hospitalLat) ||
          !Number.isFinite(hospitalLng)
        ) {
          throw new Error("Hospital coordinates are invalid.");
        }

        if (!mounted) return;

        setHospital({
          name: request.hospital_name || "Hospital",
          address: request.hospital_address || "",
          city: request.city || "",
          lat: hospitalLat,
          lng: hospitalLng,
        });
      } catch (err) {
        if (mounted) {
          setError(err.message || "Unable to load tracking details.");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadTrackingDetails();

    return () => {
      mounted = false;
      activeRef.current = false;

      if (watchIdRef.current !== null) {
        navigator.geolocation?.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [navigate, responseId]);

  // Calculate road route using OSRM.
  async function fetchRoadRoute(currentLocation, destination) {
    const requestNumber = ++routeRequestRef.current;

    setRouteLoading(true);

    try {
      const url =
        `${ROUTING_URL}/` +
        `${currentLocation.lng},${currentLocation.lat};` +
        `${destination.lng},${destination.lat}` +
        "?overview=full&geometries=geojson&steps=true";

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error("Road routing service is unavailable.");
      }

      const result = await response.json();

      if (result.code !== "Ok" || !result.routes?.length) {
        throw new Error("No road route was found.");
      }

      if (requestNumber !== routeRequestRef.current) return;

      const bestRoute = result.routes[0];

      const coordinates = bestRoute.geometry.coordinates.map(
        ([lng, lat]) => [lat, lng]
      );

      const steps = bestRoute.legs.flatMap((leg) =>
        leg.steps.map((step) => ({
          instruction: getInstruction(step),
          distance: step.distance,
          duration: step.duration,
        }))
      );

      setRoute({
        coordinates,
        distance: bestRoute.distance,
        duration: bestRoute.duration,
      });

      setInstructions(steps);
      setError("");
    } catch (err) {
      if (requestNumber === routeRequestRef.current) {
        setError("Unable to calculate road route: " + err.message);
      }
    } finally {
      if (requestNumber === routeRequestRef.current) {
        setRouteLoading(false);
      }
    }
  }

  // Start donor GPS location sharing.
  function startTracking() {
    setError("");
    setMessage("");

    if (!donorId || !hospital || !responseId) {
      setError("Tracking information is not ready. Refresh the page.");
      return;
    }

    if (journeyStatus === "reached_hospital") {
      setMessage("You have already confirmed your hospital arrival.");
      return;
    }

    if (!navigator.geolocation) {
      setError("Your browser does not support GPS location.");
      return;
    }

    if (!window.isSecureContext) {
      setError("Location sharing requires HTTPS or localhost.");
      return;
    }

    if (watchIdRef.current !== null) return;

    activeRef.current = true;
    setSharing(true);
    setMessage("Waiting for GPS location...");

    watchIdRef.current = navigator.geolocation.watchPosition(
      async (position) => {
        if (!activeRef.current) return;

        const current = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };

        setLocation(current);

        const previous = lastRouteRequestRef.current;

        const movedEnough =
          !previous ||
          distanceBetween(previous.location, current) >= 100;

        const timePassed =
          !previous || Date.now() - previous.time >= 30000;

        if (movedEnough || timePassed) {
          lastRouteRequestRef.current = {
            location: current,
            time: Date.now(),
          };

          fetchRoadRoute(current, hospital);
        }

        const { error: saveError } = await supabase
          .from("donor_locations")
          .insert({
            response_id: responseId,
            donor_id: donorId,
            latitude: current.lat,
            longitude: current.lng,
            sharing_active: true,
            recorded_at: new Date().toISOString(),
          });

        if (!activeRef.current) return;

        if (saveError) {
          setError("Location save failed: " + saveError.message);
        } else {
          setMessage(
            "Your live location is being shared with the hospital."
          );
        }
      },
      (geoError) => {
        if (!activeRef.current) return;

        setError("GPS error: " + geoError.message);
        stopBrowserTracking();
      },
      {
        enableHighAccuracy: true,
        maximumAge: 3000,
        timeout: 20000,
      }
    );
  }

  function stopBrowserTracking() {
    activeRef.current = false;

    if (watchIdRef.current !== null) {
      navigator.geolocation?.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }

    setSharing(false);
  }

  // Donor confirms arrival at the hospital.
  async function confirmHospitalArrival() {
    if (journeyStatus === "reached_hospital") return;

    const confirmed = window.confirm(
      "Have you reached the hospital? Confirm your arrival."
    );

    if (!confirmed) return;

    try {
      setArrivalUpdating(true);
      setError("");
      setMessage("");

      const { data, error: updateError } = await supabase
        .from("donor_responses")
        .update({
          journey_status: "reached_hospital",
        })
        .eq("id", responseId)
        .eq("donor_id", donorId)
        .eq("journey_status", "travelling")
        .select("id")
        .maybeSingle();

      if (updateError) throw updateError;

      if (!data) {
        throw new Error(
          "Arrival could not be confirmed. Refresh the page and check your journey status."
        );
      }

      setJourneyStatus("reached_hospital");

      setMessage(
        "Your arrival has been shared with the hospital. Hospital staff can now verify your donation."
      );

      // Stop GPS sharing after the donor confirms arrival.
      stopBrowserTracking();

      const { error: locationError } = await supabase
        .from("donor_locations")
        .update({ sharing_active: false })
        .eq("response_id", responseId)
        .eq("donor_id", donorId);

      if (locationError) {
        console.error(
          "Could not mark location sharing inactive:",
          locationError
        );
      }
    } catch (err) {
      console.error("Hospital arrival error:", err);
      setError(
        err.message || "Unable to confirm hospital arrival."
      );
    } finally {
      setArrivalUpdating(false);
    }
  }

  async function stopTracking() {
    setError("");
    stopBrowserTracking();

    try {
      if (!donorId) {
        throw new Error("Donor details are missing.");
      }

      const { error: locationError } = await supabase
        .from("donor_locations")
        .update({ sharing_active: false })
        .eq("response_id", responseId)
        .eq("donor_id", donorId);

      if (locationError) throw locationError;

      setMessage("Location sharing stopped successfully.");
    } catch (err) {
      setError(err.message || "Unable to stop location sharing.");
    }
  }

  function recalculateRoute() {
    if (!location || !hospital) return;

    lastRouteRequestRef.current = {
      location,
      time: Date.now(),
    };

    fetchRoadRoute(location, hospital);
  }

  const formatDistance = (metres) =>
    metres >= 1000
      ? `${(metres / 1000).toFixed(2)} km`
      : `${Math.round(metres)} m`;

  const formatDuration = (seconds) => {
    const minutes = Math.ceil(seconds / 60);

    if (minutes < 60) return `${minutes} minutes`;

    const hours = Math.floor(minutes / 60);
    const remaining = minutes % 60;

    return `${hours} hr ${remaining} min`;
  };

  return (
    <div className="live-tracking-page">
      <div className="live-tracking-card">
        <button
          className="tracking-back"
          onClick={() => navigate("/donor-dashboard")}
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <h1>
          <MapPin size={25} />
          Donor Live Tracking
        </h1>

        <p>Follow the road route to reach the hospital.</p>

        {error && <p className="tracking-error">{error}</p>}
        {message && <p className="tracking-success">{message}</p>}

        {loading ? (
          <p>Loading hospital destination...</p>
        ) : hospital ? (
          <>
            <div className="tracking-hospital-info">
              <h3>
                <Hospital size={20} />
                Hospital Destination
              </h3>

              <p><strong>{hospital.name}</strong></p>
              <p>{hospital.address}</p>
              <p>{hospital.city}</p>
            </div>

            <div className="tracking-map-legend">
              <span>🔵 Donor</span>
              <span>🔴 Hospital</span>
              <span>🟢 Road Route</span>
            </div>

            {location && (
              <MapContainer
                center={[location.lat, location.lng]}
                zoom={14}
                scrollWheelZoom
                style={{
                  height: "420px",
                  width: "100%",
                  borderRadius: "14px",
                  marginTop: "15px",
                }}
              >
                <TileLayer
                  attribution="&copy; OpenStreetMap contributors"
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                <RouteViewport route={route} donor={location} />

                <Marker
                  position={[location.lat, location.lng]}
                  icon={donorIcon}
                >
                  <Popup>Your current location</Popup>
                </Marker>

                <Marker
                  position={[hospital.lat, hospital.lng]}
                  icon={hospitalIcon}
                >
                  <Popup>
                    {hospital.name} - Hospital destination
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
            )}

            {routeLoading && (
              <p>
                <RefreshCw size={16} /> Calculating road route...
              </p>
            )}

            {route && (
              <div className="tracking-route-summary">
                <h3>
                  <Route size={19} />
                  Road Route Information
                </h3>

                <p>
                  <MapPin size={17} />
                  Distance: <strong>{formatDistance(route.distance)}</strong>
                </p>

                <p>
                  <Clock size={17} />
                  Estimated travel time:{" "}
                  <strong>{formatDuration(route.duration)}</strong>
                </p>

                <button
                  type="button"
                  onClick={recalculateRoute}
                  disabled={routeLoading}
                >
                  <RefreshCw size={16} />
                  Recalculate Route
                </button>
              </div>
            )}

            {instructions.length > 0 && (
              <div className="tracking-directions">
                <h3>
                  <Navigation size={19} />
                  Road Directions
                </h3>

                <ol>
                  {instructions.map((step, index) => (
                    <li key={index}>
                      <strong>{step.instruction}</strong>
                      <span>
                        {" "}({formatDistance(step.distance)})
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* Donor hospital arrival confirmation */}
            <div className="hospital-arrival-section">
              {journeyStatus === "travelling" ? (
                <>
                  <h3>Have you reached the hospital?</h3>

                  <p>
                    When you arrive at the hospital, confirm your
                    arrival so hospital staff can see that you
                    have reached the destination.
                  </p>

                  <button
                    type="button"
                    className="hospital-arrival-button"
                    onClick={confirmHospitalArrival}
                    disabled={arrivalUpdating || !donorId}
                  >
                    <CheckCircle size={19} />
                    {arrivalUpdating
                      ? "Confirming Arrival..."
                      : "I Have Reached Hospital"}
                  </button>
                </>
              ) : (
                <div className="hospital-arrival-success">
                  <CheckCircle size={25} />
                  <div>
                    <strong>Destination Reached!</strong>
                    <p>
                      Your arrival has been shared with the hospital.
                      Please wait for hospital staff to verify the
                      actual donation.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {location && (
              <div className="tracking-coordinates">
                <p>
                  <strong>Your Latitude:</strong>{" "}
                  {location.lat.toFixed(6)}
                </p>

                <p>
                  <strong>Your Longitude:</strong>{" "}
                  {location.lng.toFixed(6)}
                </p>
              </div>
            )}

            {!location && !sharing && journeyStatus === "travelling" && (
              <p>
                Press Start Location Sharing to get your GPS location
                and calculate the road route.
              </p>
            )}

            {journeyStatus === "travelling" && (
              !sharing ? (
                <button
                  className="tracking-stop"
                  onClick={startTracking}
                  disabled={loading}
                >
                  <Navigation size={17} />
                  Start Location Sharing
                </button>
              ) : (
                <button
                  className="tracking-stop"
                  onClick={stopTracking}
                >
                  <Square size={16} />
                  Stop Location Sharing
                </button>
              )
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}
