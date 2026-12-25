import { useEffect, useMemo, useState } from "react";
import {
    FiActivity,
    FiArrowDownCircle,
    FiArrowUpCircle,
    FiDownload,
    FiFileText,
    FiPackage,
    FiRotateCcw,
    FiSearch,
    FiSliders,
    FiX,
} from "react-icons/fi";
import { toast } from "react-hot-toast";
import api from "../../api";
import "./StockMovementHistory.css";

const transactionTypes = [
    "Opening Stock",
    "Purchase Stock",
    "Sales Invoice",
    "Invoice Cancellation",
    "Sales Return",
    "Stock Adjustment",
    "Damaged Stock",
    "Stock Transfer",
];

const columns = [
    { header: "Transaction ID", key: "transaction_id", width: 14 },
    { header: "Transaction Ref", key: "transaction_reference", width: 28 },
    { header: "Date", key: "created_at", width: 22 },
    { header: "Product", key: "product_name", width: 28 },
    { header: "SKU", key: "product_sku", width: 20 },
    { header: "Type", key: "transaction_type", width: 22 },
    { header: "Invoice", key: "invoice_number", width: 20 },
    { header: "Previous Stock", key: "previous_stock", width: 16 },
    { header: "Stock In", key: "stock_in", width: 12 },
    { header: "Stock Out", key: "stock_out", width: 12 },
    { header: "Damaged In", key: "damaged_in", width: 14 },
    { header: "Current Stock", key: "current_stock", width: 16 },
    { header: "Updated By", key: "updated_by", width: 18 },
    { header: "Remarks", key: "remarks", width: 36 },
];

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
    })[character]);
}

function movementDate(value) {
    if (!value) return "";
    return new Date(value).toLocaleString("en-IN");
}

export default function StockMovementHistory() {
    const [products, setProducts] = useState([]);
    const [movements, setMovements] = useState([]);
    const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false);
    const [filters, setFilters] = useState({
        product_id: "",
        invoice_id: "",
        from: "",
        to: "",
        type: "",
    });

    useEffect(() => {
        let mounted = true;
        const loadProducts = async () => {
            try {
                const first = await api.get("/stock", { params: { page: 1, limit: 100 } });
                const totalPages = Math.max(1, Number(first.data?.pagination?.totalPages) || 1);
                const rest = await Promise.all(Array.from({ length: totalPages - 1 }, (_, index) =>
                    api.get("/stock", { params: { page: index + 2, limit: 100 } })));
                if (mounted) setProducts([first.data, ...rest.map((response) => response.data)].flatMap((data) => data.products || []));
            } catch (error) {
                console.error("Stock movement product filters failed to load:", error);
                toast.error(error.response?.data?.message || "Could not load products for stock filters.");
            }
        };
        loadProducts();
        return () => { mounted = false; };
    }, []);

    useEffect(() => {
        let mounted = true;
        const loadMovements = async () => {
            setLoading(true);
            try {
                const response = await api.get("/stock/movements", {
                    params: { ...filters, page, limit: 25 },
                });
                if (!mounted) return;
                setMovements(response.data.movements || []);
                setPagination(response.data.pagination || { page: 1, totalPages: 1, total: 0 });
            } catch (error) {
                console.error("Stock movement history failed to load:", error);
                toast.error(error.response?.data?.message || "Could not load stock movement history.");
            } finally {
                if (mounted) setLoading(false);
            }
        };
        loadMovements();
        return () => { mounted = false; };
    }, [filters, page]);

    const filteredProductName = useMemo(() =>
        products.find((product) => String(product.id) === filters.product_id)?.name || "", [products, filters.product_id]);

    const pageSummary = useMemo(() => movements.reduce((summary, movement) => ({
        stockIn: summary.stockIn + (Number(movement.stock_in) || 0),
        stockOut: summary.stockOut + (Number(movement.stock_out) || 0),
        damaged: summary.damaged + (Number(movement.damaged_in) || 0),
    }), { stockIn: 0, stockOut: 0, damaged: 0 }), [movements]);

    const activeFilters = [
        filters.product_id && { key: "product_id", label: filteredProductName || "Selected product" },
        filters.invoice_id && { key: "invoice_id", label: `Invoice #${filters.invoice_id}` },
        filters.from && { key: "from", label: `From ${filters.from}` },
        filters.to && { key: "to", label: `To ${filters.to}` },
        filters.type && { key: "type", label: filters.type },
    ].filter(Boolean);

    const updateFilter = (key, value) => {
        setFilters((current) => ({ ...current, [key]: value }));
        setPage(1);
    };

    const clearFilters = () => {
        setFilters({ product_id: "", invoice_id: "", from: "", to: "", type: "" });
        setPage(1);
    };

    const downloadFile = (blob, fileName) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    };

    const fetchAllFilteredMovements = async () => {
        const first = await api.get("/stock/movements", {
            params: { ...filters, page: 1, limit: 100 },
        });
        const totalPages = Math.max(1, Number(first.data?.pagination?.totalPages) || 1);
        if (totalPages > 500) throw new Error("Export is limited to 50,000 movements at a time. Add a narrower filter.");
        const rest = await Promise.all(Array.from({ length: totalPages - 1 }, (_, index) =>
            api.get("/stock/movements", {
                params: { ...filters, page: index + 2, limit: 100 },
            })));
        return [first.data, ...rest.map((response) => response.data)].flatMap((data) => data.movements || []);
    };

    const exportMovements = async (format) => {
        let printWindow = null;
        setExporting(true);
        try {
            if (format === "pdf") {
                printWindow = window.open("", "_blank");
                if (!printWindow) throw new Error("Allow pop-ups to generate the PDF print view.");
            }
            const rows = await fetchAllFilteredMovements();
            if (!rows.length) throw new Error("There are no stock movements to export.");
            if (format === "pdf") {
                const header = columns.map((column) => `<th>${escapeHtml(column.header)}</th>`).join("");
                const body = rows.map((row) => `<tr>${columns.map((column) => {
                    const value = column.key === "created_at" ? movementDate(row[column.key]) : row[column.key];
                    return `<td>${escapeHtml(value)}</td>`;
                }).join("")}</tr>`).join("");
                printWindow.document.write(`<!doctype html><html><head><title>Stock Movement History</title>
                    <style>body{font-family:Arial,sans-serif;padding:20px;color:#222}h1{font-size:20px}table{width:100%;border-collapse:collapse;font-size:10px}th,td{border:1px solid #ccc;padding:6px;text-align:left}th{background:#eee}@media print{button{display:none}}</style>
                    </head><body><h1>Stock Movement History</h1><table><thead><tr>${header}</tr></thead><tbody>${body}</tbody></table>
                    <script>window.onload=()=>window.print()</script></body></html>`);
                printWindow.document.close();
                return;
            }

            const { default: ExcelJS } = await import("exceljs");
            const workbook = new ExcelJS.Workbook();
            const worksheet = workbook.addWorksheet("Stock Movements");
            worksheet.columns = columns;
            const exportRows = rows.map((row) => ({ ...row, created_at: movementDate(row.created_at) }));
            worksheet.addRows(format === "csv"
                ? exportRows.map((row) => Object.fromEntries(Object.entries(row).map(([key, value]) => [
                    key,
                    typeof value === "string" && /^[=+\-@]/.test(value) ? `'${value}` : value,
                ])))
                : exportRows);
            const buffer = format === "csv" ? await workbook.csv.writeBuffer() : await workbook.xlsx.writeBuffer();
            const type = format === "csv" ? "text/csv;charset=utf-8" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
            downloadFile(new Blob([buffer], { type }), `stock-movements.${format === "excel" ? "xlsx" : "csv"}`);
            toast.success("Stock movements exported.");
        } catch (error) {
            if (printWindow && !printWindow.closed) printWindow.close();
            console.error("Stock movement export failed:", error);
            toast.error(error.response?.data?.message || error.message || "Could not export stock movements.");
        } finally {
            setExporting(false);
        }
    };

    return (
        <main className="stock-movement-page space-y-6 pb-10">
            <header className="movement-hero">
                <div className="movement-hero-copy">
                    <p><FiActivity size={14} /> INVENTORY · AUDIT TRAIL</p>
                    <h1>Stock movement history</h1>
                    <span>Follow every receipt, sale, adjustment, and return with a clear inventory audit trail.</span>
                    <div className="movement-hero-meta">
                        <span><FiPackage size={13} /> {pagination.total || 0} matching movements</span>
                        {filteredProductName && <span>{filteredProductName}</span>}
                    </div>
                </div>
                <div className="movement-export-actions">
                    <button type="button" onClick={() => exportMovements("excel")} disabled={exporting} className="movement-export-excel">
                        <FiDownload /> {exporting ? "Preparing…" : "Export Excel"}
                    </button>
                    <button type="button" onClick={() => exportMovements("pdf")} disabled={exporting} className="movement-export-pdf">
                        <FiFileText /> Export PDF
                    </button>
                </div>
            </header>

            <section className="movement-summary-grid">
                {[
                    { label: "Stock received", value: pageSummary.stockIn, detail: "Units received on this page", Icon: FiArrowDownCircle, color: "received" },
                    { label: "Stock issued", value: pageSummary.stockOut, detail: "Units issued on this page", Icon: FiArrowUpCircle, color: "issued" },
                    { label: "Damaged items", value: pageSummary.damaged, detail: "Units marked damaged", Icon: FiRotateCcw, color: "damaged" },
                    { label: "Audit records", value: movements.length, detail: `of ${pagination.total || 0} matching movements`, Icon: FiActivity, color: "records" },
                ].map(({ label, value, detail, Icon, color }) => (
                    <article key={label} className={`movement-summary-card movement-summary-${color}`}>
                        <span className="movement-summary-accent" aria-hidden="true" />
                        <span className="movement-summary-icon"><Icon size={22} /></span>
                        <div className="movement-summary-copy">
                            <small>{label}</small>
                            <strong>{loading ? "—" : value.toLocaleString("en-IN")}</strong>
                            <p>{detail}</p>
                        </div>
                    </article>
                ))}
            </section>

            <section className="movement-panel space-y-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <div className="movement-filter-heading">
                    <div>
                        <span><FiSliders size={15} /></span>
                        <div>
                            <h2>Filter movement records</h2>
                            <p>Refine your audit history by product, date, invoice, or movement type.</p>
                        </div>
                    </div>
                    {activeFilters.length > 0 && <span className="movement-filter-count">{activeFilters.length} active</span>}
                </div>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
                    <label className="space-y-1 text-xs font-bold text-slate-600 xl:col-span-2">Product
                        <select value={filters.product_id} onChange={(event) => updateFilter("product_id", event.target.value)} className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-normal">
                            <option value="">All products</option>
                            {products.map((product) => <option key={product.id} value={product.id}>{product.name} {product.product_code ? `(${product.product_code})` : ""}</option>)}
                        </select>
                    </label>
                    <label className="space-y-1 text-xs font-bold text-slate-600">Invoice ID
                        <div className="relative">
                            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input type="number" min="1" value={filters.invoice_id} onChange={(event) => updateFilter("invoice_id", event.target.value)} placeholder="Invoice ID" className="w-full rounded-xl border border-gray-200 px-3 py-2.5 pl-9 text-sm font-normal" />
                        </div>
                    </label>
                    <label className="space-y-1 text-xs font-bold text-slate-600">From
                        <input type="date" value={filters.from} max={filters.to || undefined} onChange={(event) => updateFilter("from", event.target.value)} className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm font-normal" />
                    </label>
                    <label className="space-y-1 text-xs font-bold text-slate-600">To
                        <input type="date" value={filters.to} min={filters.from || undefined} onChange={(event) => updateFilter("to", event.target.value)} className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm font-normal" />
                    </label>
                    <label className="space-y-1 text-xs font-bold text-slate-600">Transaction type
                        <select value={filters.type} onChange={(event) => updateFilter("type", event.target.value)} className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-normal">
                            <option value="">All types</option>
                            {transactionTypes.map((type) => <option key={type}>{type}</option>)}
                        </select>
                    </label>
                </div>
                {activeFilters.length > 0 && (
                    <div className="movement-active-filters" aria-label="Active filters">
                        {activeFilters.map(({ key, label }) => (
                            <span key={key}>
                                {label}
                                <button type="button" onClick={() => updateFilter(key, "")} aria-label={`Remove filter ${label}`}><FiX size={12} /></button>
                            </span>
                        ))}
                    </div>
                )}
                <div className="movement-results-bar">
                    <p>
                        <strong>{pagination.total || 0}</strong> movements found
                        {loading && <span className="movement-refreshing">Updating results…</span>}
                    </p>
                    <div className="flex items-center gap-2">
                        <button type="button" onClick={clearFilters} disabled={!activeFilters.length} className="movement-clear-filters">Clear filters</button>
                        <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1 || loading} className="movement-page-button">Previous</button>
                        <span className="movement-page-label">Page {pagination.page || page} of {pagination.totalPages || 1}</span>
                        <button type="button" onClick={() => setPage((current) => Math.min(pagination.totalPages || 1, current + 1))} disabled={page >= (pagination.totalPages || 1) || loading} className="movement-page-button">Next</button>
                    </div>
                </div>
                <div className="movement-table-wrap overflow-x-auto rounded-xl border border-gray-100">
                    <table className="movement-table w-full min-w-[1450px] text-left text-sm">
                        <thead className="text-[10px] uppercase tracking-wider text-[#f1d2bf]">
                            <tr>{columns.map((column) => <th key={column.key} className="px-3 py-3">{column.header}</th>)}</tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {loading ? (
                                <tr><td colSpan={columns.length} className="p-12 text-center text-gray-500">Loading stock movements...</td></tr>
                            ) : movements.length ? movements.map((movement) => (
                                <tr key={movement.id}>
                                    {columns.map((column) => {
                                        const value = column.key === "created_at"
                                            ? movementDate(movement[column.key])
                                            : column.key === "invoice_number"
                                                ? movement.invoice_number || (movement.invoice_id ? `#${movement.invoice_id}` : "—")
                                                : movement[column.key] ?? "—";
                                        const cellClass = column.key === "transaction_type"
                                            ? `movement-type movement-type-${String(value).toLowerCase().replace(/[^a-z0-9]+/g, "-")}`
                                            : column.key === "stock_in" && Number(value) > 0
                                                ? "movement-stock-in"
                                                : column.key === "stock_out" && Number(value) > 0
                                                    ? "movement-stock-out"
                                                    : "";
                                        return <td key={column.key} className={`max-w-64 truncate px-3 py-3 text-slate-600 ${cellClass}`} title={String(value)}>
                                            {column.key === "transaction_type" ? <span>{value}</span> : value}
                                        </td>;
                                    })}
                                </tr>
                            )) : (
                                <tr><td colSpan={columns.length} className="p-12 text-center text-gray-400">No stock movements match these filters.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>
        </main>
    );
}
