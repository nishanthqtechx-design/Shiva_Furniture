import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import api from "../../api";
import { Link } from "react-router-dom";
import { useAdmin } from "../../PrivateRouter/AdminContext";
import {
  FiSearch,
  FiFilter,
  FiEye,
  FiTruck,
  FiCheckCircle,
  FiShoppingBag,
  FiPackage,
  FiXCircle,
  FiClock,
  FiCalendar,
  FiMoreVertical,
  FiGrid,
  FiList,
  FiPrinter,
  FiX,
} from "react-icons/fi";
import { toast } from "react-hot-toast";
import "./Orders.css";

const formatOrderId = (order) => order.order_id || `ORD${String(order.id).padStart(4, "0")}`;
const getOrderType = (order) => {
  const items = Array.isArray(order.items) ? order.items : [];
  const hasCombos = items.some((item) => item.item_type === "combo" || item.combo_id != null);
  const hasProducts = items.some((item) =>
    item.item_type !== "combo" && item.combo_id == null && item.product_id != null,
  );
  if (hasCombos && hasProducts) return "Mixed";
  if (hasCombos) return "Combo";
  if (hasProducts) return "Single";
  return "Unknown";
};
const getOrderTypeClasses = (type) => ({
  Single: "bg-sky-50 text-sky-700 border-sky-200",
  Combo: "bg-violet-50 text-violet-700 border-violet-200",
  Mixed: "bg-amber-50 text-amber-700 border-amber-200",
}[type] || "bg-gray-50 text-gray-500 border-gray-200");
const isOnLocalDate = (timestamp, date) => {
  const orderDate = new Date(timestamp);
  return !Number.isNaN(orderDate.getTime()) &&
    orderDate.getFullYear() === date.getFullYear() &&
    orderDate.getMonth() === date.getMonth() &&
    orderDate.getDate() === date.getDate();
};

const getAvailableOrderStatuses = (currentStatus) => {
  const flow = ["Order Placed", "Packing", "Shipping", "Out for Delivery", "Delivered"];
  const currentIndex = flow.indexOf(currentStatus);
  const options = currentIndex === -1
    ? [...flow, "Cancelled", currentStatus]
    : [...flow.slice(currentIndex), ...(currentIndex < 2 ? ["Cancelled"] : [])];
  return Array.from(new Set(options));
};

const OrderStatusDropdown = ({ status, orderId, onChange }) => {
  const options = getAvailableOrderStatuses(status);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(Math.max(options.indexOf(status), 0));
  const [menuPosition, setMenuPosition] = useState(null);
  const rootRef = useRef(null);
  const menuRef = useRef(null);
  const triggerRef = useRef(null);
  const currentIndex = Math.max(options.indexOf(status), 0);
  const menuId = `order-status-menu-${orderId}`;

  useEffect(() => {
    if (!isOpen) return undefined;

    const updateMenuPosition = () => {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const menuHeight = Math.min(options.length * 40 + 12, 280);
      const spaceBelow = window.innerHeight - rect.bottom - 8;
      const openAbove = spaceBelow < menuHeight && rect.top > menuHeight;
      const availableHeight = openAbove ? rect.top - 16 : spaceBelow;
      const menuWidth = Math.min(Math.max(rect.width, 200), window.innerWidth - 16);
      setMenuPosition({
        top: openAbove ? Math.max(8, rect.top - menuHeight - 8) : rect.bottom + 8,
        left: Math.min(Math.max(rect.left, 8), window.innerWidth - menuWidth - 8),
        width: menuWidth,
        maxHeight: Math.max(80, Math.min(280, availableHeight)),
      });
    };
    const handleOutsidePointer = (event) => {
      if (!rootRef.current?.contains(event.target) && !menuRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };

    updateMenuPosition();
    document.addEventListener("pointerdown", handleOutsidePointer);
    window.addEventListener("resize", updateMenuPosition);
    window.addEventListener("scroll", updateMenuPosition, true);
    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointer);
      window.removeEventListener("resize", updateMenuPosition);
      window.removeEventListener("scroll", updateMenuPosition, true);
    };
  }, [isOpen, options.length]);

  const openMenu = () => {
    setActiveIndex(currentIndex);
    setIsOpen(true);
  };

  const selectStatus = (nextStatus) => {
    setIsOpen(false);
    triggerRef.current?.focus();
    if (nextStatus !== status) onChange(nextStatus);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      setIsOpen(false);
      return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!isOpen) {
        openMenu();
        return;
      }
      const direction = event.key === "ArrowDown" ? 1 : -1;
      setActiveIndex((index) => (index + direction + options.length) % options.length);
      return;
    }

    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      if (!isOpen) setIsOpen(true);
      setActiveIndex(event.key === "Home" ? 0 : options.length - 1);
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!isOpen) {
        openMenu();
      } else {
        selectStatus(options[activeIndex]);
      }
    }
  };

  return (
    <>
      <div className="orders-status-select-wrap" ref={rootRef}>
        <button
          ref={triggerRef}
          type="button"
          role="combobox"
          aria-label={`Update status for order ${orderId}`}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-controls={menuId}
          aria-activedescendant={isOpen ? `${menuId}-option-${activeIndex}` : undefined}
          data-status={status}
          className="orders-status-trigger"
          onClick={() => (isOpen ? setIsOpen(false) : openMenu())}
          onKeyDown={handleKeyDown}
          onBlur={(event) => {
            if (!rootRef.current?.contains(event.relatedTarget) && !menuRef.current?.contains(event.relatedTarget)) {
              setIsOpen(false);
            }
          }}
        >
          <span>{status || "Pending"}</span>
          <span className="orders-status-chevron" aria-hidden="true">⌄</span>
        </button>
      </div>
      {isOpen && menuPosition && createPortal(
        <div
          ref={menuRef}
          id={menuId}
          role="listbox"
          aria-label={`Status options for order ${orderId}`}
          className="orders-status-menu"
          style={menuPosition}
        >
          {options.map((option, index) => (
            <button
              key={option}
              id={`${menuId}-option-${index}`}
              type="button"
              role="option"
              tabIndex={-1}
              aria-selected={status === option}
              data-status={option}
              className={`orders-status-option${index === activeIndex ? " is-active" : ""}${status === option ? " is-selected" : ""}`}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => selectStatus(option)}
            >
              <span className="orders-status-option-dot" aria-hidden="true" />
              <span>{option}</span>
              {status === option && <span className="orders-status-option-check" aria-hidden="true">✓</span>}
            </button>
          ))}
        </div>,
        document.body,
      )}
    </>
  );
};

const Orders = ({ statusFilter = "All" }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const { ordersCache, setOrdersCache } = useAdmin();
  const [orders, setOrders] = useState(ordersCache[statusFilter] || []);
  const [loading, setLoading] = useState(!ordersCache[statusFilter]);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [showModal, setShowModal] = useState(false);
  const [modalData, setModalData] = useState({
    orderId: null,
    status: "",
    tracking: "",
    courier: "",
    reason: "",
    requiresShippingInfo: false,
    shippedAt: "",
  });

  const [activeStatus, setActiveStatus] = useState(statusFilter);
  const [viewMode, setViewMode] = useState("table");
  const isNewOrdersPage = statusFilter === "Order Placed";
  const isDeliveredOrdersPage = statusFilter === "Delivered";
  const isFixedStatusPage = isNewOrdersPage || isDeliveredOrdersPage;
  const today = new Date();
  const ordersForDisplay = isNewOrdersPage
    ? orders.filter((order) => order.status === "Order Placed" && isOnLocalDate(order.created_at, today))
    : isDeliveredOrdersPage
      ? orders.filter((order) => order.status === "Delivered")
      : orders;

  useEffect(() => {
    setActiveStatus(statusFilter);
  }, [statusFilter]);

  useEffect(() => {
    fetchOrders();
  }, [activeStatus]);

  const fetchOrders = async () => {
    if (!ordersCache[activeStatus]) setLoading(true);
    try {
      const res = await api.get(`/orders?status=${activeStatus}`);
      const data = res.data || [];
      setOrders(data);
      setOrdersCache((prev) => ({ ...prev, [activeStatus]: data }));
    } catch (error) {
      console.error("Fetch Orders Error:", error);
      toast.error("Failed to load orders");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickStatusUpdate = async (orderId, newStatus) => {
    const order = orders.find((item) => String(item.id) === String(orderId));
    const hasShippingStarted = Boolean(
      order?.tracking_number || order?.courier_name || order?.shipped_at,
    ) || ["Shipping", "Shipped", "Out for Delivery", "Delivered"].includes(order?.status);
    const requiresShippingInfo = hasShippingStarted ||
      ["Shipping", "Out for Delivery", "Delivered"].includes(newStatus);

    if (requiresShippingInfo || newStatus === "Cancelled") {
      setModalData({
        orderId,
        status: newStatus,
        tracking: order?.tracking_number || "",
        courier: order?.courier_name || "",
        reason: "",
        requiresShippingInfo,
        shippedAt: order?.shipped_at || "",
      });
      setShowModal(true);
      return;
    }

    performStatusUpdate(orderId, { status: newStatus });
  };

  const performStatusUpdate = async (orderId, updateData) => {
    setLoading(true);
    try {
      await api.put(`/orders/${orderId}/status`, updateData);
      toast.success(`Pipeline synchronized to: ${updateData.status}`);
      fetchOrders();
    } catch (error) {
      console.error("Status Sync Error:", error);
      toast.error(error.response?.data?.message || "Failed to sync pipeline status");
    } finally {
      setLoading(false);
    }
  };

  const handleModalSubmit = (e) => {
    e.preventDefault();
    const updateData = { status: modalData.status };

    if (modalData.requiresShippingInfo) {
      if (!modalData.tracking || !modalData.courier) {
        return toast.error("Tracking number and courier name are required.");
      }
      updateData.tracking_number = modalData.tracking;
      updateData.courier_name = modalData.courier;
      if (!modalData.shippedAt && ["Shipping", "Out for Delivery"].includes(modalData.status)) {
        updateData.shipped_at = new Date().toISOString();
      }
    }
    if (modalData.status === "Cancelled") {
      if (!modalData.reason) {
        return toast.error("Cancellation rationale required");
      }
      updateData.cancellation_reason = modalData.reason;
      updateData.cancelled_at = new Date().toISOString();
    }

    performStatusUpdate(modalData.orderId, updateData);
    setShowModal(false);
  };

  const filteredOrders = ordersForDisplay.filter((order) => {
    const matchesSearch =
      order.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customer_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(order.customer_phone || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.user_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.id?.toString().includes(searchTerm);
    return matchesSearch;
  });

  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
  const pageCount = Math.max(totalPages, 1);
  const visiblePageCount = Math.min(pageCount, 3);
  const visiblePageStart = Math.min(Math.max(currentPage - 1, 1), pageCount - visiblePageCount + 1);
  const visiblePages = Array.from({ length: visiblePageCount }, (_, index) => visiblePageStart + index);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredOrders.slice(indexOfFirstItem, indexOfLastItem);

  const handlePrintTable = () => {
    const printWindow = window.open("", "", "width=1000,height=700");
    if (!printWindow) return;

    const rows = filteredOrders.map((order, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${formatOrderId(order)}</td>
        <td>${order.customer_name || "Guest Customer"}</td>
        <td>₹${Number(order.total_amount || 0).toFixed(2)}</td>
        <td>${getOrderType(order)}</td>
        <td>${order.payment_method || "-"}</td>
        <td>${order.status || "-"}</td>
        <td>${order.created_at ? new Date(order.created_at).toLocaleDateString() : "-"}</td>
      </tr>
    `).join("");

    printWindow.document.write(`<!doctype html><html><head><title>Orders Report</title><style>body{font-family:Arial,sans-serif;padding:32px;color:#1e293b}h1{color:#350866;margin:0 0 6px}p{color:#64748b;margin:0 0 24px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #dbe1ea;padding:10px;text-align:left;font-size:12px}th{background:#350866;color:#f1d2bf;text-transform:uppercase;font-size:11px}tr:nth-child(even){background:#f8fafc}</style></head><body><h1>Orders Report</h1><p>${filteredOrders.length} order${filteredOrders.length === 1 ? "" : "s"}</p><table><thead><tr><th>S No</th><th>Order ID</th><th>Customer</th><th>Amount</th><th>Order Type</th><th>Payment</th><th>Status</th><th>Order Date</th></tr></thead><tbody>${rows || `<tr><td colspan="8">${isNewOrdersPage ? "No new orders placed today" : "No orders found"}</td></tr>`}</tbody></table></body></html>`);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, activeStatus]);

  const getStatusBadgeClasses = (status) => {
    switch (status) {
      case "Order Placed":
        return "bg-blue-100 text-blue-700 border-blue-200";
      case "Packing":
        return "bg-indigo-100 text-indigo-700 border-indigo-200";
      case "Shipping":
        return "bg-amber-100 text-amber-700 border-amber-200";
      case "Out for Delivery":
        return "bg-cyan-100 text-cyan-700 border-cyan-200";
      case "Delivered":
        return "bg-emerald-100 text-emerald-700 border-emerald-200";
      case "Cancelled":
        return "bg-red-100 text-red-700 border-red-200";
      case "New":
        return "bg-gray-100 text-gray-500 border-gray-200";
      case "Processing":
        return "bg-indigo-50 text-indigo-400 border-indigo-100";
      case "Shipped":
        return "bg-amber-50 text-amber-500 border-amber-100";
      default:
        return "bg-gray-50 text-gray-500 border-gray-100";
    }
  };

  return (
    <div className="orders-page min-h-screen pb-10 font-sans animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="orders-content max-w-[1600px] mx-auto px-2 sm:px-6 lg:px-2 py-6 space-y-6">
        <div className="orders-stat-grid grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4">
          <div className="orders-stat-card orders-stat-total group relative flex min-h-24 items-center gap-4 overflow-hidden rounded-xl border px-5 py-4 transition-all duration-200">
            <div className="orders-stat-accent absolute inset-y-4 left-0 w-1 rounded-r-full" />
            <div className="orders-stat-icon relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-white transition-transform duration-200 group-hover:scale-105">
              <FiShoppingBag size={22} />
            </div>
            <div className="orders-stat-copy relative z-10">
              <p className="orders-stat-label text-xs font-medium">Total Orders</p>
              <h3 className="orders-stat-value text-3xl font-black leading-none my-0.5">{filteredOrders.length || 0}</h3>
              <p className="orders-stat-caption text-[10px]">{isNewOrdersPage ? "Placed today" : "All orders placed"}</p>
            </div>
          </div>

          <div className="orders-stat-card orders-stat-confirmed group relative flex min-h-24 items-center gap-4 overflow-hidden rounded-xl border px-5 py-4 transition-all duration-200">
            <div className="orders-stat-accent absolute inset-y-4 left-0 w-1 rounded-r-full" />
            <div className="orders-stat-icon relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-white transition-transform duration-200 group-hover:scale-105">
              <FiCheckCircle size={22} />
            </div>
            <div className="orders-stat-copy relative z-10">
              <p className="orders-stat-label text-xs font-medium">Confirmed Orders</p>
              <h3 className="orders-stat-value text-3xl font-black leading-none my-0.5">{ordersForDisplay.filter((o) => ["Order Placed", "Processing", "New"].includes(o.status)).length || 0}</h3>
              <p className="orders-stat-caption text-[10px]">Orders confirmed</p>
            </div>
          </div>

          <div className="orders-stat-card orders-stat-shipped group relative flex min-h-24 items-center gap-4 overflow-hidden rounded-xl border px-5 py-4 transition-all duration-200">
            <div className="orders-stat-accent absolute inset-y-4 left-0 w-1 rounded-r-full" />
            <div className="orders-stat-icon relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-white transition-transform duration-200 group-hover:scale-105">
              <FiTruck size={22} />
            </div>
            <div className="orders-stat-copy relative z-10">
              <p className="orders-stat-label text-xs font-medium">Shipped Orders</p>
              <h3 className="orders-stat-value text-3xl font-black leading-none my-0.5">{ordersForDisplay.filter((o) => ["Shipping", "Out for Delivery", "Shipped", "Packing"].includes(o.status)).length || 0}</h3>
              <p className="orders-stat-caption text-[10px]">Orders shipped</p>
            </div>
          </div>

          <div className="orders-stat-card orders-stat-delivered group relative flex min-h-24 items-center gap-4 overflow-hidden rounded-xl border px-5 py-4 transition-all duration-200">
            <div className="orders-stat-accent absolute inset-y-4 left-0 w-1 rounded-r-full" />
            <div className="orders-stat-icon relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-white transition-transform duration-200 group-hover:scale-105">
              <FiShoppingBag size={22} />
            </div>
            <div className="orders-stat-copy relative z-10">
              <p className="orders-stat-label text-xs font-medium">Delivered Orders</p>
              <h3 className="orders-stat-value text-3xl font-black leading-none my-0.5">{ordersForDisplay.filter((o) => o.status === "Delivered").length || 0}</h3>
              <p className="orders-stat-caption text-[10px]">Orders delivered</p>
            </div>
          </div>

          <div className="orders-stat-card orders-stat-cancelled group relative flex min-h-24 items-center gap-4 overflow-hidden rounded-xl border px-5 py-4 transition-all duration-200">
            <div className="orders-stat-accent absolute inset-y-4 left-0 w-1 rounded-r-full" />
            <div className="orders-stat-icon relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-white transition-transform duration-200 group-hover:scale-105">
              <FiXCircle size={22} />
            </div>
            <div className="orders-stat-copy relative z-10">
              <p className="orders-stat-label text-xs font-medium">Cancelled Orders</p>
              <h3 className="orders-stat-value text-3xl font-black leading-none my-0.5">{ordersForDisplay.filter((o) => o.status === "Cancelled").length || 0}</h3>
              <p className="orders-stat-caption text-[10px]">Orders cancelled</p>
            </div>
          </div>
        </div>

        <div className="orders-toolbar bg-white rounded-xl border p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 flex-1">
            <div className="relative w-full md:w-72">
              <input
                type="text"
                placeholder="Search by Order ID, Customer, Phone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="orders-search-input w-full pl-4 pr-10 py-2.5 bg-white border rounded-lg text-[13px] font-medium focus:outline-none"
              />
              <FiSearch className="orders-search-icon absolute right-3 top-1/2 -translate-y-1/2" />
            </div>

            {!isFixedStatusPage && (
              <div className="relative">
                <select
                  value={activeStatus}
                  onChange={(e) => setActiveStatus(e.target.value)}
                  className="orders-select w-36 px-4 py-2.5 bg-white border rounded-lg text-[13px] font-medium focus:outline-none appearance-none"
                >
                  <option value="All">All Status</option>
                  <option value="Order Placed">Confirmed</option>
                  <option value="Shipping">Shipped</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
                <span className="orders-select-chevron absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[10px]">▼</span>
              </div>
            )}

            <div className="relative">
              
              <select className="orders-select w-36 px-4 py-2.5 bg-white border rounded-lg text-[13px] font-medium focus:outline-none appearance-none">
                <option>All Payment</option>
                <option>Online</option>
                <option>COD</option>
              </select>
              <span className="orders-select-chevron absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[10px]">▼</span>
            </div>

           
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handlePrintTable}
              className="orders-print-button rounded-lg border bg-white p-2 shadow-sm transition-colors"
              aria-label="Print orders table"
              title="Print orders table"
            >
              <FiPrinter size={16} />
            </button>
            <div className="orders-view-toggle flex items-center gap-1 rounded-lg border bg-gray-50 p-1">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`p-2 rounded-md transition-colors ${viewMode === "table" ? "is-active bg-white shadow-sm" : "text-gray-500"}`}
                aria-label="Table mode"
                title="Table mode"
              >
                <FiList size={16} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("card")}
                className={`p-2 rounded-md transition-colors ${viewMode === "card" ? "is-active bg-white shadow-sm" : "text-gray-500"}`}
                aria-label="Card mode"
                title="Card mode"
              >
                <FiGrid size={16} />
              </button>
            </div>
           
         
          </div>
        </div>

        {viewMode === "table" ? (
        <div className="orders-table-shell bg-white rounded-xl border shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="orders-table w-full min-w-[1200px] table-fixed text-left border-collapse whitespace-nowrap">
              <colgroup>
                <col style={{ width: "9%" }} />
                <col style={{ width: "16%" }} />
                <col style={{ width: "12%" }} />
                <col style={{ width: "10%" }} />
                <col style={{ width: "10%" }} />
                <col style={{ width: "15%" }} />
                <col style={{ width: "15%" }} />
                <col style={{ width: "13%" }} />
              </colgroup>
              <thead>
                <tr className="orders-table-heading bg-gradient-to-r from-secondary-dark to-secondary-light border-b border-secondary-dark">
                  <th scope="col" className="px-4 py-4 text-left text-[10px] font-bold uppercase tracking-wider text-[#f1d2bf]">Order ID</th>
                  <th scope="col" className="px-4 py-4 text-left text-[10px] font-bold uppercase tracking-wider text-[#f1d2bf]">Customer</th>
                  <th scope="col" className="px-4 py-4 text-left text-[10px] font-bold uppercase tracking-wider text-[#f1d2bf]">Amount</th>
                  <th scope="col" className="px-4 py-4 text-left text-[10px] font-bold uppercase tracking-wider text-[#f1d2bf]">Order Type</th>
                  <th scope="col" className="px-4 py-4 text-left text-[10px] font-bold uppercase tracking-wider text-[#f1d2bf]">Payment</th>
                  <th scope="col" className="px-4 py-4 text-left text-[10px] font-bold uppercase tracking-wider text-[#f1d2bf]">Status</th>
                  <th scope="col" className="px-4 py-4 text-left text-[10px] font-bold uppercase tracking-wider text-[#f1d2bf]">Order Date</th>
                  <th scope="col" className="px-4 py-4 text-center text-[10px] font-bold uppercase tracking-wider text-[#f1d2bf]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="8" className="px-6 py-10 text-center text-gray-400 text-sm font-semibold">Loading orders...</td>
                  </tr>
                ) : currentItems.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="px-6 py-10 text-center">
                      <div className="orders-empty-state">
                        <span className="orders-empty-icon"><FiPackage size={22} /></span>
                        <p>{isNewOrdersPage ? "No new orders today" : "No orders found"}</p>
                        <span>{searchTerm ? "Try a different search term." : "New orders will appear here when customers check out."}</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  currentItems.map((order, idx) => {
                    const paymentMethod = order.payment_method || (idx % 2 === 0 ? "Online" : "COD");
                    const paymentStatus = paymentMethod === "Online" ? "Paid" : "Pending";
                    const customerName = order.customer_name || "Guest Customer";
                    const customerPhone = order.customer_phone || "+91 98765 43210";

                    return (
                      <tr key={order.id} className="orders-table-row border-b transition-colors group">
                        <td className="px-4 py-4 text-[13px] font-black text-[#4318FF]">
                          <span className="orders-id-chip">{formatOrderId(order)}</span>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <div className="orders-customer-avatar w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-bold shrink-0">
                              {customerName.charAt(0)}
                            </div>
                            <div>
                              <div className="max-w-[170px] truncate text-[13px] font-bold text-[#2B3674]">{customerName}</div>
                              <div className="mt-0.5 max-w-[170px] truncate text-[11px] font-medium text-gray-400">{customerPhone}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="orders-amount-value text-[13px] font-black text-[#2B3674]">₹{parseFloat(order.total_amount || 0).toLocaleString()}</div>
                          <div className="orders-item-count text-[11px] text-gray-400 font-medium mt-0.5">1 Item</div>
                        </td>
                        <td className="px-4 py-4">
                          <span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-bold ${getOrderTypeClasses(getOrderType(order))}`}>
                            {getOrderType(order)}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex flex-col items-start gap-1">
                            <span className={`orders-payment-badge px-2.5 py-1 rounded text-[10px] font-bold ${paymentMethod === "Online" ? "bg-[#dcfce7] text-[#16a34a]" : "bg-[#f4f1ff] text-[#4318FF]"}`}>
                              {paymentMethod}
                            </span>
                            <span className="text-[10px] text-gray-500 font-medium">{paymentStatus}</span>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="orders-status-control flex flex-col items-start gap-1 relative group/status">
                            <OrderStatusDropdown
                              status={order.status}
                              orderId={formatOrderId(order)}
                              onChange={(newStatus) => handleQuickStatusUpdate(order.id, newStatus)}
                            />
                            <div className="text-[9px] text-gray-400 font-medium mt-1">
                              {order.status === "Delivered" ? "Delivered on" : order.status === "Shipped" || order.status === "Out for Delivery" ? "Shipped on" : order.status === "Cancelled" ? "Cancelled on" : "Updated on"}
                              <br />
                              {order.updated_at ? new Date(order.updated_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "Unknown"}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="orders-date-cell">
                            <div className="orders-date-primary"><FiCalendar size={12} />{order.created_at ? new Date(order.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "Unknown"}</div>
                            {order.created_at && <div className="orders-date-time"><FiClock size={12} />{new Date(order.created_at).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}</div>}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="orders-row-actions flex items-center justify-center gap-2">
                            <Link to={`/admin/orders/${order.id}`} aria-label={`View order ${formatOrderId(order)}`} title="View order" className="orders-action-button orders-action-view p-1.5 border rounded transition-colors shadow-sm">
                              <FiEye size={14} />
                            </Link>
                            <Link
                              to={`/admin/orders/${order.id}`}
                              state={{ autoPrint: true }}
                              aria-label={`Print order ${formatOrderId(order)}`}
                              title="Print order"
                              className="orders-action-button orders-action-print p-1.5 border rounded transition-colors shadow-sm"
                            >
                              <FiPrinter size={14} />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="orders-pagination px-6 py-4 border-t flex flex-wrap items-center justify-between gap-4">
            <p className="orders-pagination-summary text-[13px] font-bold">
              Showing {filteredOrders.length === 0 ? 0 : indexOfFirstItem + 1} to {Math.min(indexOfLastItem, filteredOrders.length)} of {filteredOrders.length} orders
            </p>
            <div className="flex items-center gap-3">
              <div className="orders-page-size flex items-center gap-2 border rounded-lg px-3 py-1.5 text-[13px] font-bold shadow-sm">
                10 per page <span className="text-gray-400 text-[10px] ml-1">▼</span>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))} disabled={currentPage === 1} className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50 shadow-sm font-bold text-[13px]">
                  &lt;
                </button>
                {visiblePages[0] > 1 && (
                  <button onClick={() => setCurrentPage(1)} className={`orders-page-number w-8 h-8 flex items-center justify-center rounded-lg text-[13px] font-bold shadow-sm ${currentPage === 1 ? "is-active" : ""}`}>
                    1
                  </button>
                )}
                {visiblePages[0] > 2 && <span className="orders-page-ellipsis w-8 h-8 flex items-center justify-center">...</span>}
                {visiblePages.map((page) => (
                  <button key={page} onClick={() => setCurrentPage(page)} className={`orders-page-number w-8 h-8 flex items-center justify-center rounded-lg text-[13px] font-bold shadow-sm ${currentPage === page ? "is-active" : ""}`}>
                    {page}
                  </button>
                ))}
                {visiblePages[visiblePages.length - 1] < totalPages - 1 && <span className="orders-page-ellipsis w-8 h-8 flex items-center justify-center">...</span>}
                {visiblePages[visiblePages.length - 1] < totalPages && (
                  <button onClick={() => setCurrentPage(totalPages)} className={`orders-page-number w-8 h-8 flex items-center justify-center rounded-lg text-[13px] font-bold shadow-sm ${currentPage === totalPages ? "is-active" : ""}`}>
                    {totalPages}
                  </button>
                )}
                <button onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages || 1))} disabled={currentPage === totalPages || totalPages === 0} className="orders-page-number w-8 h-8 flex items-center justify-center rounded-lg border text-gray-500 disabled:opacity-50 shadow-sm font-bold text-[13px]">
                  &gt;
                </button>
              </div>
            </div>
          </div>
        </div>
        ) : (
          <div className="orders-card-grid grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {loading ? (
              <div className="col-span-full bg-white rounded-xl border border-gray-100 px-6 py-10 text-center text-gray-400 text-sm font-semibold">
                Loading orders...
              </div>
            ) : currentItems.length === 0 ? (
              <div className="orders-empty-state orders-empty-card col-span-full">
                <span className="orders-empty-icon"><FiPackage size={22} /></span>
                <p>{isNewOrdersPage ? "No new orders today" : "No orders found"}</p>
                <span>{searchTerm ? "Try a different search term." : "New orders will appear here when customers check out."}</span>
              </div>
            ) : (
              currentItems.map((order, idx) => {
                const customerName = order.customer_name || "Guest Customer";
                const paymentMethod = order.payment_method || (idx % 2 === 0 ? "Online" : "COD");
                const paymentStatus = paymentMethod === "Online" ? "Paid" : "Pending";

                return (
                  <article key={order.id} className="orders-order-card bg-white rounded-xl border shadow-sm p-5 transition-shadow">
                    <div className="flex items-start justify-between gap-3 border-b border-gray-100 pb-4">
                      <div>
                        <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Order ID</p>
                        <h3 className="orders-order-id text-sm font-black mt-1">{formatOrderId(order)}</h3>
                      </div>
                      <span className={`px-2.5 py-1 rounded text-[10px] font-bold border ${getStatusBadgeClasses(order.status)}`}>
                        {order.status || "Pending"}
                      </span>
                    </div>

                    <div className="py-4 space-y-3">
                      <div>
                        <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Customer</p>
                        <p className="orders-order-customer text-sm font-bold mt-1">{customerName}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{order.customer_phone || "+91 98765 43210"}</p>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Amount</p>
                          <p className="orders-order-amount text-base font-black mt-1">₹{parseFloat(order.total_amount || 0).toLocaleString()}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Payment</p>
                          <p className="text-xs font-bold text-[#2B3674] mt-1">{paymentMethod} · {paymentStatus}</p>
                        </div>
                      </div>
                      <div>
                        <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Order Type</p>
                        <span className={`mt-1 inline-flex rounded-full border px-2.5 py-1 text-[10px] font-bold ${getOrderTypeClasses(getOrderType(order))}`}>
                          {getOrderType(order)}
                        </span>
                      </div>
                      <div>
                        <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Order Date</p>
                        <p className="text-xs font-semibold text-gray-600 mt-1">
                          {order.created_at ? new Date(order.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "Unknown"}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <Link to={`/admin/orders/${order.id}`} className="orders-view-order w-full inline-flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition-colors">
                        <FiEye size={14} /> View order
                      </Link>
                      <Link
                        to={`/admin/orders/${order.id}`}
                        state={{ autoPrint: true }}
                        aria-label={`Print order ${formatOrderId(order)}`}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-orange-200 py-2 text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-white"
                      >
                        <FiPrinter size={14} /> Print
                      </Link>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        )}

        {showModal && (
          createPortal(
          <div className="orders-modal-layer fixed inset-0 z-[100] flex min-h-screen items-center justify-center p-4">
            <div className="orders-modal-overlay absolute inset-0" onClick={() => setShowModal(false)} />
            <div
              className="orders-status-modal relative w-full overflow-hidden"
              role="dialog"
              aria-modal="true"
              aria-labelledby="orders-status-modal-title"
            >
              <div className="orders-status-modal-header" data-status={modalData.status}>
                <div className="orders-modal-heading">
                  <span className="orders-modal-icon">
                    {modalData.status === "Cancelled" ? <FiXCircle size={21} /> : <FiTruck size={21} />}
                  </span>
                  <div>
                    <span className="orders-modal-eyebrow">Order workflow</span>
                    <h3 id="orders-status-modal-title">
                      {modalData.status === "Cancelled" ? "Cancel order" : "Update shipping"}
                    </h3>
                    <p>Provide the details needed to update this order.</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="orders-modal-close"
                  onClick={() => setShowModal(false)}
                  aria-label="Close order update dialog"
                >
                  <FiX size={18} />
                </button>
                <div className="orders-modal-reference">
                  <span>Order reference</span>
                  <strong>#ORD-{String(modalData.orderId).padStart(4, "0")}</strong>
                </div>
              </div>

              <form onSubmit={handleModalSubmit} className="orders-modal-form">
                {modalData.requiresShippingInfo && (
                  <>
                    <div className="orders-modal-field">
                      <label className="orders-modal-label">Tracking Number / AWB</label>
                      <input
                        required
                        type="text"
                        className="orders-modal-input"
                        placeholder="Enter Tracking ID..."
                        value={modalData.tracking}
                        onChange={(e) => setModalData((p) => ({ ...p, tracking: e.target.value }))}
                      />
                    </div>
                    <div className="orders-modal-field">
                      <label className="orders-modal-label">Courier Office / Service Name</label>
                      <input
                        required
                        type="text"
                        className="orders-modal-input"
                        placeholder="e.g. BlueDart, Delhivery..."
                        value={modalData.courier}
                        onChange={(e) => setModalData((p) => ({ ...p, courier: e.target.value }))}
                      />
                    </div>
                  </>
                )}
                {modalData.status === "Cancelled" && (
                  <div className="orders-modal-field">
                    <label className="orders-modal-label">Cancellation Rationale</label>
                    <textarea
                      required
                      rows="4"
                      className="orders-modal-input orders-modal-textarea"
                      placeholder="Reason for order termination..."
                      value={modalData.reason}
                      onChange={(e) => setModalData((p) => ({ ...p, reason: e.target.value }))}
                    />
                  </div>
                )}

                <div className="orders-modal-actions">
                  <button type="button" onClick={() => setShowModal(false)} className="orders-modal-cancel">
                    Abort
                  </button>
                  <button type="submit" className={`orders-modal-submit${modalData.status === "Cancelled" ? " is-cancel" : ""}`}>
                    {modalData.status === "Cancelled" ? "Confirm cancellation" : "Save shipping details"}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
          )
        )}
      </div>
    </div>
  );
};

export default Orders;
