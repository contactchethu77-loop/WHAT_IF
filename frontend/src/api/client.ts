import type {
  BusinessPOV,
  CategoryMappingResult,
  CompetitorClassification,
  DiscoveredBusiness,
  ExistingBusinessInput,
  FullAnalysisResponse,
  GeocodeResult,
  LocationAIInsightsResponse,
  LocationCompareResponse,
  LocationInput,
  LocationRiskResponse,
  MarketAnalysisResponse,
  NearbyBusinessesResponse,
  NewBusinessInput,
  ValidationFollowUpResponse,
  WhatIfLevers,
} from '../types/whatif';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8010';
const FALLBACK_BASE = API_BASE.includes('127.0.0.1')
  ? API_BASE.replace('127.0.0.1', 'localhost')
  : API_BASE.includes('localhost')
  ? API_BASE.replace('localhost', '127.0.0.1')
  : null;

async function fetchWithLocalFallback(path: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(`${API_BASE}${path}`, init);
  } catch (err) {
    if (FALLBACK_BASE) {
      try {
        return await fetch(`${FALLBACK_BASE}${path}`, init);
      } catch {
        // Ignore fallback failure and report the primary API URL below.
      }
    }
    throw new Error(
      `Cannot connect to WHATIF backend at ${API_BASE} (${err instanceof Error ? err.message : 'network error'}). Make sure Uvicorn is running on port 8010.`
    );
  }
}

async function postJSON<T>(path: string, body: unknown): Promise<T> {
  const res = await fetchWithLocalFallback(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`API ${path} failed (${res.status}): ${errText}`);
  }
  return res.json() as Promise<T>;
}

export const apiClient = {
  validateFollowUp(pov: BusinessPOV, payload: Record<string, unknown>) {
    return postJSON<ValidationFollowUpResponse>('/api/validate-followup', { pov, payload });
  },

  getSurveyTemplateDownloadUrl(): string {
    return `${API_BASE}/api/coffee/template`;
  },

  async getActiveDatasetInfo(): Promise<{
    active_version_id: string;
    last_updated: string;
    filename: string;
    customer_survey_count: number;
    competitor_survey_count: number;
    menu_items_count: number;
    monthly_actuals_count: number;
    has_supervised_actuals: boolean;
    ml_model_name: string;
    model_training_status: string;
    prediction_data_source: string;
  }> {
    const res = await fetchWithLocalFallback('/api/coffee/active-dataset');
    if (!res.ok) throw new Error('Failed to fetch active dataset info');
    return res.json();
  },

  async uploadCoffeeSurvey(file: File): Promise<{
    success: boolean;
    message: string;
    errors?: string[];
    warnings?: string[];
    new_version_id?: string;
    retained_active_version?: string;
    stats?: Record<string, unknown>;
  }> {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetchWithLocalFallback('/api/coffee/upload-survey', {
      method: 'POST',
      body: fd,
    });
    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Upload failed (${res.status}): ${err}`);
    }
    return res.json();
  },

  async getTumakuruBoundaryGeoJSON(): Promise<any> {
    const res = await fetchWithLocalFallback('/api/coffee/boundary');
    if (!res.ok) throw new Error('Failed to fetch Tumakuru boundary GeoJSON');
    return res.json();
  },

  async validateTumakuruLocation(lat?: number | null, lng?: number | null, pin_code?: string | null): Promise<{
    is_valid: boolean;
    message: string;
    city: string;
    state: string;
    country: string;
  }> {
    return postJSON('/api/coffee/validate-location', { lat, lng, pin_code });
  },

  async uploadSpreadsheet(file: File): Promise<{ filename: string; row_count: number; columns: string[]; rows: Record<string, unknown>[] }> {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetchWithLocalFallback('/api/upload-sheet', { method: 'POST', body: fd });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },

  runFullAnalysis(params: {
    pov: BusinessPOV;
    new_business?: NewBusinessInput;
    existing_business?: ExistingBusinessInput;
    whatif_levers?: WhatIfLevers;
    persist_to_db?: boolean;
  }) {
    return postJSON<FullAnalysisResponse>('/api/analyze', params);
  },

  sendChatMessage(params: {
    message: string;
    language?: 'en' | 'kn' | 'hi' | 'auto';
    history?: { role: string; content: string }[];
    context?: Record<string, unknown>;
  }): Promise<{ reply: string; detected_language: string; model_used: string }> {
    return postJSON('/api/chat', params);
  },

  async downloadPdfReport(report: FullAnalysisResponse): Promise<void> {
    const res = await fetchWithLocalFallback('/api/report/pdf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(report),
    });
    if (!res.ok) throw new Error('Failed to generate PDF report');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `whatif-decision-report-${report.analysis_id}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  async getCategoryMapping(businessType: string, description = ''): Promise<CategoryMappingResult> {
    const q = new URLSearchParams({ business_type: businessType, description });
    const res = await fetchWithLocalFallback(`/api/location/category-mapping?${q.toString()}`);
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },

  geocode(req: Partial<LocationInput> & { query?: string; mode?: 'forward' | 'reverse' | 'pin_lookup' }) {
    return postJSON<GeocodeResult>('/api/location/geocode', req);
  },

  nearbyBusinesses(params: {
    lat: number;
    lng: number;
    business_type: string;
    business_description?: string;
    radius_m: number;
    page?: number;
    page_size?: number;
    include_suppliers?: boolean;
  }) {
    return postJSON<NearbyBusinessesResponse>('/api/location/nearby-businesses', params);
  },

  competitorSearch(params: {
    lat: number;
    lng: number;
    business_type: string;
    business_description?: string;
    radius_m: number;
    classifications?: CompetitorClassification[];
    min_rating?: number | null;
    max_distance_m?: number | null;
    category_filter?: string | null;
    page?: number;
    page_size?: number;
  }) {
    return postJSON<{
      total_matching: number;
      direct_count: number;
      indirect_count: number;
      related_count: number;
      supplier_count: number;
      provider: string;
      retrieved_at_utc: string;
      coverage_disclaimer: string;
      businesses: DiscoveredBusiness[];
    }>('/api/location/competitor-search', params);
  },

  marketAnalysis(params: {
    lat: number;
    lng: number;
    business_type: string;
    business_description?: string;
    locality?: string;
    city?: string;
    radius_m: number;
    pov: BusinessPOV;
    businesses?: DiscoveredBusiness[];
  }) {
    return postJSON<MarketAnalysisResponse>('/api/location/market-analysis', params);
  },

  compareLocations(params: {
    business_type: string;
    business_description?: string;
    radius_m: number;
    candidates: { label: string; location: LocationInput }[];
  }) {
    return postJSON<LocationCompareResponse>('/api/location/compare', params);
  },

  competitorDetails(provider_id: string, cached_record: DiscoveredBusiness) {
    return postJSON<{
      business: DiscoveredBusiness;
      data_source_note: string;
      unavailable_metrics_notice: string;
    }>('/api/location/competitor-details', {
      provider_id,
      provider: cached_record.provider,
      cached_record,
    });
  },

  locationRisk(params: {
    pov: BusinessPOV;
    market_analysis: MarketAnalysisResponse;
    financial_stress_score?: number;
    operational_stress_score?: number;
    product_stress_score?: number;
  }) {
    return postJSON<LocationRiskResponse>('/api/location/risk-analysis', params);
  },

  locationAiInsights(params: {
    pov: BusinessPOV;
    business_name_or_idea: string;
    business_type: string;
    business_description: string;
    locality: string;
    lat: number;
    lng: number;
    radius_m: number;
    provider: string;
    retrieved_at_utc: string;
    discovered_competitors: DiscoveredBusiness[];
    market_analysis: MarketAnalysisResponse;
    other_locations_count?: number;
  }) {
    return postJSON<LocationAIInsightsResponse>('/api/location/ai-insights', params);
  },

  getSurveyTemplateDownloadUrl(): string {
    return `${API_BASE}/api/coffee/template`;
  },

  async getActiveDatasetInfo(): Promise<any> {
    const res = await fetchWithLocalFallback('/api/coffee/active-dataset');
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },

  async uploadCoffeeSurvey(file: File): Promise<any> {
    const form = new FormData();
    form.append('file', file);
    const res = await fetchWithLocalFallback('/api/coffee/upload-survey', {
      method: 'POST',
      body: form,
    });
    const data = await res.json();
    if (!res.ok) {
      const errMsg = (data && (data.detail || data.message)) || 'Survey upload failed';
      throw new Error(typeof errMsg === 'string' ? errMsg : JSON.stringify(errMsg));
    }
    return data;
  },

  async getTumakuruBoundaryGeoJSON(): Promise<any> {
    const res = await fetchWithLocalFallback('/api/coffee/boundary');
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },

  async validateTumakuruLocation(lat: number, lng: number): Promise<{ valid: boolean; message: string; inside_polygon: boolean; pin_code_valid: boolean; ward_name?: string }> {
    return postJSON('/api/coffee/validate-location', { lat, lng });
  },
};
