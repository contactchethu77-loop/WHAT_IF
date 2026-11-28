import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Circle,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  AlertTriangle,
  Building,
  Clock,
  Crosshair,
  ExternalLink,
  Filter,
  Globe,
  Loader2,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';
import { apiClient } from '../api/client';
import type {
  BusinessPOV,
  CompetitorClassification,
  DiscoveredBusiness,
  GeocodeCandidate,
  LocationAIInsightsResponse,
  LocationCompareResponse,
  LocationInput,
  LocationRiskResponse,
  MarketAnalysisResponse,
} from '../types/whatif';

interface MarketCompetitorMapPageProps {
  pov: BusinessPOV;
  businessTitle: string;
  centerLat: number;
  centerLng: number;
  localityLabel: string;
  initialRadiusM: number;
  initialBusinesses: DiscoveredBusiness[];
  initialMarketAnalysis: MarketAnalysisResponse;
  initialAiInsights: LocationAIInsightsResponse;
}

const MARKER_META: Record<
  CompetitorClassification,
  { label: string; color: string; badgeCls: string }
> = {
  proposed_location: {
    label: 'Proposed / Operating Business',
    color: '#173F35',
    badgeCls: 'bg-forest text-sand border-forest-border',
  },
  direct_competitor: {
    label: 'Direct Competitor',
    color: '#dc2626',
    badgeCls: 'bg-red-100 text-red-800 border-red-200',
  },
  indirect_competitor: {
    label: 'Indirect Competitor',
    color: '#eab308',
    badgeCls: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  },
  related_business: {
    label: 'Related / Complementary',
    color: '#16a34a',
    badgeCls: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  supplier_distributor: {
    label: 'Supplier / Distributor',
    color: '#2563eb',
    badgeCls: 'bg-blue-100 text-blue-800 border-blue-200',
  },
};

function zoomForRadius(r: number): number {
  if (r <= 500) return 16;
  if (r <= 1000) return 15;
  if (r <= 3000) return 14;
  if (r <= 5000) return 13;
  if (r <= 10000) return 12;
  return 11;
}

function MapViewController({
  focusCoords,
  focusZoom,
  mapPickMode,
  onPickCoords,
}: {
  focusCoords: [number, number] | null;
  focusZoom: number;
  mapPickMode: 'none' | 'main' | 'candidate';
  onPickCoords: (lat: number, lng: number) => void;
}) {
  const map = useMap();

  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 120);
    return () => clearTimeout(t);
  }, [map]);

  useEffect(() => {
    if (focusCoords) {
      map.setView(focusCoords, focusZoom, { animate: true });
    }
  }, [focusCoords, focusZoom, map]);

  useMapEvents({
    click(e) {
      if (mapPickMode !== 'none') {
        onPickCoords(e.latlng.lat, e.latlng.lng);
      }
    },
  });

  return null;
}

export function MarketCompetitorMapPage({
  pov,
  businessTitle,
  centerLat,
  centerLng,
  localityLabel,
  initialRadiusM,
  initialBusinesses,
  initialMarketAnalysis,
  initialAiInsights,
}: MarketCompetitorMapPageProps) {
  // Live explorable location & category state
  const [activeLat, setActiveLat] = useState<number>(centerLat);
  const [activeLng, setActiveLng] = useState<number>(centerLng);
  const [activeLocality, setActiveLocality] = useState<string>(localityLabel);
  const [activeBusinessType, setActiveBusinessType] = useState<string>(businessTitle);
  const [placeSearchInput, setPlaceSearchInput] = useState<string>('');
  const [placeCandidates, setPlaceCandidates] = useState<GeocodeCandidate[]>([]);
  const [geocodingPlace, setGeocodingPlace] = useState(false);
  const [relocateMode, setRelocateMode] = useState(false);
  const lastGeoRef = useRef<number>(0);

  const [radiusM, setRadiusM] = useState<number>(Math.min(15000, initialRadiusM));
  const [businesses, setBusinesses] = useState<DiscoveredBusiness[]>(initialBusinesses);
  const [market, setMarket] = useState<MarketAnalysisResponse>(initialMarketAnalysis);
  const [aiInsights, setAiInsights] = useState<LocationAIInsightsResponse>(initialAiInsights);
  const [locRisk, setLocRisk] = useState<LocationRiskResponse | null>(null);
  const [loadingDiscovery, setLoadingDiscovery] = useState(false);
  const [queryStatusNote, setQueryStatusNote] = useState<string>(
    initialBusinesses.length === 0
      ? initialMarketAnalysis.data_limitations?.[0] ||
          `0 businesses discovered via ${initialMarketAnalysis.provider}. Try expanding radius or clicking Refresh Overpass.`
      : ''
  );
  const [isCachedResult, setIsCachedResult] = useState<boolean>(false);

  // Filters
  const [enabledTypes, setEnabledTypes] = useState<Record<CompetitorClassification, boolean>>({
    proposed_location: true,
    direct_competitor: true,
    indirect_competitor: true,
    related_business: true,
    supplier_distributor: true,
  });
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [maxDistanceM, setMaxDistanceM] = useState<number>(Math.min(15000, initialRadiusM));

  // Selected Business & Map Focus
  const [selectedBiz, setSelectedBiz] = useState<DiscoveredBusiness | null>(null);
  const [selectedDetailsNote, setSelectedDetailsNote] = useState<string>('');
  const [focusCoords, setFocusCoords] = useState<[number, number] | null>([centerLat, centerLng]);
  const [focusZoom, setFocusZoom] = useState<number>(() => zoomForRadius(Math.min(15000, initialRadiusM)));

  // Multi-Location Comparison
  const [pickingCandidateIdx, setPickingCandidateIdx] = useState<number | null>(null);
  const [compareCandidates, setCompareCandidates] = useState<{ label: string; location: LocationInput }[]>([
    {
      label: localityLabel || 'Primary Site',
      location: {
        country: '',
        state: '',
        city: localityLabel.split(',')[0] || '',
        locality: localityLabel,
        address: '',
        pin_code: '',
        lat: centerLat,
        lng: centerLng,
      },
    },
    {
      label: 'Comparison Site B (Nearby Offset)',
      location: {
        country: '',
        state: '',
        city: '',
        locality: '',
        address: '',
        pin_code: '',
        lat: Number((centerLat + 0.018).toFixed(5)),
        lng: Number((centerLng + 0.015).toFixed(5)),
      },
    },
  ]);
  const [compareResult, setCompareResult] = useState<LocationCompareResponse | null>(null);
  const [comparing, setComparing] = useState(false);

  useEffect(() => {
    apiClient
      .locationRisk({ pov, market_analysis: market })
      .then(setLocRisk)
      .catch(() => null);
  }, [pov, market]);

  const categories = useMemo(() => {
    const set = new Set(businesses.map((b) => b.category));
    return ['ALL', ...Array.from(set).sort()];
  }, [businesses]);

  const filteredBusinesses = useMemo(() => {
    return businesses.filter((b) => {
      if (!enabledTypes[b.classification]) return false;
      if (categoryFilter !== 'ALL' && b.category !== categoryFilter) return false;
      if (b.distance_m > maxDistanceM) return false;
      return true;
    });
  }, [businesses, enabledTypes, categoryFilter, maxDistanceM]);

  const homeIcon = useMemo(
    () =>
      L.divIcon({
        className: '',
        html: `<div style="width:28px;height:28px;border-radius:9999px;background:#173F35;border:3px solid #E8DDC7;box-shadow:0 4px 12px rgba(16,47,40,.55);display:flex;align-items:center;justify-content:center;color:#FCFAF5;font-weight:800;font-size:12px;">★</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      }),
    []
  );

  const markerIcons = useMemo(() => {
    const map: Record<string, L.DivIcon> = {};
    (Object.keys(MARKER_META) as CompetitorClassification[]).forEach((cls) => {
      map[cls] = L.divIcon({
        className: '',
        html: `<div style="width:18px;height:18px;border-radius:9999px;background:${MARKER_META[cls].color};border:2.5px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,.35);"></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });
    });
    return map;
  }, []);

  const handleSelectBusiness = async (biz: DiscoveredBusiness) => {
    setSelectedBiz(biz);
    setFocusCoords([biz.lat, biz.lng]);
    setFocusZoom(16);
    try {
      const det = await apiClient.competitorDetails(biz.provider_id, biz);
      setSelectedDetailsNote(det.unavailable_metrics_notice);
    } catch {
      setSelectedDetailsNote('Missing fields & private financial metrics are unavailable in OpenStreetMap and never invented.');
    }
  };

  const runDiscoveryForLocation = async (
    targetLat: number,
    targetLng: number,
    targetLocality: string,
    targetBizType: string,
    targetRadius: number
  ) => {
    const safeR = Math.max(500, Math.min(15000, targetRadius));
    setActiveLat(targetLat);
    setActiveLng(targetLng);
    setActiveLocality(targetLocality);
    setActiveBusinessType(targetBizType);
    setRadiusM(safeR);
    setMaxDistanceM(safeR);
    setFocusCoords([targetLat, targetLng]);
    setFocusZoom(zoomForRadius(safeR));
    setSelectedBiz(null);
    setLoadingDiscovery(true);
    setQueryStatusNote('');

    try {
      const disc = await apiClient.nearbyBusinesses({
        lat: targetLat,
        lng: targetLng,
        business_type: targetBizType,
        radius_m: safeR,
        page: 1,
        page_size: 200,
      });
      setBusinesses(disc.businesses);
      setIsCachedResult(disc.cached);
      setQueryStatusNote(disc.coverage_disclaimer);

      const mkt = await apiClient.marketAnalysis({
        lat: targetLat,
        lng: targetLng,
        business_type: targetBizType,
        locality: targetLocality,
        radius_m: safeR,
        pov,
        businesses: disc.businesses,
      });
      setMarket(mkt);

      const ai = await apiClient.locationAiInsights({
        pov,
        business_name_or_idea: targetBizType,
        business_type: targetBizType,
        business_description: targetBizType,
        locality: targetLocality,
        lat: targetLat,
        lng: targetLng,
        radius_m: safeR,
        provider: disc.provider,
        retrieved_at_utc: disc.retrieved_at_utc,
        discovered_competitors: disc.businesses,
        market_analysis: mkt,
        other_locations_count: compareCandidates.length,
      });
      setAiInsights(ai);
    } catch (err) {
      setQueryStatusNote(err instanceof Error ? err.message : 'Discovery error');
    } finally {
      setLoadingDiscovery(false);
    }
  };

  const handleSearchSpecificPlace = async () => {
    const q = placeSearchInput.trim();
    if (q.length < 3) {
      setQueryStatusNote('Enter at least 3 characters to search a specific place (or use "Click Map to Place Business Pin").');
      return;
    }
    const now = Date.now();
    if (now - lastGeoRef.current < 1400) {
      setQueryStatusNote('Rate-limit protection: wait 1.5 seconds between Nominatim searches.');
      return;
    }
    lastGeoRef.current = now;
    setGeocodingPlace(true);
    setPlaceCandidates([]);
    try {
      const res = await apiClient.geocode({ query: q, mode: 'forward' });
      if (res.candidates && res.candidates.length > 1) {
        setPlaceCandidates(res.candidates);
      }
      await runDiscoveryForLocation(res.lat, res.lng, res.formatted_address, activeBusinessType, radiusM);
      if (res.warning) setQueryStatusNote((prev) => `${res.warning} ${prev}`);
    } catch (err) {
      setQueryStatusNote(err instanceof Error ? err.message : 'Failed to geocode specific place');
    } finally {
      setGeocodingPlace(false);
    }
  };

  const runLocationComparison = async () => {
    setComparing(true);
    try {
      const res = await apiClient.compareLocations({
        business_type: activeBusinessType,
        radius_m: radiusM,
        candidates: compareCandidates,
      });
      setCompareResult(res);
    } finally {
      setComparing(false);
    }
  };

  const mapPickMode = pickingCandidateIdx !== null ? 'candidate' : relocateMode ? 'main' : 'none';

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header, Specific Place Search & Radius Controls */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800 text-[11px] font-bold">
                MARKET AND COMPETITOR MAP ANALYSIS (OPENSTREETMAP + OVERPASS)
              </span>
              <span className="text-xs text-slate-500 font-mono">
                {market.provider} {isCachedResult ? '(Cached)' : ''}
              </span>
              <span className="text-xs text-slate-700 font-mono bg-slate-100 px-2 py-0.5 rounded font-semibold">
                {activeLat.toFixed(5)}, {activeLng.toFixed(5)}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">
              {activeBusinessType} · <span className="text-teal-700">{activeLocality}</span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[500, 1000, 3000, 5000, 10000, 15000].map((r) => (
              <button
                key={r}
                onClick={() => runDiscoveryForLocation(activeLat, activeLng, activeLocality, activeBusinessType, r)}
                disabled={loadingDiscovery}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                  radiusM === r
                    ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                {loadingDiscovery && radiusM === r ? <Loader2 className="w-3.5 h-3.5 animate-spin inline mr-1" /> : null}
                {r < 1000 ? `${r} m` : `${r / 1000} km`}
              </button>
            ))}
          </div>
        </div>

        {/* Specific Place Search + Category Switcher + Click-to-Relocate Pin Bar */}
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
          <div className="flex flex-wrap gap-2 items-center">
            <input
              type="text"
              value={placeSearchInput}
              onChange={(e) => setPlaceSearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSearchSpecificPlace();
                }
              }}
              placeholder="Explore any corner of India — town, village, PIN code, or street (e.g. Tawang, Leh, 623526, T Nagar Chennai)..."
              className="flex-1 min-w-[260px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
            />
            <input
              type="text"
              value={activeBusinessType}
              onChange={(e) => setActiveBusinessType(e.target.value)}
              placeholder="Business category"
              className="w-44 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
              title="Change business type (e.g. Coffee Shop, Supermarket, Pharmacy, Clothing Store, Manufacturing)"
            />
            <button
              type="button"
              onClick={handleSearchSpecificPlace}
              disabled={geocodingPlace || loadingDiscovery}
              className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              {geocodingPlace ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              Go to Place &amp; Discover
            </button>
            <button
              type="button"
              onClick={() => {
                setFocusCoords([22.5937, 78.9629]);
                setFocusZoom(5);
                setRelocateMode(true);
                setPickingCandidateIdx(null);
              }}
              className="px-3 py-2 rounded-lg border border-indigo-300 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 text-xs font-semibold transition"
              title="Zoom out across India and click any region to relocate pin & scan businesses"
            >
              All-India View
            </button>
            <button
              type="button"
              onClick={() => {
                setPickingCandidateIdx(null);
                setRelocateMode(!relocateMode);
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border transition ${
                relocateMode
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5" />
              {relocateMode ? 'Click Map Now to Drop Pin...' : 'Click Map to Move Business Pin'}
            </button>
            <button
              type="button"
              onClick={() => runDiscoveryForLocation(activeLat, activeLng, activeLocality, activeBusinessType, radiusM)}
              disabled={loadingDiscovery}
              className="px-3 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              {loadingDiscovery ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              Refresh Overpass
            </button>
          </div>

          {placeCandidates.length > 1 && (
            <div className="bg-white border border-teal-300 rounded-lg p-2.5 space-y-1 text-xs">
              <div className="font-bold text-teal-900">Select exact matching place:</div>
              <div className="grid sm:grid-cols-2 gap-1.5 max-h-32 overflow-y-auto">
                {placeCandidates.map((c, idx) => (
                  <button
                    key={`${c.lat}-${c.lng}-${idx}`}
                    type="button"
                    onClick={() => {
                      setPlaceCandidates([]);
                      runDiscoveryForLocation(c.lat, c.lng, c.formatted_address, activeBusinessType, radiusM);
                    }}
                    className="text-left px-2.5 py-1.5 rounded border border-slate-200 hover:bg-teal-50 flex items-center justify-between gap-2"
                  >
                    <span className="truncate text-slate-800">{c.formatted_address}</span>
                    <span className="font-mono text-[10px] text-teal-700 shrink-0">
                      {c.lat.toFixed(4)}, {c.lng.toFixed(4)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
            <div className="text-[11px] font-semibold text-slate-600">Discovered Businesses</div>
            <div className="text-2xl font-extrabold text-slate-900">{market.total_discovered}</div>
          </div>
          <div className="rounded-xl bg-red-50 border border-red-200 p-3">
            <div className="text-[11px] font-semibold text-red-700">Direct Competitors</div>
            <div className="text-2xl font-extrabold text-red-900">{market.direct_competitors_count}</div>
          </div>
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
            <div className="text-[11px] font-semibold text-amber-700">Indirect Competitors</div>
            <div className="text-2xl font-extrabold text-amber-900">{market.indirect_competitors_count}</div>
          </div>
          <div className="rounded-xl bg-teal-50 border border-teal-200 p-3">
            <div className="text-[11px] font-semibold text-teal-700">Related &amp; Suppliers</div>
            <div className="text-2xl font-extrabold text-teal-900">
              {market.related_businesses_count + market.suppliers_count}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
            <div className="text-[11px] font-semibold text-slate-600">Density / km²</div>
            <div className="text-2xl font-extrabold text-slate-900">{market.density_per_km2}</div>
          </div>
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
            <div className="text-[11px] font-semibold text-emerald-700">Location Suitability</div>
            <div className="text-2xl font-extrabold text-emerald-900">{market.location_suitability_score}/100</div>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 font-bold text-slate-700">
              <Filter className="w-3.5 h-3.5" /> Markers:
            </span>
            {(
              ['direct_competitor', 'indirect_competitor', 'related_business', 'supplier_distributor'] as CompetitorClassification[]
            ).map((cls) => {
              const meta = MARKER_META[cls];
              const active = enabledTypes[cls];
              return (
                <button
                  key={cls}
                  onClick={() => setEnabledTypes({ ...enabledTypes, [cls]: !active })}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold transition ${
                    active ? meta.badgeCls : 'bg-slate-100 text-slate-400 border-slate-200'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: meta.color }} />
                  {meta.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === 'ALL' ? 'All OSM Categories' : c}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-600">Max {maxDistanceM} m</span>
              <input
                type="range"
                min={250}
                max={radiusM}
                step={250}
                value={maxDistanceM}
                onChange={(e) => setMaxDistanceM(Number(e.target.value))}
                className="accent-teal-600"
              />
            </div>
          </div>
        </div>

        {queryStatusNote && (
          <div
            className={`text-xs px-3 py-2.5 rounded-lg border font-medium ${
              businesses.length === 0
                ? 'bg-amber-50 border-amber-300 text-amber-950'
                : 'bg-teal-50 border-teal-200 text-teal-900'
            }`}
          >
            {queryStatusNote}
          </div>
        )}
      </div>

      {/* Main Split: React-Leaflet Interactive Map + List View */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-3">
          {relocateMode && (
            <div className="rounded-xl bg-indigo-600 text-white px-4 py-2.5 text-xs font-semibold flex items-center justify-between">
              <span>Click anywhere on the map below to relocate your business pin and run Overpass discovery there.</span>
              <button onClick={() => setRelocateMode(false)} className="underline font-bold">
                Cancel
              </button>
            </div>
          )}
          {pickingCandidateIdx !== null && (
            <div className="rounded-xl bg-indigo-600 text-white px-4 py-2.5 text-xs font-semibold flex items-center justify-between">
              <span>
                Click anywhere on the map to set coordinates for "{compareCandidates[pickingCandidateIdx]?.label}"
              </span>
              <button onClick={() => setPickingCandidateIdx(null)} className="underline font-bold">
                Cancel
              </button>
            </div>
          )}

          <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
            <div className="w-full h-[520px]">
              <MapContainer center={[activeLat, activeLng]} zoom={14} style={{ height: '100%', width: '100%' }}>
                <TileLayer
                  attribution="&copy; OpenStreetMap contributors"
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <MapViewController
                  focusCoords={focusCoords}
                  focusZoom={focusZoom}
                  mapPickMode={mapPickMode}
                  onPickCoords={(lat, lng) => {
                    if (pickingCandidateIdx !== null) {
                      const next = [...compareCandidates];
                      const item = next[pickingCandidateIdx];
                      if (item) {
                        next[pickingCandidateIdx] = {
                          ...item,
                          location: {
                            ...item.location,
                            lat: Number(lat.toFixed(6)),
                            lng: Number(lng.toFixed(6)),
                          },
                        };
                        setCompareCandidates(next);
                      }
                      setPickingCandidateIdx(null);
                    } else if (relocateMode) {
                      setRelocateMode(false);
                      runDiscoveryForLocation(
                        Number(lat.toFixed(6)),
                        Number(lng.toFixed(6)),
                        `Custom Map Pin (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
                        activeBusinessType,
                        radiusM
                      );
                    }
                  }}
                />
                <Circle
                  center={[activeLat, activeLng]}
                  radius={radiusM}
                  pathOptions={{ color: '#0f766e', fillColor: '#14b8a6', fillOpacity: 0.08, weight: 2, dashArray: '6,4' }}
                />
                <Marker position={[activeLat, activeLng]} icon={homeIcon}>
                  <Popup>
                    <div className="text-xs space-y-1">
                      <div className="font-bold">{activeBusinessType}</div>
                      <div>{activeLocality}</div>
                      <div className="font-mono text-[10px]">
                        {activeLat.toFixed(5)}, {activeLng.toFixed(5)} · Radius {radiusM} m
                      </div>
                    </div>
                  </Popup>
                </Marker>

                {filteredBusinesses.map((biz) => (
                  <Marker
                    key={biz.provider_id}
                    position={[biz.lat, biz.lng]}
                    icon={markerIcons[biz.classification] || markerIcons.related_business}
                    eventHandlers={{
                      click: () => handleSelectBusiness(biz),
                    }}
                  >
                    <Tooltip direction="top">
                      {biz.name} ({Math.round(biz.distance_m)} m)
                    </Tooltip>
                    <Popup>
                      <div className="text-xs space-y-1 max-w-[220px]">
                        <div className="font-bold text-slate-900">{biz.name}</div>
                        <div className="text-slate-600">
                          {biz.category} · {MARKER_META[biz.classification].label}
                        </div>
                        <div className="text-slate-600">{biz.address}</div>
                        <div className="font-semibold text-teal-700">{Math.round(biz.distance_m)} m away</div>
                      </div>
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            </div>
            <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2">
              <span>{market.openstreetmap_attribution || '© OpenStreetMap contributors (ODbL) via Overpass API'}</span>
              <span>Retrieved UTC: {new Date(market.retrieved_at_utc).toLocaleString()}</span>
            </div>
          </div>

          {selectedBiz && (
            <div className="rounded-2xl bg-white border-2 border-teal-500 p-5 shadow-md space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${MARKER_META[selectedBiz.classification].badgeCls}`}>
                    {MARKER_META[selectedBiz.classification].label} · {selectedBiz.category}
                  </span>
                  <h3 className="text-lg font-bold text-slate-900 mt-1">{selectedBiz.name}</h3>
                  <p className="text-xs text-slate-600">{selectedBiz.address}</p>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-teal-700">{Math.round(selectedBiz.distance_m)} m away</div>
                  <div className="text-[11px] font-mono text-slate-500">{selectedBiz.provider_id}</div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                  <div className="text-[10px] text-slate-500 flex items-center gap-1"><Clock className="w-3 h-3" /> Opening Hours</div>
                  <div className="font-semibold text-slate-800">{selectedBiz.opening_hours || 'Missing in OSM tags'}</div>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                  <div className="text-[10px] text-slate-500 flex items-center gap-1"><Phone className="w-3 h-3" /> Contact Phone</div>
                  <div className="font-semibold text-slate-800">{selectedBiz.phone || 'Missing in OSM tags'}</div>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                  <div className="text-[10px] text-slate-500 flex items-center gap-1"><Globe className="w-3 h-3" /> Website</div>
                  {selectedBiz.website ? (
                    <a href={selectedBiz.website} target="_blank" rel="noreferrer" className="font-semibold text-teal-700 inline-flex items-center gap-1 hover:underline truncate">
                      Visit Site <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <div className="font-semibold text-slate-500">Missing in OSM tags</div>
                  )}
                </div>
              </div>

              <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-[11px] text-rose-800">
                <strong>Missing &amp; Restricted Metrics:</strong>{' '}
                {selectedDetailsNote || 'Competitor revenue, profit, sales volume, customer count & prices are unavailable in OpenStreetMap and never invented.'}
              </div>
            </div>
          )}
        </div>

        {/* Synced Competitor List View */}
        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col h-[565px]">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              Nearby Mapped Businesses ({filteredBusinesses.length})
            </h3>
            <button
              onClick={() => {
                setFocusCoords([activeLat, activeLng]);
                setFocusZoom(zoomForRadius(radiusM));
              }}
              className="text-[11px] font-semibold text-teal-700 hover:underline inline-flex items-center gap-1"
            >
              <RefreshCw className="w-3 h-3" /> Center Map
            </button>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filteredBusinesses.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 space-y-2">
                <Building className="w-8 h-8 mx-auto text-slate-300" />
                <p>No mapped businesses found for the selected filters or Overpass returned 0 POIs in this radius.</p>
              </div>
            ) : (
              filteredBusinesses.map((b) => {
                const meta = MARKER_META[b.classification];
                const isSel = selectedBiz?.provider_id === b.provider_id;
                return (
                  <button
                    key={b.provider_id}
                    onClick={() => handleSelectBusiness(b)}
                    className={`w-full text-left p-3.5 hover:bg-slate-50 transition flex items-start justify-between gap-3 ${
                      isSel ? 'bg-teal-50/70 border-l-4 border-teal-600' : ''
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${meta.badgeCls}`}>
                          {b.classification.replace('_', ' ')}
                        </span>
                        <span className="text-[11px] text-slate-500 truncate">{b.category}</span>
                      </div>
                      <div className="font-bold text-sm text-slate-900 truncate">{b.name}</div>
                      <div className="text-[11px] text-slate-600 truncate">{b.address}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-bold text-slate-800">{Math.round(b.distance_m)} m</div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Distance Distribution + Category Breakdown + Suitability & Limitations */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Distance Distribution</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={market.distance_distribution}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="band_label" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <RechartsTooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="direct" name="Direct" fill="#dc2626" radius={[4, 4, 0, 0]} />
                <Bar dataKey="indirect" name="Indirect" fill="#d97706" radius={[4, 4, 0, 0]} />
                <Bar dataKey="related" name="Related" fill="#0d9488" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Category Breakdown &amp; Clusters</h3>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={market.category_distribution} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis dataKey="category" type="category" width={92} tick={{ fontSize: 10 }} />
                <RechartsTooltip />
                <Bar dataKey="count" name="Businesses" fill="#0f766e" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="text-[11px] text-slate-600 space-y-1">
            {market.clusters.slice(0, 2).map((c) => (
              <div key={c.cluster_id} className="bg-slate-50 px-2.5 py-1.5 rounded border border-slate-200">
                <strong>Cluster #{c.cluster_id} ({c.concentration_level}):</strong> {c.business_count} POIs ({c.direct_count} direct, {c.dominant_category})
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-amber-600" /> Suitability, Limitations &amp; Risk
          </h3>
          <div className="space-y-2 text-xs text-slate-700">
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
              <strong>Status:</strong> {market.saturation_status} · Accessibility {market.accessibility_score}/100 · Anchors {market.complementary_anchor_score}/100
              {locRisk && <span className="ml-2 font-bold text-amber-800">(Location Risk Share: {locRisk.location_share_of_total_risk_pct}%)</span>}
            </div>
            <ul className="list-disc pl-4 space-y-1 text-[11px]">
              {market.underserved_signals.map((u, i) => <li key={i}>{u}</li>)}
            </ul>
            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900 space-y-1">
              <div className="font-bold flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" /> Data Limitations:
              </div>
              {market.data_limitations.map((lim, i) => <div key={i}>• {lim}</div>)}
            </div>
          </div>
        </div>
      </div>

      {/* Gemini 8-Question Competitor Intelligence */}
      <div className="rounded-2xl bg-purple-50/70 border border-purple-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-600" />
            <h3 className="text-base font-bold text-purple-950">AI Competitor Intelligence (Grounded in OSM Discovery)</h3>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white text-purple-800 border border-purple-200">
            {aiInsights.engine_mode}
          </span>
        </div>
        <p className="text-xs text-purple-900 bg-white/80 px-3 py-2 rounded-lg border border-purple-200">
          {aiInsights.grounding_notice}
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="bg-white rounded-xl p-3.5 border border-purple-100 space-y-1">
            <div className="font-bold text-purple-900">1. Area Competitiveness</div>
            <p className="text-slate-700">{aiInsights.area_competitiveness}</p>
          </div>
          <div className="bg-white rounded-xl p-3.5 border border-purple-100 space-y-1">
            <div className="font-bold text-purple-900">2. Closest Direct Rivals</div>
            <ul className="list-disc pl-4 text-slate-700 space-y-0.5">
              {aiInsights.closest_direct_competitors.map((c, i) => <li key={i}>{c}</li>)}
            </ul>
          </div>
          <div className="bg-white rounded-xl p-3.5 border border-purple-100 space-y-1">
            <div className="font-bold text-purple-900">3. Indirect Competitors</div>
            <ul className="list-disc pl-4 text-slate-700 space-y-0.5">
              {aiInsights.indirect_competitors_summary.map((c, i) => <li key={i}>{c}</li>)}
            </ul>
          </div>
          <div className="bg-white rounded-xl p-3.5 border border-purple-100 space-y-1">
            <div className="font-bold text-purple-900">4. Offerings &amp; Differentiation</div>
            <ul className="list-disc pl-4 text-slate-700 space-y-0.5">
              {aiInsights.differentiation_opportunities.map((c, i) => <li key={i}>{c}</li>)}
            </ul>
          </div>
        </div>
      </div>

      {/* Multi-Location Comparison Dashboard */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Target className="w-5 h-5 text-teal-600" /> Multi-Location Comparison (Map Pin or Locality)
            </h3>
            <p className="text-xs text-slate-600">
              Select 2–5 locations (click "Pick on Map" to set coordinates manually without Nominatim) and compare mapped competitor density &amp; suitability.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {compareCandidates.length < 5 && (
              <button
                onClick={() =>
                  setCompareCandidates([
                    ...compareCandidates,
                    {
                      label: `Candidate #${compareCandidates.length + 1}`,
                      location: {
                        country: 'India',
                        state: '',
                        city: 'Bengaluru',
                        locality: '',
                        address: '',
                        pin_code: '',
                        lat: Number((activeLat - 0.02).toFixed(5)),
                        lng: Number((activeLng - 0.02).toFixed(5)),
                      },
                    },
                  ])
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50"
              >
                <Plus className="w-3.5 h-3.5" /> Add Location
              </button>
            )}
            <button
              onClick={runLocationComparison}
              disabled={comparing}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition disabled:opacity-60"
            >
              {comparing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MapPin className="w-3.5 h-3.5" />}
              Compare &amp; Rank Locations
            </button>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {compareCandidates.map((cand, idx) => (
            <div key={idx} className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <input
                  value={cand.label}
                  onChange={(e) => {
                    const next = [...compareCandidates];
                    next[idx] = { ...cand, label: e.target.value };
                    setCompareCandidates(next);
                  }}
                  className="font-bold text-slate-900 bg-white px-2 py-1 rounded border border-slate-300 w-full"
                />
                {compareCandidates.length > 2 && (
                  <button
                    onClick={() => setCompareCandidates(compareCandidates.filter((_, i) => i !== idx))}
                    className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  placeholder="City"
                  value={cand.location.city}
                  onChange={(e) => {
                    const next = [...compareCandidates];
                    next[idx] = { ...cand, location: { ...cand.location, city: e.target.value, lat: null, lng: null } };
                    setCompareCandidates(next);
                  }}
                  className="px-2 py-1 rounded border border-slate-300 bg-white"
                />
                <input
                  placeholder="Locality"
                  value={cand.location.locality}
                  onChange={(e) => {
                    const next = [...compareCandidates];
                    next[idx] = { ...cand, location: { ...cand.location, locality: e.target.value, lat: null, lng: null } };
                    setCompareCandidates(next);
                  }}
                  className="px-2 py-1 rounded border border-slate-300 bg-white"
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-mono text-slate-600">
                  {cand.location.lat != null && cand.location.lng != null
                    ? `${cand.location.lat.toFixed(4)}, ${cand.location.lng.toFixed(4)}`
                    : 'Will geocode on compare'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setRelocateMode(false);
                    setPickingCandidateIdx(idx);
                    window.scrollTo({ top: 180, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white border border-slate-300 hover:bg-teal-50 text-teal-800 font-semibold"
                >
                  <Crosshair className="w-3 h-3" /> Pick on Map
                </button>
              </div>
            </div>
          ))}
        </div>

        {compareResult && (
          <div className="space-y-3 pt-2">
            <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
              {compareResult.ranking_model_explanation}
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                    <th className="p-2.5">Rank</th>
                    <th className="p-2.5">Location</th>
                    <th className="p-2.5">Suitability</th>
                    <th className="p-2.5">Direct / Indirect</th>
                    <th className="p-2.5">Density / km²</th>
                    <th className="p-2.5">Rent Benchmark</th>
                    <th className="p-2.5">Strengths &amp; Risks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {compareResult.ranked_locations.map((r) => (
                    <tr key={r.rank} className="hover:bg-slate-50">
                      <td className="p-2.5 font-extrabold text-teal-700">#{r.rank}</td>
                      <td className="p-2.5">
                        <div className="font-bold text-slate-900">{r.label}</div>
                        <div className="text-[11px] text-slate-500">{r.formatted_address}</div>
                      </td>
                      <td className="p-2.5 font-bold text-slate-900">{r.suitability_score}/100</td>
                      <td className="p-2.5">{r.direct_competitors} direct / {r.indirect_competitors} indirect</td>
                      <td className="p-2.5">{r.density_per_km2}</td>
                      <td className="p-2.5">₹{r.estimated_monthly_rent_benchmark.toLocaleString('en-IN')}/mo</td>
                      <td className="p-2.5 text-[11px]">
                        <div className="text-emerald-700">+ {r.strengths.join('; ')}</div>
                        <div className="text-amber-700">- {r.risks.join('; ')}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
