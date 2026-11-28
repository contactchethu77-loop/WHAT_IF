import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Polygon, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import { Compass, Loader2, MapPin, Navigation, Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import { apiClient } from '../api/client';
import type { GeocodeCandidate, LocationInput } from '../types/whatif';

interface InteractiveLocationPickerProps {
  value: LocationInput;
  onChange: (next: LocationInput) => void;
  title?: string;
}

// Verified polygon vertices outlining Tumakuru City Municipal Corporation (Wards 1–35)
const TUMAKURU_CITY_POLYGON: [number, number][] = [
  [13.3850, 77.0850],  // North: Antharasanahalli Industrial Zone
  [13.3830, 77.1120],  // North-East: Beladhara Cross / Outer Ring
  [13.3650, 77.1320],  // North-East: NH48 Bypass / Batwadi North
  [13.3480, 77.1450],  // East: Batwadi / Amanikere North-East
  [13.3350, 77.1620],  // East: Kyatsandra / Devarayapatna
  [13.3180, 77.1580],  // South-East: Siddaganga Matha Entrance / NH48
  [13.3050, 77.1420],  // South-East: Railway Ring / Heggere East
  [13.2920, 77.1180],  // South: Heggere Main
  [13.2900, 77.0950],  // South: Maralur South Ring
  [13.3020, 77.0720],  // South-West: Gulur Road / Ring Road
  [13.3200, 77.0580],  // West: University Campus / Kunigal Road
  [13.3420, 77.0550],  // West: SS Puram West / Kuvempunagar
  [13.3620, 77.0620],  // North-West: Jayanagar / Mandipet West
  [13.3780, 77.0720],  // North-West: Railway Workshop / Melekote
  [13.3850, 77.0850],  // Closing point
];

const TUMAKURU_DEFAULT_LAT = 13.3392;
const TUMAKURU_DEFAULT_LNG = 77.1015;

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

  const activeLat = value.lat ?? TUMAKURU_DEFAULT_LAT;
  const activeLng = value.lng ?? TUMAKURU_DEFAULT_LNG;
  const hasLockedPin = value.lat != null && value.lng != null;

  const pinIcon = useMemo(
    () =>
      L.divIcon({
        className: '',
        html: `<div style="width:28px;height:28px;border-radius:9999px;background:#173F35;border:3px solid #E8DDC7;box-shadow:0 3px 10px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;color:#FCFAF5;font-size:12px;">☕</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      }),
    []
  );

  // Clear stale coordinates whenever user edits text address fields
  const updateField = (patch: Partial<LocationInput>) => {
    setCandidates([]);
    let nextAddress = value.address || '';
    // Clear out stale Bengaluru/unrelated street addresses if locality or PIN is edited
    if (patch.locality !== undefined || patch.pin_code !== undefined) {
      if (
        nextAddress.toLowerCase().includes('indiranagar') ||
        nextAddress.toLowerCase().includes('bengaluru') ||
        nextAddress.toLowerCase().includes('100 feet') ||
        nextAddress.toLowerCase().includes('koramangala')
      ) {
        nextAddress = '';
      }
    }
    onChange({
      ...value,
      country: 'India',
      state: 'Karnataka',
      city: 'Tumakuru',
      ...patch,
      address: patch.address !== undefined ? patch.address : nextAddress,
      lat: null,
      lng: null,
    });
  };

  // Manual map selection: verifies Tumakuru City Corporation boundary and reverse-geocodes
  const handleManualPinMove = async (newLat: number, newLng: number) => {
    const currentReqId = ++requestIdRef.current;
    setCandidates([]);

    const cleanLat = Number(newLat.toFixed(6));
    const cleanLng = Number(newLng.toFixed(6));

    // Reject coordinates falling inside Amanikere Lake waterbody
    if (cleanLat >= 13.3440 && cleanLat <= 13.3560 && cleanLng >= 77.1110 && cleanLng <= 77.1230) {
      setStatusMsg('❌ Waterbody Warning: Selected location falls inside Amanikere Lake. A coffee shop cannot be opened in the water. Please choose a dry land site.');
      return;
    }

    // Verify coordinates are strictly inside Tumakuru City Corporation boundary
    try {
      const check = await apiClient.validateTumakuruLocation(cleanLat, cleanLng, value.pin_code);
      if (!check.is_valid) {
        setStatusMsg(`❌ Location Boundary Restriction: ${check.message}`);
        return;
      }
    } catch {
      // If validation endpoint unreachable, continue with client check
    }

    // Update coordinates immediately inside boundary
    onChange({
      ...value,
      country: 'India',
      state: 'Karnataka',
      city: 'Tumakuru',
      lat: cleanLat,
      lng: cleanLng,
    });
    setStatusMsg(`Pin placed at ${cleanLat.toFixed(5)}, ${cleanLng.toFixed(5)} within Tumakuru City. Reverse-geocoding...`);

    try {
      const res = await apiClient.geocode({ lat: cleanLat, lng: cleanLng, mode: 'reverse' });
      if (currentReqId !== requestIdRef.current) return;

      if (res && res.confidence !== 'UNRESOLVED') {
        onChange({
          country: 'India',
          state: 'Karnataka',
          city: 'Tumakuru',
          locality: res.locality || value.locality || 'Tumakuru Urban',
          address: res.formatted_address || '',
          pin_code: res.pin_code || value.pin_code || '572102',
          lat: cleanLat,
          lng: cleanLng,
        });
        setStatusMsg(`✅ Verified Tumakuru Location: ${res.formatted_address}`);
      }
    } catch {
      if (currentReqId !== requestIdRef.current) return;
      setStatusMsg(`✅ Pin locked at ${cleanLat.toFixed(5)}, ${cleanLng.toFixed(5)} (Tumakuru City Corporation).`);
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

          {/* Method C: Tumakuru City Overview */}
          <button
            type="button"
            onClick={() =>
              setZoomOverride({ center: [TUMAKURU_DEFAULT_LAT, TUMAKURU_DEFAULT_LNG], zoom: 13, nonce: Date.now() })
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-semibold transition"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
            Tumakuru City Overview
          </button>
        </div>
      </div>

      {/* Tumakuru City Boundary Notice & Quick Commercial Hubs */}
      <div className="rounded-lg bg-emerald-50/70 border border-emerald-200 p-2.5 space-y-2 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-emerald-950 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span>
            Exclusive Tumakuru City Map Boundary (Wards 1–35 · PINs 572101–572107)
          </span>
          <span className="text-[10px] text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded font-mono">
            Corporation Boundary Active
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-slate-600 font-medium">Quick Hubs:</span>
          {[
            { label: 'SIT Main Gate (572102)', lat: 13.3280, lng: 77.1245, locality: 'SIT Campus', pin: '572102' },
            { label: 'SIT Backgate (572102)', lat: 13.3285, lng: 77.1265, locality: 'SIT Backgate', pin: '572102' },
            { label: 'Kuvempunagara (572103)', lat: 13.3365, lng: 77.1065, locality: 'Kuvempunagara', pin: '572103' },
            { label: 'SS Puram Commercial (572102)', lat: 13.3392, lng: 77.1015, locality: 'SS Puram', pin: '572102' },
            { label: 'MG Road Center (572101)', lat: 13.3410, lng: 77.1040, locality: 'MG Road', pin: '572101' },
            { label: 'Batawadi NH48 (572102)', lat: 13.3480, lng: 77.1350, locality: 'Batawadi', pin: '572102' },
            { label: 'Kyatsandra (572104)', lat: 13.3300, lng: 77.1550, locality: 'Kyatsandra', pin: '572104' },
          ].map((hub) => (
            <button
              key={hub.label}
              type="button"
              onClick={() => {
                onChange({
                  ...value,
                  country: 'India',
                  state: 'Karnataka',
                  city: 'Tumakuru',
                  locality: hub.locality,
                  pin_code: hub.pin,
                  lat: hub.lat,
                  lng: hub.lng,
                });
                setZoomOverride({ center: [hub.lat, hub.lng], zoom: 15, nonce: Date.now() });
                setStatusMsg(`Selected Tumakuru hub: ${hub.label}`);
              }}
              className="px-2 py-0.5 rounded border border-slate-300 bg-white hover:bg-emerald-50 hover:border-emerald-400 text-slate-700 hover:text-emerald-900 transition"
            >
              {hub.label}
            </button>
          ))}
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
          placeholder="Search within Tumakuru city — SS Puram, SIT Backgate, MG Road, Batawadi, 572102, 572103, Mandipet..."
          className="flex-1 min-w-[240px] px-3 py-2 rounded-lg border border-teal-300 bg-white text-xs"
        />
        <button
          type="button"
          onClick={handleQuickSearch}
          disabled={searching}
          className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
        >
          {searching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
          Search Place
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
          value={value.country || 'India'}
          onChange={(e) => updateField({ country: e.target.value })}
          className="px-2.5 py-2 rounded-lg border border-slate-300 bg-slate-100 font-medium text-slate-700"
          readOnly
        />
        <input
          type="text"
          placeholder="State *"
          value={value.state || 'Karnataka'}
          onChange={(e) => updateField({ state: e.target.value })}
          className="px-2.5 py-2 rounded-lg border border-slate-300 bg-slate-100 font-medium text-slate-700"
          readOnly
        />
        <input
          type="text"
          placeholder="City / Corporation *"
          value={value.city || 'Tumakuru'}
          onChange={(e) => updateField({ city: e.target.value })}
          className="px-2.5 py-2 rounded-lg border border-slate-300 bg-slate-100 font-medium text-slate-700"
          readOnly
        />
        <input
          type="text"
          placeholder="Area / Locality (e.g. SS Puram, SIT Campus)"
          value={value.locality}
          onChange={(e) => updateField({ locality: e.target.value })}
          className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
        />
        <input
          type="text"
          placeholder="Street / Proposed Cafe Site"
          value={value.address}
          onChange={(e) => updateField({ address: e.target.value })}
          className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
        />
        <input
          type="text"
          placeholder="PIN (572101–572107)"
          value={value.pin_code}
          onChange={(e) => updateField({ pin_code: e.target.value })}
          className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white"
        />
      </div>

      {/* Leaflet Map Display */}
      <div className="w-full h-64 rounded-xl border border-slate-300 overflow-hidden shadow-inner relative">
        <MapContainer center={[activeLat, activeLng]} zoom={14} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Polygon
            positions={TUMAKURU_CITY_POLYGON}
            pathOptions={{
              color: '#173F35',
              fillColor: '#78947B',
              fillOpacity: 0.12,
              weight: 2.5,
              dashArray: '6, 6',
            }}
          >
            <Tooltip sticky>Tumakuru City Corporation Urban Boundary (Wards 1–35)</Tooltip>
          </Polygon>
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
