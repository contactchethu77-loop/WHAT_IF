import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { Compass, Loader2, MapPin, Navigation, Search } from 'lucide-react';
import { apiClient } from '../api/client';
import type { GeocodeCandidate, LocationInput } from '../types/whatif';

interface InteractiveLocationPickerProps {
  value: LocationInput;
  onChange: (next: LocationInput) => void;
  title?: string;
}

interface ZoomOverrideState {
  center: [number, number];
  zoom: number;
  bounds?: [[number, number], [number, number]] | null;
  nonce: number;
}

function MapBehaviorController({
  lat,
  lng,
  zoomOverride,
  onPickCoords,
}: {
  lat: number;
  lng: number;
  zoomOverride?: ZoomOverrideState | null;
  onPickCoords: (newLat: number, newLng: number) => void;
}) {
  const map = useMap();

  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 120);
    return () => clearTimeout(t);
  }, [map]);

  useEffect(() => {
    map.setView([lat, lng], map.getZoom(), { animate: true });
  }, [lat, lng, map]);

  useEffect(() => {
    if (zoomOverride) {
      if (zoomOverride.bounds) {
        map.fitBounds(zoomOverride.bounds, { animate: true, maxZoom: 14 });
      } else {
        map.setView(zoomOverride.center, zoomOverride.zoom, { animate: true });
      }
    }
  }, [zoomOverride, map]);

  useMapEvents({
    click(e) {
      onPickCoords(e.latlng.lat, e.latlng.lng);
    },
  });

  return null;
}

const INDIA_STATES_AND_UTS = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana',
  'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry',
];

export function InteractiveLocationPicker({ value, onChange, title }: InteractiveLocationPickerProps) {
  const [quickQuery, setQuickQuery] = useState<string>('');
  const [candidates, setCandidates] = useState<GeocodeCandidate[]>([]);
  const [searching, setSearching] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [zoomOverride, setZoomOverride] = useState<ZoomOverrideState | null>(null);
  const lastNominatimCallRef = useRef<number>(0);
  const requestIdRef = useRef<number>(0);

  const activeLat = value.lat ?? 12.9716;
  const activeLng = value.lng ?? 77.5946;
  const hasLockedPin = value.lat != null && value.lng != null;

  const pinIcon = useMemo(
    () =>
      L.divIcon({
        className: '',
        html: `<div style="width:26px;height:26px;border-radius:9999px;background:#0f172a;border:3px solid #38bdf8;box-shadow:0 3px 10px rgba(0,0,0,.4);"></div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 13],
      }),
    []
  );

  // Clear stale coordinates whenever user edits text address fields
  const updateField = (patch: Partial<LocationInput>) => {
    setCandidates([]);
    onChange({
      ...value,
      ...patch,
      lat: null,
      lng: null,
    });
  };

  // Manual map selection: sets marker and calls reverse geocoding to update address fields cleanly
  const handleManualPinMove = async (newLat: number, newLng: number) => {
    const currentReqId = ++requestIdRef.current;
    setCandidates([]);

    const cleanLat = Number(newLat.toFixed(6));
    const cleanLng = Number(newLng.toFixed(6));

    // Update coordinates immediately
    onChange({
      ...value,
      lat: cleanLat,
      lng: cleanLng,
    });
    setStatusMsg(`Pin placed at ${cleanLat.toFixed(5)}, ${cleanLng.toFixed(5)}. Reverse-geocoding address...`);

    try {
      const res = await apiClient.geocode({ lat: cleanLat, lng: cleanLng, mode: 'reverse' });
      if (currentReqId !== requestIdRef.current) return;

      if (res && res.confidence !== 'UNRESOLVED') {
        onChange({
          country: res.country || value.country || 'India',
          state: res.state || value.state,
          city: res.city || value.city,
          locality: res.locality || '',
          address: res.formatted_address || '',
          pin_code: res.pin_code || value.pin_code,
          lat: cleanLat,
          lng: cleanLng,
        });
        setStatusMsg(`Pin locked & address updated: ${res.formatted_address}`);
      }
    } catch {
      if (currentReqId !== requestIdRef.current) return;
      setStatusMsg(`Pin locked at ${cleanLat.toFixed(5)}, ${cleanLng.toFixed(5)}.`);
    }
  };

  // When user clicks a candidate from multiple matches
  const applyCandidate = (c: GeocodeCandidate) => {
    setCandidates([]);
    const bbox = c.boundingbox;
    const bounds: [[number, number], [number, number]] | null =
      bbox && bbox.length >= 4 ? [[bbox[0], bbox[2]], [bbox[1], bbox[3]]] : null;

    onChange({
      country: c.country || 'India',
      state: c.state || value.state,
      city: c.city || value.city,
      locality: c.locality || value.locality,
      address: '', // Clear stale street address when selecting a verified postal candidate
      pin_code: c.pin_code || value.pin_code,
      lat: c.lat,
      lng: c.lng,
    });

    if (bounds) {
      setZoomOverride({ center: [c.lat, c.lng], zoom: 14, bounds, nonce: Date.now() });
    } else {
      setZoomOverride({ center: [c.lat, c.lng], zoom: 14, nonce: Date.now() });
    }
    setStatusMsg(`Selected postal area: ${c.formatted_address}`);
  };

  // Method A: Locate Address Fields
  const handleLocateAddressFields = async () => {
    const currentReqId = ++requestIdRef.current;
    const now = Date.now();
    if (now - lastNominatimCallRef.current < 1200) {
      setStatusMsg('Please wait 1 second between requests.');
      return;
    }

    if (!value.city?.trim() && !value.pin_code?.trim() && !value.address?.trim()) {
      setStatusMsg('Please enter at least City, Street Address, or PIN code before locating.');
      return;
    }

    lastNominatimCallRef.current = now;
    setSearching(true);
    setStatusMsg('Locating address fields via OpenStreetMap...');
    setCandidates([]);

    try {
      const res = await apiClient.geocode({
        country: value.country,
        state: value.state,
        city: value.city,
        locality: value.locality,
        address: value.address,
        pin_code: value.pin_code,
        mode: 'forward',
      });

      if (currentReqId !== requestIdRef.current) return;

      if (res.confidence === 'UNRESOLVED' || res.lat === 0) {
        setStatusMsg(res.warning || 'Address could not be located. Click directly on the map to set your pin.');
        return;
      }

      const bbox = res.boundingbox;
      const bounds: [[number, number], [number, number]] | null =
        bbox && bbox.length >= 4 ? [[bbox[0], bbox[2]], [bbox[1], bbox[3]]] : null;

      onChange({
        country: res.country || value.country,
        state: res.state || value.state,
        city: res.city || value.city,
        locality: res.locality || value.locality,
        address: res.formatted_address || value.address,
        pin_code: res.pin_code || value.pin_code,
        lat: res.lat,
        lng: res.lng,
      });

      if (res.candidates && res.candidates.length > 1) {
        setCandidates(res.candidates);
      }

      if (bounds) {
        setZoomOverride({ center: [res.lat, res.lng], zoom: 14, bounds, nonce: Date.now() });
      } else {
        setZoomOverride({ center: [res.lat, res.lng], zoom: 14, nonce: Date.now() });
      }

      setStatusMsg(res.warning || `Address located: ${res.formatted_address}`);
    } catch (err) {
      if (currentReqId !== requestIdRef.current) return;
      setStatusMsg(`Locate failed (${err instanceof Error ? err.message : 'error'}). Click directly on the map to place your pin.`);
    } finally {
      if (currentReqId === requestIdRef.current) setSearching(false);
    }
  };

  // Method B: Lookup Address for PIN (Postal Registry & Structured OSM)
  const handleLookupAddressForPin = async (overridePin?: string) => {
    const currentReqId = ++requestIdRef.current;
    const now = Date.now();
    if (now - lastNominatimCallRef.current < 1200) {
      setStatusMsg('Please wait 1 second between requests.');
      return;
    }

    const rawPin = (overridePin || quickQuery || value.pin_code || '').trim();
    if (!rawPin) {
      setStatusMsg('Please enter a 6-digit Indian PIN code in the search bar or PIN code field.');
      return;
    }

    if (!/^\d{6}$/.test(rawPin)) {
      setStatusMsg('Invalid PIN format: Indian PIN codes must be exactly 6 digits (e.g. 572103, 560001).');
      return;
    }

    lastNominatimCallRef.current = now;
    setSearching(true);
    setStatusMsg(`Verifying PIN ${rawPin} with Indian Postal registry & OpenStreetMap...`);
    setCandidates([]);

    try {
      const res = await apiClient.geocode({
        pin_code: rawPin,
        query: rawPin,
        mode: 'pin_lookup',
      });

      if (currentReqId !== requestIdRef.current) return;

      if (res.confidence === 'NOT_FOUND' || res.confidence === 'VALIDATION_ERROR' || res.confidence === 'UNRESOLVED' || res.lat === 0) {
        setStatusMsg(res.warning || `PIN code ${rawPin} could not be located in postal registry.`);
        return;
      }

      const bbox = res.boundingbox;
      const bounds: [[number, number], [number, number]] | null =
        bbox && bbox.length >= 4 ? [[bbox[0], bbox[2]], [bbox[1], bbox[3]]] : null;

      // CLEAR STALE ADDRESS FIELDS: Do not retain old street from a previous search!
      onChange({
        country: res.country || 'India',
        state: res.state || '',
        city: res.city || '',
        locality: res.locality || '',
        address: '', // Cleared stale street address
        pin_code: res.pin_code || rawPin,
        lat: res.lat,
        lng: res.lng,
      });

      if (res.candidates && res.candidates.length > 1) {
        setCandidates(res.candidates);
      }

      if (bounds) {
        setZoomOverride({ center: [res.lat, res.lng], zoom: 13, bounds, nonce: Date.now() });
      } else {
        setZoomOverride({ center: [res.lat, res.lng], zoom: 13, nonce: Date.now() });
      }

      setStatusMsg(res.warning || `Verified Postal Area: ${res.formatted_address}`);
    } catch (err) {
      if (currentReqId !== requestIdRef.current) return;
      setStatusMsg(`PIN lookup failed (${err instanceof Error ? err.message : 'error'}). Please check network or place pin manually.`);
    } finally {
      if (currentReqId === requestIdRef.current) setSearching(false);
    }
  };

  // Quick Specific Place Search bar (auto-detects 6-digit PIN vs. text place)
  const handleQuickSearch = async () => {
    const q = quickQuery.trim();
    if (!q) {
      setStatusMsg('Please enter a place name or 6-digit Indian PIN code to search.');
      return;
    }

    // If query is exactly a 6-digit PIN, route directly to verified postal lookup
    if (/^\d{6}$/.test(q)) {
      await handleLookupAddressForPin(q);
      return;
    }

    if (q.length < 3) {
      setStatusMsg('Enter at least 3 characters (e.g. "Tumakuru", "Koramangala, Bengaluru", or "MG Road, Pune").');
      return;
    }

    const currentReqId = ++requestIdRef.current;
    const now = Date.now();
    if (now - lastNominatimCallRef.current < 1200) {
      setStatusMsg('Please wait 1 second between requests.');
      return;
    }
    lastNominatimCallRef.current = now;
    setSearching(true);
    setStatusMsg(`Searching place "${q}" on OpenStreetMap...`);
    setCandidates([]);

    try {
      const res = await apiClient.geocode({ query: q, mode: 'forward' });
      if (currentReqId !== requestIdRef.current) return;

      if (res.confidence === 'UNRESOLVED' || res.lat === 0) {
        setStatusMsg(res.warning || `Place "${q}" could not be located. Click directly on the map to place pin.`);
        return;
      }

      const bbox = res.boundingbox;
      const bounds: [[number, number], [number, number]] | null =
        bbox && bbox.length >= 4 ? [[bbox[0], bbox[2]], [bbox[1], bbox[3]]] : null;

      // Update fields cleanly without retaining stale address from another city
      onChange({
        country: res.country || value.country || 'India',
        state: res.state || value.state,
        city: res.city || value.city,
        locality: res.locality || '',
        address: res.formatted_address || '',
        pin_code: res.pin_code || '',
        lat: res.lat,
        lng: res.lng,
      });

      if (res.candidates && res.candidates.length > 1) {
        setCandidates(res.candidates);
      }

      if (bounds) {
        setZoomOverride({ center: [res.lat, res.lng], zoom: 14, bounds, nonce: Date.now() });
      } else {
        setZoomOverride({ center: [res.lat, res.lng], zoom: 14, nonce: Date.now() });
      }

      setStatusMsg(res.warning || `Geocoded: ${res.formatted_address}`);
    } catch (err) {
      if (currentReqId !== requestIdRef.current) return;
      setStatusMsg(`Search failed (${err instanceof Error ? err.message : 'error'}). Click map to place your pin.`);
    } finally {
      if (currentReqId === requestIdRef.current) setSearching(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <MapPin className="w-4 h-4 text-teal-600" />
          {title || 'OpenStreetMap Location Picker (Search Specific Place or Click Map)'}
        </div>
        <div className="flex flex-wrap gap-2">
          {/* Method A: Locate Address Fields */}
          <button
            type="button"
            onClick={handleLocateAddressFields}
            disabled={searching}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition disabled:opacity-60"
          >
            {searching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
            Locate Address Fields
          </button>

          {/* Method B: Lookup Address for Pin */}
          <button
            type="button"
            onClick={() => handleLookupAddressForPin()}
            disabled={searching}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold transition disabled:opacity-60"
          >
            <Compass className="w-3.5 h-3.5 text-teal-600" />
            Lookup Address for Pin
          </button>

          {/* Method C: All-India Map View */}
          <button
            type="button"
            onClick={() =>
              setZoomOverride({ center: [22.5937, 78.9629], zoom: 5, nonce: Date.now() })
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-300 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 text-xs font-semibold transition"
          >
            All-India Map View
          </button>
        </div>
      </div>

      {/* Quick Specific Place Search */}
      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          value={quickQuery}
          onChange={(e) => setQuickQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleQuickSearch();
            }
          }}
          placeholder="Search any corner of India — city, town, village, 6-digit PIN, or street (e.g. 572103, Tawang, Leh, 560001, Pollachi, Bhuj)..."
          className="flex-1 min-w-[240px] px-3 py-2 rounded-lg border border-teal-300 bg-white text-xs"
        />
        <button
          type="button"
          onClick={handleQuickSearch}
          disabled={searching}
          className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
        >
          {searching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
          Search Specific Place
        </button>
      </div>

      {/* Multiple Post Offices / Match Selector */}
      {candidates.length > 1 && (
        <div className="rounded-lg bg-white border border-teal-300 p-2.5 space-y-1.5 text-xs">
          <div className="font-bold text-teal-900">
            Multiple postal areas / matches found — click to select exact area:
          </div>
          <div className="space-y-1 max-h-36 overflow-y-auto">
            {candidates.map((c, idx) => (
              <button
                key={`${c.lat}-${c.lng}-${idx}`}
                type="button"
                onClick={() => applyCandidate(c)}
                className="w-full text-left px-2.5 py-1.5 rounded hover:bg-teal-50 border border-slate-200 flex items-center justify-between gap-2"
              >
                <span className="truncate text-slate-800 font-medium">
                  {c.post_office ? `${c.post_office} — ` : ''}{c.formatted_address}
                </span>
                <span className="font-mono text-[10px] text-teal-700 shrink-0">
                  {c.lat.toFixed(4)}, {c.lng.toFixed(4)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Address Fields Autofill Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
        <input
          type="text"
          placeholder="Country *"
          value={value.country}
          onChange={(e) => updateField({ country: e.target.value })}
          className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
        />
        <input
          type="text"
          list="whatif-india-states"
          placeholder="State / UT"
          value={value.state}
          onChange={(e) => updateField({ state: e.target.value })}
          className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
        />
        <datalist id="whatif-india-states">
          {INDIA_STATES_AND_UTS.map((st) => (
            <option key={st} value={st} />
          ))}
        </datalist>
        <input
          type="text"
          placeholder="City / Town / District *"
          value={value.city}
          onChange={(e) => updateField({ city: e.target.value })}
          className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
        />
        <input
          type="text"
          placeholder="Area / Locality"
          value={value.locality}
          onChange={(e) => updateField({ locality: e.target.value })}
          className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
        />
        <input
          type="text"
          placeholder="Street / Proposed Address"
          value={value.address}
          onChange={(e) => updateField({ address: e.target.value })}
          className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
        />
        <input
          type="text"
          placeholder="PIN / Postal Code"
          value={value.pin_code}
          onChange={(e) => updateField({ pin_code: e.target.value })}
          className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
        />
      </div>

      {/* Leaflet Map Display */}
      <div className="w-full h-60 rounded-xl border border-slate-300 overflow-hidden shadow-inner">
        <MapContainer center={[activeLat, activeLng]} zoom={14} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapBehaviorController
            lat={activeLat}
            lng={activeLng}
            zoomOverride={zoomOverride}
            onPickCoords={handleManualPinMove}
          />
          <Marker
            position={[activeLat, activeLng]}
            draggable
            icon={pinIcon}
            eventHandlers={{
              dragend: (e) => {
                const m = e.target as L.Marker;
                const pos = m.getLatLng();
                handleManualPinMove(pos.lat, pos.lng);
              },
            }}
          />
        </MapContainer>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
        <span className="inline-flex items-center gap-1">
          <Navigation className="w-3 h-3 text-teal-600" />
          Click map or drag pin to select coordinates manually.
        </span>
        <span
          className={`font-mono px-2.5 py-1 rounded border font-semibold ${
            hasLockedPin
              ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
              : 'bg-amber-50 text-amber-900 border-amber-300'
          }`}
        >
          {hasLockedPin
            ? `Pin Locked: ${activeLat.toFixed(5)}, ${activeLng.toFixed(5)}`
            : 'Text edited — will auto-geocode on submit (or click Map / Search)'}
        </span>
      </div>
      {statusMsg && (
        <p className="text-[11px] text-teal-900 bg-teal-50 border border-teal-200 px-2.5 py-1.5 rounded-lg">
          {statusMsg}
        </p>
      )}
    </div>
  );
}
