import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import {
    AlertCircle,
    ArrowDown,
    ArrowUp,
    Box,
    Check,
    ChevronLeft,
    ChevronRight,
    CircleDollarSign,
    Download,
    Eye,
    FileSpreadsheet,
    Grid2X2,
    Layers3,
    List,
    Package,
    PackagePlus,
    Pencil,
    Plus,
    Search,
    Sparkles,
    Trash2,
    Upload,
    X,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { useAdmin } from "../../PrivateRouter/AdminContext";
import api from "../../api";
import {
    createProductExportBlob,
    createProductTemplateBlob,
    parseProductImportFile,
} from "./productSpreadsheet";
import "./AllProducts.css";

const ITEMS_PER_PAGE = 10;
const DEFAULT_STATS = { total: 0, active: 0, lowStock: 0, outOfStock: 0 };
const STATUS_OPTIONS = ["All statuses", "Active", "Inactive", "Draft", "In Stock", "Low Stock", "Out of Stock"];

const formatCurrency = (amount) => new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
}).format(Number(amount) || 0);

const downloadBlob = (blob, fileName) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
};

const getInventoryStatus = (product) => {
    if (product.inventory_status) return product.inventory_status;
    const stock = Number(product.available_stock ?? product.total_stock ?? product.stock ?? 0);
    const minimumStock = Number(product.minimum_stock ?? 5);
    if (stock <= 0) return "Out of Stock";
    return stock <= minimumStock ? "Low Stock" : "In Stock";
};

const getProductImage = (product) => {
    const parseImages = (value) => {
        if (typeof value === "string") {
            try {
                return JSON.parse(value);
            } catch {
                return [];
            }
        }
        return value;
    };

    const firstVariant = Array.isArray(product.variants) ? product.variants[0] : null;
    const variantImages = parseImages(firstVariant?.images);
    const productImages = parseImages(product.images);
    const image = (Array.isArray(variantImages) && variantImages[0])
        || firstVariant?.image
        || (Array.isArray(productImages) && productImages[0]);
    if (!image || typeof image !== "string") return "";
    if (image.startsWith("http") || image.startsWith("data:")) return image;

    const backendUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";
    return `${backendUrl}${image.startsWith("/") ? image : `/${image}`}`;
};

const AllProducts = () => {
    const navigate = useNavigate();
    const { productsCache, setProductsCached } = useAdmin();
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("All statuses");
    const [currentPage, setCurrentPage] = useState(1);
    const [viewMode, setViewMode] = useState("table");
    const [products, setProducts] = useState([]);
    const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
    const [stats, setStats] = useState(DEFAULT_STATS);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [currentProduct, setCurrentProduct] = useState(null);
    const [newStock, setNewStock] = useState("");
    const [updatingStock, setUpdatingStock] = useState(false);
    const [isRapidAddOpen, setIsRapidAddOpen] = useState(false);
    const [rapidSaving, setRapidSaving] = useState(false);
    const [rapidProd, setRapidProd] = useState({ name: "", mrp: "", status: "Active" });
    const [isImportOpen, setIsImportOpen] = useState(false);
    const [importPreview, setImportPreview] = useState(null);
    const [importFileName, setImportFileName] = useState("");
    const [importParsing, setImportParsing] = useState(false);
    const [importing, setImporting] = useState(false);
    const [importProgress, setImportProgress] = useState({ current: 0, total: 0 });
    const [importResult, setImportResult] = useState(null);
    const [exporting, setExporting] = useState("");
    const importFileInputRef = useRef(null);
    const productsCacheRef = useRef(productsCache);

    const fetchProducts = useCallback(async () => {
        const params = {
            page: currentPage,
            limit: ITEMS_PER_PAGE,
            search: searchTerm,
            status: statusFilter === "All statuses" ? "All" : statusFilter,
            exclude_combo_products: true,
        };
        const requestKey = JSON.stringify(params);
        setLoadError("");
        const cachedData = productsCacheRef.current[requestKey];
        if (cachedData) {
            setProducts(cachedData.products);
            setPagination(cachedData.pagination);
            setStats(cachedData.stats || DEFAULT_STATS);
            setLoading(false);
        } else {
            setLoading(true);
        }

        try {
            const response = await api.get("/products", { params });
            const data = response.data;
            const result = Array.isArray(data)
                ? {
                    products: data,
                    pagination: { total: data.length, totalPages: 1 },
                    stats: DEFAULT_STATS,
                }
                : {
                    products: Array.isArray(data.products) ? data.products : [],
                    pagination: data.pagination || { total: 0, totalPages: 1 },
                    stats: data.stats || DEFAULT_STATS,
                };
            setProducts(result.products);
            setPagination(result.pagination);
            setStats(result.stats);
            setProductsCached((previous) => ({ ...previous, [requestKey]: result }));
        } catch (error) {
            console.error("Error fetching products:", error);
            setLoadError(error.response?.data?.message || "Products could not be loaded. Please try again.");
            setProducts([]);
            setPagination({ total: 0, totalPages: 1 });
        } finally {
            setLoading(false);
        }
    }, [currentPage, searchTerm, statusFilter, setProductsCached]);

    useEffect(() => {
        productsCacheRef.current = productsCache;
    }, [productsCache]);

    useEffect(() => {
        const timeout = window.setTimeout(fetchProducts, 300);
        return () => window.clearTimeout(timeout);
    }, [fetchProducts]);

    const downloadProductTemplate = async () => {
        try {
            const blob = await createProductTemplateBlob();
            downloadBlob(blob, "product-import-template.xlsx");
            toast.success("Product import template downloaded.");
        } catch (error) {
            console.error("Product import template download failed:", error);
            toast.error("Could not create the product import template.");
        }
    };

    const exportProducts = async (format) => {
        setExporting(format);
        try {
            const productsToExport = [];
            let totalPagesToExport = 1;
            for (let page = 1; page <= totalPagesToExport; page += 1) {
                const response = await api.get("/products", {
                    params: {
                        page,
                        limit: 100,
                        search: searchTerm.trim(),
                        status: statusFilter === "All statuses" ? "All" : statusFilter,
                        exclude_combo_products: true,
                    },
                });
                const data = response.data;
                if (Array.isArray(data)) {
                    productsToExport.push(...data);
                    break;
                }
                if (!Array.isArray(data?.products)) {
                    throw new Error("The product API returned an invalid export response.");
                }
                productsToExport.push(...data.products);
                if (page === 1) {
                    totalPagesToExport = Math.max(1, Number(data.pagination?.totalPages) || 1);
                }
            }

            if (!productsToExport.length) {
                throw new Error("There are no products matching the current filters to export.");
            }

            const blob = await createProductExportBlob(productsToExport, format);
            const date = new Date().toISOString().slice(0, 10);
            downloadBlob(blob, `products-${date}.${format === "excel" ? "xlsx" : "csv"}`);
            toast.success(`${productsToExport.length} products exported.`);
        } catch (error) {
            console.error("Product export failed:", error);
            toast.error(error.response?.data?.message || error.message || "Could not export products.");
        } finally {
            setExporting("");
        }
    };

    const openProductImport = () => {
        setImportPreview(null);
        setImportFileName("");
        setImportResult(null);
        setImportProgress({ current: 0, total: 0 });
        setIsImportOpen(true);
    };

    const closeProductImport = () => {
        if (importing || importParsing) return;
        setIsImportOpen(false);
        setImportPreview(null);
        setImportFileName("");
        setImportResult(null);
    };

    const handleProductImportFile = async (event) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;

        setImportFileName(file.name);
        setImportParsing(true);
        setImportPreview(null);
        setImportResult(null);
        try {
            const rows = await parseProductImportFile(file);
            setImportPreview(rows);
            toast.success(`${rows.length} product rows ready for review.`);
        } catch (error) {
            console.error("Product import file parsing failed:", error);
            toast.error(error.message || "Could not read this product file.");
        } finally {
            setImportParsing(false);
        }
    };

    const confirmProductImport = async () => {
        const rows = importPreview || [];
        const validRows = rows.filter((row) => row.errors.length === 0);
        const skippedRows = rows.length - validRows.length;
        if (!validRows.length) return;

        setImporting(true);
        setImportProgress({ current: 0, total: validRows.length });
        let created = 0;
        const failures = new Map();
        for (let index = 0; index < validRows.length; index += 1) {
            const row = validRows[index];
            setImportProgress({ current: index + 1, total: validRows.length });
            try {
                await api.post("/products", row.payload);
                created += 1;
            } catch (error) {
                const message = error.response?.data?.message || error.message || "Product could not be imported.";
                failures.set(row.rowNumber, message);
                console.error(`Product import failed on spreadsheet row ${row.rowNumber}:`, error);
            }
        }

        setImportPreview((rows) => rows?.map((row) => (
            failures.has(row.rowNumber)
                ? { ...row, errors: [...row.errors, `Import failed: ${failures.get(row.rowNumber)}`] }
                : row
        )));
        setImportResult({ created, failed: failures.size, skipped: skippedRows });
        if (created > 0) {
            setProductsCached({});
            await fetchProducts();
        }
        if (failures.size) {
            toast.error(`${created} imported; ${failures.size} failed. Review the row errors.`);
        } else {
            toast.success(`${created} products imported successfully.`);
        }
        setImporting(false);
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this product?")) return;
        try {
            await api.delete(`/products/${id}`);
            toast.success("Product deleted.");
            fetchProducts();
        } catch (error) {
            toast.error(error.response?.data?.message || "Product could not be deleted.");
            console.error("Error deleting product:", error);
        }
    };

    const handleStockUpdate = async (event) => {
        event.preventDefault();
        if (!currentProduct || newStock === "") return;
        const stock = Number(newStock);
        if (!Number.isInteger(stock) || stock < 0) {
            toast.error("Enter a valid stock quantity.");
            return;
        }

        setUpdatingStock(true);
        try {
            await api.put(`/products/${currentProduct.id}`, {
                ...currentProduct,
                total_stock: stock,
            });
            toast.success("Stock updated.");
            setProducts((current) => current.map((product) => (
                product.id === currentProduct.id
                    ? {
                        ...product,
                        total_stock: stock,
                        available_stock: stock,
                        inventory_status: stock === 0
                            ? "Out of Stock"
                            : stock <= Number(product.minimum_stock ?? 5)
                                ? "Low Stock"
                                : "In Stock",
                    }
                    : product
            )));
            setCurrentProduct(null);
            fetchProducts();
        } catch (error) {
            toast.error(error.response?.data?.message || "Stock could not be updated.");
        } finally {
            setUpdatingStock(false);
        }
    };

    const handleRapidAdd = async (event, shouldContinue = false) => {
        event.preventDefault();
        if (!rapidProd.name.trim() || !rapidProd.mrp || Number(rapidProd.mrp) <= 0) {
            toast.error("Enter a product name and a valid price.");
            return;
        }
        setRapidSaving(true);
        try {
            await api.post("/products", {
                ...rapidProd,
                name: rapidProd.name.trim(),
                category: "Furniture",
                total_stock: "0",
                variants: [],
            });
            toast.success("Product added.");
            setRapidProd({ name: "", mrp: "", status: "Active" });
            if (!shouldContinue) setIsRapidAddOpen(false);
            fetchProducts();
        } catch (error) {
            toast.error(error.response?.data?.message || "Product could not be added.");
        } finally {
            setRapidSaving(false);
        }
    };

    const totalPages = Math.max(1, Number(pagination.totalPages) || 1);
    const totalItems = Number(pagination.total) || 0;
    const firstItem = totalItems === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1;
    const lastItem = Math.min(currentPage * ITEMS_PER_PAGE, totalItems);
    const pageNumbers = Array.from({ length: Math.min(totalPages, 5) }, (_, index) => {
        if (totalPages <= 5 || currentPage <= 3) return index + 1;
        if (currentPage >= totalPages - 2) return totalPages - 4 + index;
        return currentPage - 2 + index;
    });

    const statusClass = (status) => {
        const normalized = status || "Active";
        if (normalized === "Active" || normalized === "In Stock") return "is-green";
        if (normalized === "Low Stock") return "is-amber";
        if (normalized === "Out of Stock" || normalized === "Inactive") return "is-rose";
        return "is-neutral";
    };

    const statCards = [
        { label: "Total products", value: stats.total ?? 0, detail: "Furniture in your catalogue", Icon: Package, tone: "gold", filter: "All statuses" },
        { label: "Active", value: stats.active ?? 0, detail: "Visible and ready to sell", Icon: Check, tone: "green", filter: "Active" },
        { label: "Inactive", value: stats.outOfStock ?? 0, detail: "Currently not active", Icon: AlertCircle, tone: "blue", filter: "Inactive" },
        { label: "Low stock", value: stats.lowStock ?? 0, detail: "Review replenishment needs", Icon: ArrowDown, tone: "rose", filter: "Low Stock" },
    ];

    const renderProductImage = (product, className = "") => {
        const image = getProductImage(product);
        return (
            <div className={`all-products-image ${className}`}>
                {image ? (
                    <img
                        src={image}
                        alt={product.name || "Product"}
                        loading="lazy"
                        onError={(event) => {
                            event.currentTarget.style.display = "none";
                            event.currentTarget.nextElementSibling?.classList.remove("is-hidden");
                        }}
                    />
                ) : null}
                <span className={`all-products-image-fallback ${image ? "is-hidden" : ""}`}>
                    <Package size={22} />
                </span>
            </div>
        );
    };

    const validImportCount = (importPreview || []).filter((row) => row.errors.length === 0).length;
    const invalidImportCount = (importPreview || []).length - validImportCount;
    const previewProducts = (importPreview || []).filter((row) => row.errors.length === 0).slice(0, 5);
    const previewErrors = (importPreview || []).filter((row) => row.errors.length > 0).slice(0, 8);

    return (
        <section className="all-products-page">
            <header className="products-heading">
                <div className="products-heading-copy">
                    <p className="products-eyebrow"><Sparkles size={14} /> INVENTORY MANAGEMENT</p>
                    <h1>All products</h1>
                    <p className="products-intro">Keep your furniture catalogue organized and up to date.</p>
                </div>
                <div className="products-heading-actions">
                    <button className="products-button products-button-secondary" onClick={() => setIsRapidAddOpen(true)}>
                        <PackagePlus size={17} /> Quick add
                    </button>
                    <button className="products-button products-button-primary" onClick={() => navigate("/admin/products/add")}>
                        <Plus size={18} /> Add product
                    </button>
                </div>
            </header>

            <section className="products-transfer-panel" aria-label="Product import and export">
                <div className="products-transfer-copy">
                    <span className="products-transfer-icon"><FileSpreadsheet size={20} /></span>
                    <div>
                        <h2>Product data</h2>
                        <p>Import from a spreadsheet or export all products matching your current filters.</p>
                    </div>
                </div>
                <div className="products-transfer-actions">
                    <button type="button" className="products-data-button" onClick={downloadProductTemplate}>
                        <Download size={15} /> Template
                    </button>
                    <button type="button" className="products-data-button is-primary" onClick={openProductImport}>
                        <Upload size={15} /> Import products
                    </button>
                    <button
                        type="button"
                        className="products-data-button"
                        onClick={() => exportProducts("excel")}
                        disabled={loading || Boolean(exporting) || totalItems === 0}
                    >
                        <FileSpreadsheet size={15} /> {exporting === "excel" ? "Exporting..." : "Export Excel"}
                    </button>
                    <button
                        type="button"
                        className="products-data-button"
                        onClick={() => exportProducts("csv")}
                        disabled={loading || Boolean(exporting) || totalItems === 0}
                    >
                        <Download size={15} /> {exporting === "csv" ? "Exporting..." : "Export CSV"}
                    </button>
                </div>
            </section>

            <div className="products-stat-grid">
                {statCards.map(({ label, value, detail, Icon, tone, filter }) => (
                    <button
                        type="button"
                        className={`products-stat-card tone-${tone} ${statusFilter === filter ? "is-filtered" : ""}`}
                        key={label}
                        onClick={() => { setCurrentPage(1); setStatusFilter(filter); }}
                        aria-pressed={statusFilter === filter}
                        aria-label={`Filter products: ${label}`}
                    >
                        <span className="products-stat-accent" aria-hidden="true" />
                        <div className="products-stat-icon"><Icon size={22} /></div>
                        <div className="products-stat-copy">
                            <span>{label}</span>
                            <strong>{Number(value).toLocaleString("en-IN")}</strong>
                            <small>{detail}</small>
                        </div>
                        <span className="products-stat-action" aria-hidden="true">
                            {statusFilter === filter ? "Selected" : "View list"}
                            <ChevronRight size={13} />
                        </span>
                    </button>
                ))}
            </div>

            <section className="products-catalogue" aria-label="Product catalogue">
                <div className="products-toolbar">
                    <div className="products-search">
                        <Search size={18} aria-hidden="true" />
                        <input
                            type="search"
                            value={searchTerm}
                            onChange={(event) => { setCurrentPage(1); setSearchTerm(event.target.value); }}
                            placeholder="Search by product name, SKU or category"
                            aria-label="Search products"
                        />
                        {searchTerm && (
                            <button type="button" className="products-clear-search" onClick={() => setSearchTerm("")} aria-label="Clear search">
                                <X size={16} />
                            </button>
                        )}
                    </div>
                    <label className="products-status-filter">
                        <Layers3 size={16} aria-hidden="true" />
                        <select value={statusFilter} onChange={(event) => { setCurrentPage(1); setStatusFilter(event.target.value); }} aria-label="Filter products by status">
                            {STATUS_OPTIONS.map((status) => <option key={status} value={status}>{status}</option>)}
                        </select>
                    </label>
                    <div className="products-view-toggle" role="group" aria-label="Product display mode">
                        <button
                            type="button"
                            className={viewMode === "table" ? "is-selected" : ""}
                            onClick={() => setViewMode("table")}
                            aria-label="Table view"
                            aria-pressed={viewMode === "table"}
                        >
                            <List size={18} />
                        </button>
                        <button
                            type="button"
                            className={viewMode === "grid" ? "is-selected" : ""}
                            onClick={() => setViewMode("grid")}
                            aria-label="Grid view"
                            aria-pressed={viewMode === "grid"}
                        >
                            <Grid2X2 size={17} />
                        </button>
                    </div>
                </div>

                <div className="products-results-heading">
                    <div>
                        <h2>Product catalogue</h2>
                        <p>{loading ? "Updating products..." : `${totalItems.toLocaleString("en-IN")} products found`}</p>
                    </div>
                    {statusFilter !== "All statuses" && (
                        <button className="products-filter-chip" onClick={() => setStatusFilter("All statuses")}>
                            {statusFilter} <X size={14} />
                        </button>
                    )}
                </div>

                {loading ? (
                    <div className="products-state">
                        <span className="products-spinner" />
                        <strong>Loading your catalogue</strong>
                        <p>Just a moment while we fetch your products.</p>
                    </div>
                ) : loadError ? (
                    <div className="products-state products-error-state">
                        <span className="products-state-icon"><AlertCircle size={23} /></span>
                        <strong>We couldn’t load your products</strong>
                        <p>{loadError}</p>
                        <button className="products-button products-button-secondary" onClick={fetchProducts}>Try again</button>
                    </div>
                ) : products.length === 0 ? (
                    <div className="products-state">
                        <span className="products-state-icon"><Box size={24} /></span>
                        <strong>{searchTerm || statusFilter !== "All statuses" ? "No matching products" : "Your catalogue is empty"}</strong>
                        <p>{searchTerm || statusFilter !== "All statuses" ? "Try another search or clear the selected status." : "Add your first product to get your catalogue started."}</p>
                        {searchTerm || statusFilter !== "All statuses" ? (
                            <button className="products-button products-button-secondary" onClick={() => { setSearchTerm(""); setStatusFilter("All statuses"); }}>
                                Clear filters
                            </button>
                        ) : (
                            <button className="products-button products-button-primary" onClick={() => navigate("/admin/products/add")}>
                                <Plus size={17} /> Add product
                            </button>
                        )}
                    </div>
                ) : viewMode === "table" ? (
                    <div className="products-table-wrap">
                        <table className="products-table">
                            <thead>
                                <tr>
                                    <th className="products-number-column">#</th>
                                    <th>Product</th>
                                    <th>Category</th>
                                    <th>Price</th>
                                    <th>Stock</th>
                                    <th>Status</th>
                                    <th className="products-actions-column">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {products.map((product, index) => {
                                    const inventoryStatus = getInventoryStatus(product);
                                    const price = product.offer_price || product.discount_price || product.selling_price || product.mrp;
                                    return (
                                        <tr key={product.id}>
                                            <td className="products-row-number">{(currentPage - 1) * ITEMS_PER_PAGE + index + 1}</td>
                                            <td>
                                                <div className="products-product-cell">
                                                    {renderProductImage(product)}
                                                    <div className="products-product-meta">
                                                        <Link className="products-product-name" to={`/admin/products/${product.id}`}>{product.name}</Link>
                                                        <span>SKU: {product.product_code || `QF${String(product.id).padStart(4, "0")}`}</span>
                                                        {Array.isArray(product.variants) && product.variants.length > 0 && (
                                                            <small>{product.variants.length} variants</small>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                            <td><span className="products-category">{product.category || "Uncategorized"}</span></td>
                                            <td>
                                                <strong className="products-price">{formatCurrency(price)}</strong>
                                                {product.mrp && price && Number(product.mrp) > Number(price) && (
                                                    <span className="products-original-price">{formatCurrency(product.mrp)}</span>
                                                )}
                                            </td>
                                            <td>
                                                <button
                                                    type="button"
                                                    className="products-stock-link"
                                                    onClick={() => { setCurrentProduct(product); setNewStock(String(product.available_stock ?? product.total_stock ?? 0)); }}
                                                    title="Update stock"
                                                >
                                                    <strong>{Number(product.available_stock ?? product.total_stock ?? product.stock ?? 0).toLocaleString("en-IN")}</strong>
                                                    <span>units <Pencil size={12} /></span>
                                                </button>
                                            </td>
                                            <td>
                                                <div className="products-status-cell">
                                                    <span className={`products-status ${statusClass(product.status || "Active")}`}>{product.status || "Active"}</span>
                                                    <span className={`products-inventory-status ${statusClass(inventoryStatus)}`}>{inventoryStatus}</span>
                                                </div>
                                            </td>
                                            <td>
                                                <div className="products-row-actions">
                                                    <Link to={`/admin/products/${product.id}`} aria-label={`View ${product.name}`} title="View product"><Eye size={16} /></Link>
                                                    <Link to={`/admin/products/edit/${product.id}`} aria-label={`Edit ${product.name}`} title="Edit product"><Pencil size={15} /></Link>
                                                    <button type="button" className="products-delete-action" onClick={() => handleDelete(product.id)} aria-label={`Delete ${product.name}`} title="Delete product">
                                                        <Trash2 size={15} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="products-card-grid">
                        {products.map((product) => {
                            const inventoryStatus = getInventoryStatus(product);
                            const price = product.offer_price || product.discount_price || product.selling_price || product.mrp;
                            return (
                                <article className="products-card" key={product.id}>
                                    <div className="products-card-image">
                                        {renderProductImage(product)}
                                        <span className={`products-status ${statusClass(product.status || "Active")}`}>{product.status || "Active"}</span>
                                    </div>
                                    <div className="products-card-content">
                                        <span className="products-category">{product.category || "Uncategorized"}</span>
                                        <Link className="products-product-name" to={`/admin/products/${product.id}`}>{product.name}</Link>
                                        <span className="products-card-sku">SKU: {product.product_code || `QF${String(product.id).padStart(4, "0")}`}</span>
                                        <div className="products-card-details">
                                            <div>
                                                <small>Price</small>
                                                <strong>{formatCurrency(price)}</strong>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => { setCurrentProduct(product); setNewStock(String(product.available_stock ?? product.total_stock ?? 0)); }}
                                            >
                                                <small>Stock</small>
                                                <strong>{Number(product.available_stock ?? product.total_stock ?? 0).toLocaleString("en-IN")} units</strong>
                                            </button>
                                        </div>
                                        <div className="products-card-footer">
                                            <span className={`products-inventory-status ${statusClass(inventoryStatus)}`}>{inventoryStatus}</span>
                                            <div className="products-row-actions">
                                                <Link to={`/admin/products/${product.id}`} aria-label={`View ${product.name}`} title="View product"><Eye size={16} /></Link>
                                                <Link to={`/admin/products/edit/${product.id}`} aria-label={`Edit ${product.name}`} title="Edit product"><Pencil size={15} /></Link>
                                                <button type="button" className="products-delete-action" onClick={() => handleDelete(product.id)} aria-label={`Delete ${product.name}`} title="Delete product">
                                                    <Trash2 size={15} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}

                {!loading && !loadError && products.length > 0 && (
                    <footer className="products-pagination">
                        <p>Showing <strong>{firstItem}–{lastItem}</strong> of <strong>{totalItems}</strong> products</p>
                        <nav aria-label="Product pages">
                            <button
                                type="button"
                                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                                disabled={currentPage <= 1}
                                aria-label="Previous page"
                            >
                                <ChevronLeft size={17} />
                            </button>
                            {totalPages > 5 && currentPage > 3 && <span className="products-page-ellipsis">...</span>}
                            {pageNumbers.map((page) => (
                                <button
                                    type="button"
                                    key={page}
                                    onClick={() => setCurrentPage(page)}
                                    className={currentPage === page ? "is-current" : ""}
                                    aria-current={currentPage === page ? "page" : undefined}
                                >
                                    {page}
                                </button>
                            ))}
                            {totalPages > 5 && currentPage < totalPages - 2 && <span className="products-page-ellipsis">...</span>}
                            <button
                                type="button"
                                onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                                disabled={currentPage >= totalPages}
                                aria-label="Next page"
                            >
                                <ChevronRight size={17} />
                            </button>
                        </nav>
                    </footer>
                )}
            </section>

            {isImportOpen && createPortal(
                <div className="products-modal-layer" role="presentation">
                    <button
                        className="products-modal-backdrop"
                        onClick={closeProductImport}
                        disabled={importing || importParsing}
                        aria-label="Close product import"
                    />
                    <section
                        className="products-modal products-import-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="product-import-title"
                    >
                        <div className="products-modal-heading">
                            <span className="products-modal-icon"><FileSpreadsheet size={20} /></span>
                            <button type="button" onClick={closeProductImport} disabled={importing || importParsing} aria-label="Close dialog">
                                <X size={18} />
                            </button>
                            <p>CATALOG TOOLS</p>
                            <h2 id="product-import-title">Import products</h2>
                            <span>Review spreadsheet rows before creating new products.</span>
                        </div>
                        <div className="products-modal-body products-import-modal-body">
                            <div className="products-import-note">
                                Required columns: <strong>Product Name, Category, and either Default MRP or at least one wood MRP.</strong> Teak and Normal Wood MRPs are optional and can be entered independently. Import creates new products; it does not update existing listings. Duplicate SKUs are rejected.
                            </div>
                            <label className="products-import-file-picker">
                                <Upload size={18} />
                                <span>
                                    <strong>{importFileName || "Choose an .xlsx or .csv file"}</strong>
                                    <small>{importParsing ? "Reading file..." : "Use the product template for the supported columns."}</small>
                                </span>
                                <input
                                    ref={importFileInputRef}
                                    type="file"
                                    accept=".xlsx,.csv"
                                    className="sr-only"
                                    onChange={handleProductImportFile}
                                    disabled={importParsing || importing}
                                />
                            </label>

                            {importParsing && (
                                <div className="products-import-status" role="status">
                                    <span className="products-button-spinner" /> Reading spreadsheet...
                                </div>
                            )}

                            {importPreview && (
                                <>
                                    <div className="products-import-summary">
                                        <span><strong>{validImportCount}</strong> ready to import</span>
                                        <span><strong>{invalidImportCount}</strong> rows need attention</span>
                                    </div>
                                    {importResult && (
                                        <div className={`products-import-result ${importResult.failed ? "has-errors" : ""}`} role="status">
                                            <strong>{importResult.created} created</strong>
                                            <span>{importResult.failed} API failures · {importResult.skipped} invalid rows skipped</span>
                                        </div>
                                    )}
                                    {previewProducts.length > 0 && (
                                        <div className="products-import-list">
                                            <h3>Ready rows</h3>
                                            {previewProducts.map((row) => {
                                                const woodPriceSummary = (row.payload.variants || [])
                                                    .filter((variant) => ["teak wood", "normal wood"].includes(String(variant.material || "").trim().toLowerCase()))
                                                    .map((variant) => `${variant.material}: ${formatCurrency(variant.mrp)}`)
                                                    .join(" · ");
                                                return (
                                                    <div className="products-import-row" key={row.rowNumber}>
                                                        <span className="products-import-row-number">Row {row.rowNumber}</span>
                                                        <span className="products-import-row-name">{row.name}</span>
                                                        <span className="products-import-row-detail">
                                                            {row.category} · {formatCurrency(row.mrp)}
                                                            {woodPriceSummary && ` · ${woodPriceSummary}`}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                            {validImportCount > previewProducts.length && (
                                                <p className="products-import-more">and {validImportCount - previewProducts.length} more ready rows</p>
                                            )}
                                        </div>
                                    )}
                                    {previewErrors.length > 0 && (
                                        <div className="products-import-list is-errors">
                                            <h3>Rows to review</h3>
                                            {previewErrors.map((row) => (
                                                <div className="products-import-error-row" key={row.rowNumber}>
                                                    <strong>Row {row.rowNumber}: {row.name || "Unnamed product"}</strong>
                                                    <span>{row.errors.join(" ")}</span>
                                                </div>
                                            ))}
                                            {invalidImportCount > previewErrors.length && (
                                                <p className="products-import-more">and {invalidImportCount - previewErrors.length} more rows need attention</p>
                                            )}
                                        </div>
                                    )}
                                    {importing && (
                                        <div className="products-import-status" role="status" aria-live="polite">
                                            <span className="products-button-spinner" />
                                            Creating product {importProgress.current} of {importProgress.total}...
                                        </div>
                                    )}
                                </>
                            )}

                            <div className="products-import-footer">
                                <button type="button" className="products-data-button" onClick={downloadProductTemplate} disabled={importing || importParsing}>
                                    <Download size={15} /> Download template
                                </button>
                                <button type="button" className="products-data-button" onClick={closeProductImport} disabled={importing || importParsing}>
                                    Close
                                </button>
                                {importPreview && (
                                    <button
                                        type="button"
                                        className="products-data-button is-primary"
                                        onClick={confirmProductImport}
                                        disabled={importing || importParsing || validImportCount === 0 || Boolean(importResult)}
                                    >
                                        {importing
                                            ? "Importing..."
                                            : importResult
                                                ? "Import complete"
                                                : `Import ${validImportCount} product${validImportCount === 1 ? "" : "s"}`}
                                    </button>
                                )}
                            </div>
                        </div>
                    </section>
                </div>,
                document.body
            )}

            {currentProduct && createPortal(
                <div className="products-modal-layer" role="presentation">
                    <button className="products-modal-backdrop" onClick={() => setCurrentProduct(null)} aria-label="Close stock update" />
                    <form className="products-modal" onSubmit={handleStockUpdate} role="dialog" aria-modal="true" aria-labelledby="stock-modal-title">
                        <div className="products-modal-heading">
                            <span className="products-modal-icon"><Package size={20} /></span>
                            <button type="button" onClick={() => setCurrentProduct(null)} aria-label="Close dialog"><X size={18} /></button>
                            <p>INVENTORY UPDATE</p>
                            <h2 id="stock-modal-title">{currentProduct.name}</h2>
                            <span>SKU: {currentProduct.product_code || `QF${String(currentProduct.id).padStart(4, "0")}`}</span>
                        </div>
                        <div className="products-modal-body">
                            <label htmlFor="new-stock">Available units</label>
                            <div className="products-stock-input">
                                <button type="button" onClick={() => setNewStock(String(Math.max(0, Number(newStock || 0) - 1)))} aria-label="Decrease stock"><ArrowDown size={16} /></button>
                                <input id="new-stock" type="number" min="0" step="1" value={newStock} onChange={(event) => setNewStock(event.target.value)} required autoFocus />
                                <button type="button" onClick={() => setNewStock(String(Number(newStock || 0) + 1))} aria-label="Increase stock"><ArrowUp size={16} /></button>
                            </div>
                            <p>Current inventory: <strong>{Number(currentProduct.available_stock ?? currentProduct.total_stock ?? 0).toLocaleString("en-IN")} units</strong></p>
                            <button className="products-button products-button-primary products-modal-submit" type="submit" disabled={updatingStock}>
                                {updatingStock ? <span className="products-button-spinner" /> : <Check size={17} />}
                                {updatingStock ? "Saving changes..." : "Update stock"}
                            </button>
                        </div>
                    </form>
                </div>,
                document.body
            )}

            {isRapidAddOpen && createPortal(
                <div className="products-modal-layer" role="presentation">
                    <button className="products-modal-backdrop" onClick={() => setIsRapidAddOpen(false)} aria-label="Close quick add" />
                    <form className="products-modal products-quick-modal" onSubmit={(event) => handleRapidAdd(event)}>
                        <div className="products-modal-heading">
                            <span className="products-modal-icon"><CircleDollarSign size={20} /></span>
                            <button type="button" onClick={() => setIsRapidAddOpen(false)} aria-label="Close dialog"><X size={18} /></button>
                            <p>QUICK ADD</p>
                            <h2>List a product</h2>
                            <span>Create a simple listing now and finish its details later.</span>
                        </div>
                        <div className="products-modal-body">
                            <label htmlFor="rapid-name">Product name</label>
                            <input id="rapid-name" className="products-modal-text-input" type="text" placeholder="e.g. Modern lounge chair" value={rapidProd.name} onChange={(event) => setRapidProd({ ...rapidProd, name: event.target.value })} required autoFocus />
                            <label htmlFor="rapid-price">Price (₹)</label>
                            <input id="rapid-price" className="products-modal-text-input" type="number" min="1" step="1" placeholder="12999" value={rapidProd.mrp} onChange={(event) => setRapidProd({ ...rapidProd, mrp: event.target.value })} required />
                            <div className="products-quick-actions">
                                <button className="products-button products-button-secondary" type="button" disabled={rapidSaving} onClick={(event) => handleRapidAdd(event, true)}>
                                    {rapidSaving ? "Saving..." : "Save & add another"}
                                </button>
                                <button className="products-button products-button-primary" type="submit" disabled={rapidSaving}>
                                    {rapidSaving ? <span className="products-button-spinner" /> : <Plus size={17} />}
                                    {rapidSaving ? "Saving..." : "Save product"}
                                </button>
                            </div>
                        </div>
                    </form>
                </div>,
                document.body
            )}
        </section>
    );
};

export default AllProducts;
