import { useEffect, useState } from "react";
import { FiArrowLeft, FiHash, FiRotateCcw, FiSave } from "react-icons/fi";
import { Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import api from "../../api";

const CODE_TYPES = [
  { key: "product", label: "Furniture Product" },
  { key: "combo", label: "Furniture Combo" },
  { key: "order", label: "Order" },
  { key: "billing", label: "Invoice" },
  { key: "customer", label: "Dealer / Customer" },
  { key: "category", label: "Category" },
  { key: "fabric", label: "Material" },
  { key: "coupon", label: "Coupon" },
  { key: "heroBanner", label: "Hero Banner" },
  { key: "video", label: "Video" },
  { key: "review", label: "Review" },
  { key: "topHeaderTag", label: "Top Header Tag" },
  { key: "offer", label: "Offer" },
];

function getSettingsPayload(settings) {
  return {
    ...settings,
    codes: Object.fromEntries(CODE_TYPES.map(({ key }) => [
      key,
      { ...settings.codes[key], digits: Number(settings.codes[key].digits) },
    ])),
  };
}

const CodeSettings = () => {
  const [settings, setSettings] = useState(null);
  const [savedSettings, setSavedSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    api.get("/code-settings")
      .then(({ data }) => {
        if (active) {
          setSettings(data);
          setSavedSettings(data);
        }
      })
      .catch((error) => {
        console.error("Failed to load code settings:", error);
        toast.error(error.response?.data?.message || "Could not load code settings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const updateSetting = (field, value) => {
    setSettings((current) => ({ ...current, [field]: value }));
  };

  const updateCode = (key, field, value) => {
    setSettings((current) => ({
      ...current,
      codes: {
        ...current.codes,
        [key]: { ...current.codes[key], [field]: value },
      },
    }));
  };

  const hasChanges = settings && savedSettings
    ? JSON.stringify(getSettingsPayload(settings)) !== JSON.stringify(getSettingsPayload(savedSettings))
    : false;

  const saveSettings = async (event) => {
    event.preventDefault();
    if (!settings || saving || !hasChanges) return;
    setSaving(true);
    try {
      const { data } = await api.put("/code-settings", getSettingsPayload(settings));
      setSettings(data);
      setSavedSettings(data);
      toast.success("Furniture code settings updated successfully.");
    } catch (error) {
      console.error("Failed to save code settings:", error);
      toast.error(error.response?.data?.message || "Could not save code settings.");
    } finally {
      setSaving(false);
    }
  };

  const resetSettings = () => {
    if (savedSettings) setSettings(savedSettings);
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6">
      <header className="relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-2xl border border-orange-100 bg-gradient-to-r from-orange-50 via-white to-amber-50 p-4 shadow-[0_8px_24px_rgba(74,46,25,0.06)] sm:p-5">
        <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-12 h-36 w-36 rounded-full bg-orange-100/45" />
        <div className="relative z-10 flex min-w-0 items-center gap-3">
          <Link
            to="/admin/settings"
            aria-label="All Settings"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-orange-100 bg-white text-stone-600 shadow-sm transition hover:border-orange-200 hover:bg-orange-50"
          >
            <FiArrowLeft />
          </Link>
          <div className="min-w-0">
            <h1 className="text-xl font-black text-slate-800">Furniture Code Generation</h1>
            <p className="text-sm text-stone-500">Choose code formats for furniture products, combos, orders, promotions, and store records.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={resetSettings}
          disabled={!hasChanges || saving || loading}
          className="relative z-10 inline-flex shrink-0 items-center gap-2 rounded-xl border border-orange-100 bg-white/80 px-3 py-2 text-sm font-bold text-stone-600 transition hover:border-orange-200 hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          <FiRotateCcw /> Reset section
        </button>
      </header>

      <form onSubmit={saveSettings} className="space-y-6 rounded-2xl border border-orange-100 bg-white p-5 shadow-sm sm:p-7">
        {loading ? (
          <p className="text-sm text-stone-500">Loading furniture code settings...</p>
        ) : settings ? (
          <>
            <section className="grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-slate-800">
                Furniture shop prefix
                <input
                  value={settings.shopPrefix}
                  onChange={(event) => updateSetting("shopPrefix", event.target.value.toUpperCase())}
                  maxLength={10}
                  required
                  className="mt-2 block w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm font-normal uppercase text-slate-800 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
                />
                <span className="mt-1 block text-xs font-normal text-stone-500">Defaults to the first two characters of your furniture shop name.</span>
              </label>
              <label className="block text-sm font-semibold text-slate-800">
                Code separator
                <select
                  value={settings.separator}
                  onChange={(event) => updateSetting("separator", event.target.value)}
                  className="mt-2 block w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm font-normal text-slate-800 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
                >
                  <option value="-">Hyphen (-)</option>
                  <option value="_">Underscore (_)</option>
                  <option value="/">Slash (/)</option>
                </select>
              </label>
            </section>

            <section className="overflow-x-auto rounded-xl border border-orange-100">
              <div className="min-w-[640px]">
                <div className="grid grid-cols-[minmax(120px,1fr)_minmax(90px,1fr)_minmax(90px,1fr)_minmax(150px,1.3fr)] gap-3 bg-orange-50/70 px-4 py-3 text-xs font-bold uppercase tracking-wide text-stone-500">
                  <span>Furniture record</span>
                  <span>Code prefix</span>
                  <span>Number length</span>
                  <span>Example code</span>
                </div>
                {CODE_TYPES.map(({ key, label }) => {
                  const config = settings.codes[key];
                  const preview = [
                    settings.shopPrefix || "SH",
                    config.prefix || "PR",
                    "1".padStart(Number(config.digits) || 3, "0"),
                  ].join(settings.separator);
                  return (
                    <div key={key} className="grid grid-cols-[minmax(120px,1fr)_minmax(90px,1fr)_minmax(90px,1fr)_minmax(150px,1.3fr)] items-center gap-3 border-t border-orange-50 px-4 py-3">
                      <span className="text-sm font-bold text-slate-800">{label}</span>
                      <input
                        aria-label={`${label} code prefix`}
                        value={config.prefix}
                        onChange={(event) => updateCode(key, "prefix", event.target.value.toUpperCase())}
                        maxLength={12}
                        required
                        className="min-w-0 rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm uppercase outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
                      />
                      <input
                        aria-label={`${label} number length`}
                        type="number"
                        min="1"
                        max="8"
                        value={config.digits}
                        onChange={(event) => updateCode(key, "digits", event.target.value)}
                        required
                        className="min-w-0 rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
                      />
                      <span className="flex items-center gap-2 truncate rounded-lg bg-orange-50 px-3 py-2 font-mono text-sm font-bold text-orange-900">
                        <FiHash className="shrink-0" /> {preview}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            <div className="flex justify-end border-t border-orange-50 pt-5">
              <button type="submit" disabled={saving || !hasChanges} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-800 to-orange-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50">
                <FiSave /> {saving ? "Saving..." : "Save Furniture Code Settings"}
              </button>
            </div>
          </>
        ) : (
          <p role="alert" className="text-sm text-red-700">Furniture code settings could not be loaded.</p>
        )}
      </form>
    </main>
  );
};

export default CodeSettings;
