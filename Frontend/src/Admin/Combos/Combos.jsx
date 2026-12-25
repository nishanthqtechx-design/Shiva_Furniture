import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleOff,
  Eye,
  Grid2X2,
  Layers3,
  LoaderCircle,
  Package,
  PackagePlus,
  Pencil,
  Search,
  Sparkles,
  Table2,
  Trash2,
} from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../../api";
import { resolveMediaUrl } from "../../utils/media";
import "./Combos.css";

const ITEMS_PER_PAGE = 10;

function formatPrice(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function parseImages(value) {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value !== "string" || !value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch {
    return [];
  }
}

function getComboImage(combo) {
  const images = parseImages(combo.images);
  const imageIndex = Number(combo.main_image_index) || 0;
  return resolveMediaUrl(images[imageIndex] || images[0] || "");
}

function getStatusStyle(status) {
  if (status === "Active") return "is-active";
  if (status === "Draft") return "is-draft";
  return "is-inactive";
}

function getInventoryState(stock) {
  const quantity = Number(stock) || 0;
  if (quantity <= 0) return { label: "Out of stock", className: "is-out" };
  if (quantity <= 5) return { label: "Low stock", className: "is-low" };
  return { label: "In stock", className: "is-stocked" };
}

function Combos() {
  const [combos, setCombos] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState("table");
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0, lowStock: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadCombos = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/combos", {
        params: {
          page: currentPage,
          limit: ITEMS_PER_PAGE,
          search: search.trim(),
          status,
        },
      });
      if (!Array.isArray(data?.combos)) throw new Error("The combos response did not contain a combo list.");
      setCombos(data.combos);
      setPagination(data.pagination || { total: data.combos.length, totalPages: 1 });
      setStats(data.stats || { total: 0, active: 0, inactive: 0, lowStock: 0 });
    } catch (requestError) {
      console.error("Combo list request failed:", requestError);
      setError(requestError.response?.data?.message || requestError.message || "Could not load combos.");
    } finally {
      setLoading(false);
    }
  }, [currentPage, search, status]);

  useEffect(() => {
    const timer = window.setTimeout(loadCombos, 250);
    return () => window.clearTimeout(timer);
  }, [loadCombos]);

  const deleteCombo = async (combo) => {
    if (combo.legacy_product_id) {
      toast.error("This migrated combo is linked to a legacy product record and cannot be deleted here.");
      return;
    }
    if (!window.confirm(`Delete "${combo.name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/combos/${combo.id}`);
      toast.success("Combo removed.");
      await loadCombos();
    } catch (requestError) {
      console.error("Combo deletion failed:", requestError);
      toast.error(requestError.response?.data?.message || "Could not delete this combo.");
    }
  };

  const totalPages = Math.max(1, Number(pagination.totalPages) || 1);
  const pageStart = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
  const pageNumbers = Array.from({ length: Math.min(totalPages, 5) }, (_, index) => pageStart + index);
  const totalCombos = Number(pagination.total) || 0;
  const showingFrom = totalCombos ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0;
  const showingTo = Math.min(currentPage * ITEMS_PER_PAGE, totalCombos);

  const summaryCards = [
    {
      label: "Total Combos",
      value: stats.total ?? 0,
      sub: "All managed combos",
      icon: <Package size={22} />,
      tone: "amber",
    },
    {
      label: "Active",
      value: stats.active ?? 0,
      sub: "Active combos",
      icon: <CheckCircle2 size={22} />,
      tone: "green",
    },
    {
      label: "Inactive",
      value: stats.inactive ?? 0,
      sub: "Inactive combos",
      icon: <CircleOff size={22} />,
      tone: "blue",
    },
    {
      label: "Low Stock",
      value: stats.lowStock ?? 0,
      sub: "Combos with limited stock",
      icon: <AlertTriangle size={22} />,
      tone: "rose",
    },
  ];

  const renderPagination = () => (
    <footer className="combos-pagination">
      <p>Showing <strong>{showingFrom}–{showingTo}</strong> of <strong>{totalCombos}</strong> combos</p>
      <nav aria-label="Combo pages">
        <button type="button" onClick={() => setCurrentPage((page) => Math.max(page - 1, 1))} disabled={currentPage === 1} aria-label="Previous page">
          <ChevronLeft size={17} />
        </button>
        {pageNumbers.map((page) => (
          <button key={page} type="button" onClick={() => setCurrentPage(page)} className={currentPage === page ? "is-current" : ""} aria-current={currentPage === page ? "page" : undefined}>
            {page}
          </button>
        ))}
        <button type="button" onClick={() => setCurrentPage((page) => Math.min(page + 1, totalPages))} disabled={currentPage === totalPages} aria-label="Next page">
          <ChevronRight size={17} />
        </button>
      </nav>
    </footer>
  );

  return (
    <div className="combos-page">
      <header className="combos-hero">
        <div className="combos-hero-copy">
          <p className="combos-eyebrow"><Sparkles size={14} /> CURATED FURNITURE BUNDLES</p>
          <h1>Combo collections</h1>
          <p>Build and manage thoughtfully paired furniture offers from one place.</p>
        </div>
        <div className="combos-hero-actions">
          <div className="combos-live-summary">
            <span><Layers3 size={17} /></span>
            <div><strong>{Number(stats.active) || 0}</strong><small>Active collections</small></div>
          </div>
          <Link to="/admin/combos/add" className="combos-add-button">
            <PackagePlus size={17} /> Create a combo
          </Link>
        </div>
      </header>

      <section className="combos-stat-grid" aria-label="Combo overview">
        {summaryCards.map((card) => (
          <article key={card.label} className={`combos-stat-card tone-${card.tone}`}>
            <span className="combos-stat-accent" aria-hidden="true" />
            <span className="combos-stat-icon">{card.icon}</span>
            <div className="combos-stat-copy">
              <span>{card.label}</span>
              <strong>{Number(card.value).toLocaleString("en-IN")}</strong>
              <small>{card.sub}</small>
            </div>
          </article>
        ))}
      </section>

      <section className="combos-catalogue" aria-label="Combo catalogue">
        <div className="combos-toolbar">
          <label className="combos-search">
            <span className="sr-only">Search combos by name or code</span>
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by combo name, SKU or category"
            />
            {search && <button type="button" onClick={() => { setSearch(""); setCurrentPage(1); }} aria-label="Clear search">×</button>}
          </label>

          <label className="combos-status-filter">
            <span className="sr-only">Filter combos by status</span>
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="All">All statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Draft">Draft</option>
            </select>
          </label>

          <div className="combos-view-toggle" role="group" aria-label="Combo display mode">
            <button type="button" aria-label="Table view" aria-pressed={viewMode === "table"} onClick={() => setViewMode("table")} className={viewMode === "table" ? "is-selected" : ""}>
              <Table2 size={17} />
            </button>
            <button type="button" aria-label="Grid view" aria-pressed={viewMode === "grid"} onClick={() => setViewMode("grid")} className={viewMode === "grid" ? "is-selected" : ""}>
              <Grid2X2 size={17} />
            </button>
          </div>
        </div>

        <div className="combos-results-heading">
          <div>
            <h2>All combos</h2>
            <p>{loading ? "Refreshing your collection..." : `${totalCombos.toLocaleString("en-IN")} ${totalCombos === 1 ? "combo" : "combos"} in your catalogue`}</p>
          </div>
          {status !== "All" && <button type="button" className="combos-filter-chip" onClick={() => { setStatus("All"); setCurrentPage(1); }}>{status}<span>×</span></button>}
        </div>

        {loading ? (
          <div className="combos-state">
            <LoaderCircle size={30} className="animate-spin" />
            <strong>Gathering your combo collection</strong>
            <p>Loading bundles and availability.</p>
          </div>
        ) : error ? (
          <div role="alert" className="combos-state combos-error-state">
            <span className="combos-state-icon"><AlertTriangle size={23} /></span>
            <strong>We couldn’t load your combos</strong>
            <p>{error}</p>
            <button type="button" className="combos-secondary-button" onClick={loadCombos}>Try again</button>
          </div>
        ) : combos.length ? (
          <>
            {viewMode === "table" ? (
              <div className="combos-table-wrap">
                <table className="combos-table">
                  <thead>
                    <tr>
                      <th className="combos-number-column">#</th>
                      <th>Combo</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Included</th>
                      <th>Stock</th>
                      <th>Status</th>
                      <th className="combos-actions-column">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {combos.map((combo, index) => {
                      const image = getComboImage(combo);
                      const price = combo.selling_price || combo.offer_price;
                      const inventory = getInventoryState(combo.total_stock);
                      return (
                        <tr key={combo.id}>
                          <td className="combos-row-number">{(currentPage - 1) * ITEMS_PER_PAGE + index + 1}</td>
                          <td>
                            <div className="combos-product-cell">
                              <div className="combos-image">
                                {image ? <img src={image} alt={combo.name} loading="lazy" /> : <Package size={23} />}
                              </div>
                              <div className="combos-product-meta">
                                <Link to={`/admin/combos/${combo.id}`} className="combos-name">{combo.name}</Link>
                                <span>SKU: {combo.combo_code || combo.product_code || "—"}</span>
                                {combo.legacy_product_id && <small className="combos-legacy-tag">Migrated record</small>}
                              </div>
                            </div>
                          </td>
                          <td><span className="combos-category">{combo.category || "Furniture combo"}</span></td>
                          <td>
                            <strong className="combos-price">{formatPrice(price)}</strong>
                            {Number(combo.mrp) > Number(price) && <span className="combos-original-price">{formatPrice(combo.mrp)}</span>}
                          </td>
                          <td><span className="combos-included-count">{Array.isArray(combo.combo_items) ? combo.combo_items.length : 0} products</span></td>
                          <td>
                            <div className="combos-stock-cell">
                              <strong>{Number(combo.total_stock) || 0}</strong>
                              <span className={`combos-inventory-pill ${inventory.className}`}>{inventory.label}</span>
                            </div>
                          </td>
                          <td><span className={`combos-status ${getStatusStyle(combo.status)}`}>{combo.status || "Inactive"}</span></td>
                          <td>
                            <div className="combos-actions">
                              <Link to={`/admin/combos/${combo.id}`} aria-label={`View ${combo.name}`} title="View details"><Eye size={16} /></Link>
                              <Link to={`/admin/combos/edit/${combo.id}`} aria-label={`Edit ${combo.name}`} title="Edit combo"><Pencil size={15} /></Link>
                              {combo.legacy_product_id ? (
                                <span className="is-disabled" title="Legacy product row preserved" aria-label="Legacy record preserved"><ArrowUpRight size={15} /></span>
                              ) : (
                                <button type="button" className="is-delete" aria-label={`Delete ${combo.name}`} title="Delete combo" onClick={() => deleteCombo(combo)}><Trash2 size={15} /></button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="combos-card-grid">
                {combos.map((combo) => {
                  const image = getComboImage(combo);
                  const price = combo.selling_price || combo.offer_price;
                  const inventory = getInventoryState(combo.total_stock);
                  return (
                    <article key={combo.id} className="combos-card">
                      <div className="combos-card-visual">
                        {image ? <img src={image} alt={combo.name} loading="lazy" /> : <Package size={44} />}
                        <span className={`combos-status ${getStatusStyle(combo.status)}`}>{combo.status || "Inactive"}</span>
                        <div className="combos-card-quick-actions">
                          <Link to={`/admin/combos/${combo.id}`} aria-label={`View ${combo.name}`} title="View combo"><Eye size={15} /></Link>
                          <Link to={`/admin/combos/edit/${combo.id}`} aria-label={`Edit ${combo.name}`} title="Edit combo"><Pencil size={15} /></Link>
                          {!combo.legacy_product_id && <button type="button" aria-label={`Delete ${combo.name}`} title="Delete combo" onClick={() => deleteCombo(combo)}><Trash2 size={15} /></button>}
                        </div>
                      </div>
                      <div className="combos-card-content">
                        <span className="combos-category">{combo.category || "Furniture combo"}</span>
                        <Link to={`/admin/combos/${combo.id}`} className="combos-name">{combo.name}</Link>
                        <span className="combos-card-sku">SKU: {combo.combo_code || combo.product_code || "—"}</span>
                        <div className="combos-card-metrics">
                          <div><small>Combo price</small><strong>{formatPrice(price)}</strong></div>
                          <div><small>Included</small><strong>{Array.isArray(combo.combo_items) ? combo.combo_items.length : 0} items</strong></div>
                        </div>
                        <div className="combos-card-footer">
                          <span className={`combos-inventory-pill ${inventory.className}`}>{inventory.label} · {Number(combo.total_stock) || 0}</span>
                          <Link to={`/admin/combos/edit/${combo.id}`} className="combos-edit-link"><Pencil size={14} /> Edit</Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
            {renderPagination()}
          </>
        ) : (
          <div className="combos-state">
            <span className="combos-state-icon"><Package size={24} /></span>
            <strong>{search || status !== "All" ? "No matching combos" : "Your combo collection is empty"}</strong>
            <p>{search || status !== "All" ? "Try changing the search or status filter." : "Create your first bundle to get the collection started."}</p>
            {search || status !== "All" ? (
              <button type="button" className="combos-secondary-button" onClick={() => { setSearch(""); setStatus("All"); setCurrentPage(1); }}>Clear filters</button>
            ) : (
              <Link to="/admin/combos/add" className="combos-add-button"><PackagePlus size={16} /> Create a combo</Link>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

export default Combos;
