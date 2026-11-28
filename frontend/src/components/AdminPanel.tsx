import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Coffee,
  Database,
  Download,
  FileSpreadsheet,
  Layers,
  RefreshCw,
  Table,
  UploadCloud,
} from 'lucide-react';
import { apiClient } from '../api/client';

interface AdminPanelProps {
  onBack: () => void;
}

export function AdminPanel({ onBack }: AdminPanelProps) {
  const [activeDataset, setActiveDataset] = useState<any>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [parsedSummary, setParsedSummary] = useState<any>(null);

  useEffect(() => {
    loadDatasetInfo();
  }, []);

  const loadDatasetInfo = async () => {
    try {
      const info = await apiClient.getActiveDatasetInfo();
      setActiveDataset(info);
    } catch (e) {
      console.error('Failed to fetch dataset info:', e);
    }
  };

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    setUploadError(null);
    setUploadSuccessMsg(null);
    setValidationErrors([]);
    setParsedSummary(null);

    try {
      const res = await apiClient.uploadCoffeeSurvey(file);
      if (res.success) {
        setActiveDataset(res.dataset_info);
        setUploadSuccessMsg(res.message || `Activated dataset ${res.new_version_id}`);
        setParsedSummary(res.parsed_summary);
      } else {
        setUploadError(res.message || 'Workbook validation failed');
        setValidationErrors(res.errors || []);
      }
    } catch (e: any) {
      setUploadError(e?.message || 'Failed to upload and validate survey workbook');
      if (e?.validation_errors) setValidationErrors(e.validation_errors);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Top Banner */}
      <div className="rounded-3xl bg-forest-deep text-sand-warm p-6 sm:p-8 shadow-card border border-forest-border flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-forest text-accent-soft text-xs font-bold border border-forest-border uppercase tracking-wider flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5" />
              Tumakuru Coffee Datasets
            </span>
            <span className="px-3 py-1 rounded-full bg-emerald-900/60 text-emerald-300 text-xs font-bold border border-emerald-700/60">
              Active Data Engine
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-sand">
            Tumakuru Coffee Field Survey &amp; Dataset Manager
          </h1>
          <p className="text-xs sm:text-sm text-sand/80 max-w-2xl">
            Download the official survey template, upload verified field survey workbooks (.xlsx), inspect active coffee SKUs, and calibrate unit economics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={loadDatasetInfo}
            className="px-3.5 py-2 rounded-xl bg-forest hover:bg-forest-light text-sand text-xs font-bold inline-flex items-center gap-1.5 border border-forest-border transition"
            title="Refresh active dataset info"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh Data
          </button>
          <button
            onClick={onBack}
            className="px-4 py-2 rounded-xl bg-sand/20 hover:bg-sand/30 text-sand text-xs font-bold inline-flex items-center gap-1.5 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Return to Home
          </button>
        </div>
      </div>

      {/* Main Upload & Template Action Card */}
      <div className="rounded-3xl bg-white border border-sand-border p-6 sm:p-8 shadow-subtle space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-sand-border pb-5">
          <div>
            <h2 className="text-lg font-extrabold text-forest-deep flex items-center gap-2">
              <Coffee className="w-5 h-5 text-forest" />
              Upload &amp; Activate Field Survey Workbook (.xlsx)
            </h2>
            <p className="text-xs text-ink-muted mt-1">
              Validates all 6 sheets: Customer_Survey, Competitor_Survey, Menu_Unit_Economics, Monthly_Actuals, Startup_Assumptions, and Field_Guide.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <a
              href={apiClient.getSurveyTemplateDownloadUrl()}
              download="WHATIF_Tumakuru_CoffeeShop_Field_Survey_Template.xlsx"
              className="px-4 py-2.5 rounded-xl bg-sand hover:bg-sand-dark text-forest-deep text-xs font-bold inline-flex items-center gap-2 shadow-sm transition"
            >
              <Download className="w-4 h-4 text-forest" />
              Download Template (.xlsx)
            </a>

            <label className="px-5 py-2.5 rounded-xl bg-forest hover:bg-forest-deep text-sand text-xs font-bold inline-flex items-center gap-2 cursor-pointer shadow-sm transition">
              <UploadCloud className="w-4 h-4 text-accent-green" />
              <span>{uploading ? 'Validating Workbook...' : 'Upload Survey Workbook'}</span>
              <input
                type="file"
                accept=".xlsx"
                className="hidden"
                disabled={uploading}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFileUpload(f);
                }}
              />
            </label>
          </div>
        </div>

        {/* Upload Success Notice */}
        {uploadSuccessMsg && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-300 p-4 text-xs text-emerald-900 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-bold text-sm block">Dataset Successfully Ingested &amp; Activated</span>
              <p>{uploadSuccessMsg}</p>
              <p className="text-[11px] text-emerald-800">
                Machine learning model retrained. Unit economics and demand indices updated across the simulation engine.
              </p>
            </div>
          </div>
        )}

        {/* Upload Error Notice & Rollback Protection */}
        {uploadError && (
          <div className="rounded-2xl bg-rose-50 border border-rose-300 p-4 text-xs text-rose-900 space-y-2">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-sm block text-rose-950">
                  Workbook Rejected · Automated Rollback Applied
                </span>
                <p>{uploadError}</p>
                <p className="text-[11px] text-rose-700 mt-1">
                  Active dataset remains intact at <strong>{activeDataset?.active_version_id || 'DS-BASELINE-001'}</strong> without data corruption.
                </p>
              </div>
            </div>

            {validationErrors.length > 0 && (
              <div className="mt-2 bg-white/80 p-3 rounded-xl border border-rose-200 space-y-1 max-h-48 overflow-y-auto font-mono text-[11px]">
                <span className="font-bold text-rose-900 block font-sans">Validation Violations:</span>
                {validationErrors.map((err, i) => (
                  <div key={i} className="text-rose-700 flex items-start gap-1.5">
                    <span className="text-rose-400">•</span>
                    <span>{err}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Active Dataset Stats Grid */}
        {activeDataset && (
          <div className="space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-forest-deep">
              Current Active Dataset State
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-sand/30 border border-sand-border space-y-1">
                <span className="text-[11px] text-ink-muted block font-medium">Version ID</span>
                <span className="font-mono font-extrabold text-forest block truncate" title={activeDataset.active_version_id}>
                  {activeDataset.active_version_id}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-sand/30 border border-sand-border space-y-1">
                <span className="text-[11px] text-ink-muted block font-medium">Customer Surveys</span>
                <span className="font-extrabold text-forest block text-base">
                  {activeDataset.customer_survey_count} respondents
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-sand/30 border border-sand-border space-y-1">
                <span className="text-[11px] text-ink-muted block font-medium">Surveyed Cafes</span>
                <span className="font-extrabold text-forest block text-base">
                  {activeDataset.competitor_survey_count} competitors
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-sand/30 border border-sand-border space-y-1">
                <span className="text-[11px] text-ink-muted block font-medium">Menu SKUs</span>
                <span className="font-extrabold text-forest block text-base">
                  {activeDataset.menu_items_count} items
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-sand/30 border border-sand-border space-y-1">
                <span className="text-[11px] text-ink-muted block font-medium">Historical Actuals</span>
                <span className="font-extrabold text-forest block text-base">
                  {activeDataset.monthly_actuals_count} months
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-sand/30 border border-sand-border space-y-1">
                <span className="text-[11px] text-ink-muted block font-medium">ML Model Engine</span>
                <span className="font-extrabold text-emerald-800 block text-xs truncate" title={activeDataset.ml_model_name}>
                  {activeDataset.ml_model_name}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Uploaded Menu / Assumptions Preview */}
      {(() => {
        const menuItems = parsedSummary?.menu_items || activeDataset?.menu_items || [];
        if (!menuItems.length) return null;
        return (
          <div className="rounded-3xl bg-white border border-sand-border p-6 shadow-subtle space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-forest-deep flex items-center gap-2">
                <Table className="w-4 h-4 text-forest" />
                Active Ingested Coffee Menu Items ({menuItems.length} SKUs)
              </h3>
              <span className="text-[11px] text-ink-muted">
                Auto-calibrates unit economics in simulation
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-sand-border text-ink-muted font-bold">
                    <th className="py-2.5 px-3">Item ID</th>
                    <th className="py-2.5 px-3">Item Name</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3">Selling Price</th>
                    <th className="py-2.5 px-3">Ingredient COGS</th>
                    <th className="py-2.5 px-3">Packaging</th>
                    <th className="py-2.5 px-3">Est. Daily Units</th>
                    <th className="py-2.5 px-3">Wastage %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand-border/60">
                  {menuItems.map((item: any) => (
                    <tr key={item.item_id || item.item_name} className="hover:bg-sand/20">
                      <td className="py-2.5 px-3 font-mono font-bold text-forest">{item.item_id}</td>
                      <td className="py-2.5 px-3 font-bold text-forest-deep">{item.item_name}</td>
                      <td className="py-2.5 px-3 text-ink-muted">{item.category}</td>
                      <td className="py-2.5 px-3 font-extrabold text-forest">₹{item.selling_price_inr ?? item.selling_price}</td>
                      <td className="py-2.5 px-3">₹{item.ingredient_cost_inr ?? item.unit_cogs}</td>
                      <td className="py-2.5 px-3">₹{item.packaging_cost_inr ?? 0}</td>
                      <td className="py-2.5 px-3 font-bold">{item.expected_daily_units ?? item.estimated_daily_volume} cups/day</td>
                      <td className="py-2.5 px-3 text-ink-muted">{item.wastage_pct ?? 3}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
