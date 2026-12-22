import React, { useCallback, useContext, useEffect, useState } from "react";
import { AuthContext } from "../PrivateRouter/AuthContext";
import { useAdmin } from "../PrivateRouter/AdminContext";
import api from "../api";
import { toast } from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { formatCurrency } from "../utils/currency";
import { Armchair } from "lucide-react";
import {
    FiShoppingBag,
    FiUsers,
    FiBox,
    FiClock,
    FiCheckCircle,
    FiAlertTriangle,
    FiMapPin,
    FiArrowUpRight,
    FiEye,
    FiGrid,
    FiTag,
    FiBriefcase,
    FiCreditCard,
    FiImage,
    FiPercent,
    FiStar,
    FiSun
} from "react-icons/fi";
import { FaRupeeSign, FaTruck } from "react-icons/fa";
import { Bar, Doughnut } from 'react-chartjs-2';
import "./Dashboard.css";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
    BarElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler
} from 'chart.js';

const backendUrl = (import.meta.env.VITE_BACKEND_URL || "http://localhost:5000").replace(/\/$/, "");

const getDashboardImageUrl = (image) => {
    if (typeof image !== "string" || !image.trim()) return null;
    if (/^(https?:|data:|blob:)/i.test(image)) return image;
    return `${backendUrl}${image.startsWith("/") ? image : `/${image}`}`;
};

const formatOrderDate = (value) => {
    if (!value) return "Date unavailable";

    let date = new Date(value);
    if (Number.isNaN(date.getTime()) && typeof value === "string") {
        date = new Date(value.replace(" ", "T"));
    }

    return Number.isNaN(date.getTime())
        ? "Date unavailable"
        : date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

ChartJS.register(
  CategoryScale,
  LinearScale,
    BarElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler
);

const Dashboard = () => {
    const navigate = useNavigate();
    const { user } = useContext(AuthContext);
    const { dashboardData, setDashboardCached } = useAdmin();
    const [loading, setLoading] = useState(!dashboardData);
    const [salesRange, setSalesRange] = useState("week");
    const [stockAlertCount, setStockAlertCount] = useState(0);
    const currentHour = new Date().getHours();
    const greeting = currentHour < 12 ? "Good morning" : currentHour < 18 ? "Good afternoon" : "Good evening";
    const displayName = user?.username || user?.name || "Admin";
    const todayLabel = new Intl.DateTimeFormat("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
    }).format(new Date());
    const todayCompactLabel = new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
    }).format(new Date());

    const fetchDashboardData = useCallback(async (range = "week") => {
        setLoading(true);
        try {
            const response = await api.get('/dashboard', { params: { range } });
            setDashboardCached(response.data);
        } catch (error) {
            console.error("Fetch Dashboard Error:", error);
            toast.error("Failed to load dashboard data");
        } finally {
            setLoading(false);
        }
    }, [setDashboardCached]);

    useEffect(() => {
        void fetchDashboardData("week");
        api.get("/stock/low-stock", { params: { page: 1, limit: 1 } })
            .then((response) => setStockAlertCount(Number(response.data?.pagination?.total || 0)))
            .catch((error) => console.error("Low-stock dashboard alert failed to load:", error));
    }, [fetchDashboardData]);

    const getStatusStyle = (status) => {
        switch (status) {
            case "Delivered": return "bg-green-100 text-green-700";
            case "Confirmed": return "bg-blue-100 text-blue-700";
            case "Shipped": return "bg-orange-100 text-orange-700";
            case "Packed": return "bg-amber-100 text-amber-700";
            case "Pending": return "bg-yellow-100 text-yellow-700";
            case "Cancelled": return "bg-red-100 text-red-700";
            default: return "bg-gray-100 text-gray-700";
        }
    };

    const getStatIcon = (iconStr, className = "text-white", size = 22) => {
        switch (iconStr) {
            case "chair": return <Armchair className={className} size={size} />;
            case "bag": return <FiShoppingBag className={className} size={size} />;
            case "rupee": return <FaRupeeSign className={className} size={size} />;
            case "pending": return <FiClock className={className} size={size} />;
            case "truck": return <FaTruck className={className} size={size} />;
            case "users": return <FiUsers className={className} size={size} />;
            case "lowstock": return <FiBox className={className} size={size} />;
            case "offer": return <FiTag className={className} size={size} />;
            default: return <FiBox className={className} size={size} />;
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center py-24 gap-4 h-[60vh]">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-teal-700/20 border-t-teal-700"></div>
                <p className="text-sm font-bold text-teal-900">Loading dashboard...</p>
            </div>
        )
    }

    if (!dashboardData) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <p className="text-gray-400 font-bold text-sm">No data available</p>
            </div>
        )
    }

    const {
        stats = [],
        recentOrders = [],
        topProducts = [],
        lowStockAlerts = [],
        revenueTrends = [],
        orderStatusCounts = {},
    } = dashboardData;

    // ── Bar Chart: Real Revenue Trends ──────────────────────────────
    const barChartData = {
        labels: revenueTrends.length > 0
            ? revenueTrends.map(t => t.month)
            : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
        datasets: [{
            label: 'Revenue',
            data: revenueTrends.length > 0
                ? revenueTrends.map(t => t.revenue)
                : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
            backgroundColor: '#ab440d',
            borderColor: '#ab440d',
            hoverBackgroundColor: '#ab440d',
            borderWidth: 1,
            borderRadius: 6,
            borderSkipped: false,
            categoryPercentage: 0.7,
            barPercentage: 0.8,
        }]
    };

    const barChartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: '#fff',
                titleColor: '#333',
                bodyColor: '#333',
                borderColor: '#eee',
                borderWidth: 1,
                callbacks: {
                    label: (context) => `Revenue: ${formatCurrency(context.parsed.y)}`
                }
            }
        },
        scales: {
            y: {
                beginAtZero: true,
                ticks: {
                    callback: (value) => formatCurrency(value),
                    color: '#9ca3af',
                    font: { size: 10 }
                },
                grid: { color: '#f3f4f6', drawBorder: false }
            },
            x: {
                ticks: { color: '#9ca3af', font: { size: 10 } },
                grid: { display: false, drawBorder: false }
            }
        }
    };

    const salesRangeOptions = [
        { value: "week", label: "This Week" },
        { value: "month", label: "This Month" },
        { value: "all", label: "All Time" },
    ];

    // ── Doughnut Chart: Real Order Status Counts ─────────────────────
    const statusLabels  = ['Order Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];
    const statusColors  = ['#ab440d', '#2b7c70', '#78579d', '#ab440d', '#38855e', '#b84b42'];
    const statusBgCols  = ['bg-amber-500', 'bg-teal-600', 'bg-purple-500', 'bg-orange-600', 'bg-emerald-600', 'bg-rose-600'];

    const statusCounts  = statusLabels.map(s => orderStatusCounts[s] || 0);
    const totalOrders   = statusCounts.reduce((a, b) => a + b, 0);

    const doughnutData = {
        labels: statusLabels,
        datasets: [{
            data: statusCounts,
            backgroundColor: statusColors,
            borderWidth: 0,
            cutout: '70%',
        }]
    };

    const doughnutOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } }
    };

    const orderStats = statusLabels.map((label, i) => ({
        label,
        count: statusCounts[i],
        pct: totalOrders > 0 ? `${((statusCounts[i] / totalOrders) * 100).toFixed(1)}%` : '0%',
        color: statusBgCols[i]
    }));

    const cardStyles = [
        { background: "linear-gradient(135deg, #ab440d 0%, #ab440d 56%, #ab440d 100%)" },
        { background: "linear-gradient(135deg, #0e574f 0%, #19796d 56%, #103d38 100%)" },
        { background: "linear-gradient(135deg, #ab440d 0%, #ab440d 56%, #ab440d 100%)" },
        { background: "linear-gradient(135deg, #533269 0%, #74468e 56%, #352046 100%)" },
        { background: "linear-gradient(135deg, #1f6548 0%, #39875f 56%, #174631 100%)" },
        { background: "linear-gradient(135deg, #135c72 0%, #187b91 56%, #123d60 100%)" },
        { background: "linear-gradient(135deg, #4f3d87 0%, #6a56a9 56%, #30245d 100%)" },
        { background: "linear-gradient(135deg, #ab440d 0%, #ab440d 56%, #ab440d 100%)" },
    ];

    const quickActions = [
        { label: "Add Product", description: "Add an item to your catalog", icon: <FiBox size={19} />, color: "from-[#ab440d] to-[#ab440d]", border: "hover:border-amber-300", path: "/admin/products/add" },
        { label: "New Order", description: "Create a shop order", icon: <FiShoppingBag size={19} />, color: "from-[#2b8778] to-[#15564d]", border: "hover:border-teal-300", path: "/admin/orders/shop-create" },
        { label: "Categories", description: "Manage product categories", icon: <FiGrid size={19} />, color: "from-[#438f69] to-[#205a41]", border: "hover:border-emerald-300", path: "/admin/products/category" },
        { label: "Customers", description: "View customer accounts", icon: <FiUsers size={19} />, color: "from-[#8c68a5] to-[#563d6c]", border: "hover:border-purple-300", path: "/admin/users/all" },
        { label: "Stock Details", description: "Review available inventory", icon: <FiAlertTriangle size={19} />, color: "from-[#ab440d] to-[#ab440d]", border: "hover:border-orange-300", path: "/admin/products/stock" },
        { label: "Top Header Offers", description: "Manage active promotions", icon: <FiTag size={19} />, color: "from-[#ab440d] to-[#ab440d]", border: "hover:border-amber-300", path: "/admin/offers" },
        { label: "New Billing", description: "Open billing and create orders", icon: <FiCreditCard size={19} />, color: "from-[#2b8778] to-[#15564d]", border: "hover:border-teal-300", path: "/admin/orders/billing" },
        { label: "Banners", description: "Manage promotional banners", icon: <FiImage size={19} />, color: "from-[#438f69] to-[#205a41]", border: "hover:border-emerald-300", path: "/admin/banners" },
        { label: "Add Dealer", description: "Create or manage dealer accounts", icon: <FiBriefcase size={19} />, color: "from-[#438f69] to-[#205a41]", border: "hover:border-emerald-300", path: "/admin/dealers" },
        { label: "Coupons", description: "Manage discount coupons", icon: <FiPercent size={19} />, color: "from-[#8c68a5] to-[#563d6c]", border: "hover:border-purple-300", path: "/admin/coupons" },
        { label: "Reviews", description: "Review customer feedback", icon: <FiStar size={19} />, color: "from-[#ab440d] to-[#ab440d]", border: "hover:border-amber-300", path: "/admin/reviews" },
    ];

    return (
        <div className="dashboard-page min-h-screen space-y-6 pb-12">
            <section
                className="dashboard-hero relative flex min-h-36 flex-col items-start justify-center gap-3 overflow-hidden rounded-2xl border border-[#386b5c] bg-cover bg-center px-4 py-6 shadow-[0_16px_34px_rgba(25,57,47,0.2)] sm:flex-row sm:items-center sm:justify-between sm:px-7"
                style={{
                    backgroundImage: "radial-gradient(circle at 88% 18%, rgba(171, 68, 13, 0.3), transparent 25%), radial-gradient(circle at 72% 112%, rgba(85, 165, 139, 0.28), transparent 42%), linear-gradient(115deg, #173b34 0%, #205448 58%, #30271b 100%)",
                }}
            >
                <div className="absolute -right-8 -top-14 h-48 w-48 rounded-full border border-white/10" />
                <div className="absolute -bottom-24 right-24 h-44 w-44 rounded-full border border-[#ab440d]/20" />
                <div className="relative z-10 flex min-w-0 items-center gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#ab440d]/35 bg-[#ab440d] text-[#2b2118] shadow-lg shadow-black/15">
                        <FiSun size={24} />
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#f1d2bf]">Store overview</p>
                        <h2 className="mt-1 truncate text-xl font-black text-white sm:text-2xl">
                            {greeting}, {displayName}!
                        </h2>
                        <p className="mt-1 text-xs text-white/80 sm:text-sm">Here’s what’s happening with your store today.</p>
                    </div>
                </div>
                <div className="relative z-10 flex shrink-0 items-center gap-2 rounded-xl border border-white/20 bg-[#102c27]/50 px-3 py-2.5 text-xs font-semibold text-white shadow-sm backdrop-blur-sm sm:gap-2.5 sm:px-4 sm:text-sm">
                    <FiClock className="shrink-0 text-[#f1d2bf]" size={16} />
                    <span className="sm:hidden">{todayCompactLabel}</span>
                    <span className="hidden sm:inline">{todayLabel}</span>
                </div>
            </section>

            {/* Top Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {stats.map((stat, i) => {
                    const style = cardStyles[i % cardStyles.length];
                    return (
                        <div
                            key={i}
                            style={{ "--dashboard-delay": `${i * 55}ms`, background: style.background }}
                            className="dashboard-stat-card group relative flex min-h-36 flex-col justify-between overflow-hidden rounded-2xl border border-white/25 px-5 py-4 text-white shadow-[0_14px_30px_rgba(37,34,25,0.16)]"
                        >
                            <span aria-hidden="true" className="dashboard-stat-shine pointer-events-none absolute inset-0" />
                            <div className="relative z-10 flex w-full items-center justify-between gap-3">
                                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/85">{stat.label}</p>
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 text-white shadow-lg shadow-black/10 backdrop-blur-sm transition-transform duration-300 group-hover:rotate-[-6deg] group-hover:scale-110">
                                    {getStatIcon(stat.icon, "text-white", 21)}
                                </div>
                            </div>
                            <div className="relative z-10 min-w-0 pr-10">
                                <h3 className="mb-1 text-3xl font-black leading-none tracking-tight text-white sm:text-[2rem]">
                                    {stat.label === "Revenue" ? formatCurrency(stat.value) : stat.value}
                                </h3>
                                <p className="text-[11px] font-medium leading-4 text-white/75">{stat.description || "Summary"}</p>
                            </div>
                            {getStatIcon(stat.icon, "pointer-events-none absolute -bottom-2 -right-1 text-white/[0.12]", 68)}
                        </div>
                    );
                })}
            </div>

            {stockAlertCount > 0 && (
                <button type="button" onClick={() => navigate("/admin/products/stock")} className="flex w-full items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-left text-amber-900 transition-colors hover:bg-amber-100">
                    <span className="flex items-center gap-3">
                        <FiAlertTriangle className="shrink-0 text-amber-600" size={20} />
                        <span><b>{stockAlertCount} product{stockAlertCount === 1 ? "" : "s"}</b> at or below their reorder level.</span>
                    </span>
                    <span className="shrink-0 text-sm font-bold">Review stock →</span>
                </button>
            )}

            

            {/* Middle Section: Charts & Low Stock */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Sales Overview Bar Chart */}
                <div className="dashboard-panel lg:col-span-6 bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex flex-col">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-bold text-slate-800">Sales Overview</h3>
                        <label className="flex items-center gap-2 text-xs text-gray-500 border border-gray-200 rounded px-2 py-1">
                            <FiClock />
                            <select
                                value={salesRange}
                                onChange={(event) => {
                                    const range = event.target.value;
                                    setSalesRange(range);
                                    fetchDashboardData(range);
                                }}
                                className="bg-transparent text-xs text-gray-600 outline-none cursor-pointer"
                            >
                                {salesRangeOptions.map((option) => (
                                    <option key={option.value} value={option.value}>{option.label}</option>
                                ))}
                            </select>
                        </label>
                    </div>
                    <div className="flex-1 min-h-[250px]">
                        <Bar data={barChartData} options={barChartOptions} />
                    </div>
                </div>

                {/* Orders Overview Pie Chart */}
                <div className="dashboard-panel lg:col-span-3 bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex flex-col">
                    <h3 className="text-lg font-bold text-slate-800 mb-4">Orders Overview</h3>
                    <div className="flex flex-col flex-1">
                        <div className="relative h-40 flex items-center justify-center mb-6">
                            <Doughnut data={doughnutData} options={doughnutOptions} />
                            <div className="absolute flex flex-col items-center">
                                <span className="text-xl font-bold text-slate-800">{totalOrders.toLocaleString('en-IN')}</span>
                                <span className="text-xs text-gray-500">Total Orders</span>
                            </div>
                        </div>
                        <div className="space-y-2">
                            {orderStats.map((item, i) => (
                                <div key={i} className="flex items-center justify-between text-xs">
                                    <div className="flex items-center gap-2 text-gray-600">
                                        <div className={`w-2 h-2 rounded ${item.color}`}></div>
                                        {item.label}
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="font-bold text-slate-800">{item.count}</span>
                                        <span className="text-gray-400">({item.pct})</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Low Stock Alert */}
                <div className="dashboard-panel lg:col-span-3 bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex flex-col">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-bold text-slate-800">Low Stock Alert</h3>
                        <a href="#" className="text-xs font-bold text-purple-600 hover:underline">View All</a>
                    </div>
                    <div className="flex-1 space-y-4 overflow-y-auto max-h-[300px]">
                        {lowStockAlerts.map((item, i) => (
                            <div key={i} className="flex items-center gap-3">
                                <img
                                    src={getDashboardImageUrl(item.img)}
                                    alt={item.name}
                                    className="w-10 h-10 rounded object-cover border border-gray-200"
                                    onError={(event) => {
                                        event.currentTarget.onerror = null;
                                        event.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(item.name)}&background=EDE9FE&color=7C3AED`;
                                    }}
                                />
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-semibold text-slate-800 truncate">{item.name}</p>
                                    <p className="text-xs text-gray-500">Stock: <span className="text-red-500 font-bold">{item.stock}</span></p>
                                </div>
                                <span className="text-[10px] bg-red-50 text-red-500 px-2 py-1 rounded font-semibold whitespace-nowrap">Low Stock</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
            {/* Quick Actions */}
            <div className="rounded-2xl border border-orange-100/70 bg-white/90 p-5 shadow-[0_8px_24px_rgba(74,46,25,0.06)]">
                <div className="mb-4 flex items-center justify-between gap-3">
                    <div>
                        <h3 className="text-base font-black text-slate-800">Quick Actions</h3>
                        <p className="mt-0.5 text-xs text-stone-500">Jump to common admin tasks</p>
                    </div>
                    <span className="rounded-full bg-orange-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-orange-700">
                        {quickActions.length} shortcuts
                    </span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-5">
                    {quickActions.map((action) => (
                        <button
                            key={action.label}
                            type="button"
                            onClick={() => navigate(action.path)}
                            className={`dashboard-action-card group relative flex min-h-20 items-center gap-2 overflow-hidden rounded-xl border border-orange-100/80 bg-white/95 px-2.5 py-3 text-left shadow-[0_8px_24px_rgba(74,46,25,0.06)] ${action.border} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/40`}
                        >
                            <span className={`absolute inset-y-3 left-0 w-1 rounded-r-full bg-gradient-to-b ${action.color}`} />
                            <div className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow-lg transition-transform duration-200 group-hover:scale-105 ${action.color}`}>
                                {action.icon}
                            </div>
                            <span className="relative z-10 min-w-0 flex-1">
                                <span className="block truncate text-xs font-bold text-slate-800 xl:text-sm">{action.label}</span>
                                <span className="mt-0.5 hidden truncate text-[11px] text-stone-500 xl:block">{action.description}</span>
                            </span>
                            <FiArrowUpRight className="relative z-10 hidden shrink-0 text-stone-400 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-orange-600 xl:block" size={16} />
                        </button>
                    ))}
                </div>
            </div>

            {/* Bottom Section: Recent Orders & Top Selling */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Recent Orders */}
                <div className="dashboard-panel lg:col-span-8 bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
                    <div className="flex justify-between items-center mb-5">
                        <h3 className="text-base font-black text-slate-800">Recent Orders</h3>
                        <button onClick={() => navigate('/admin/orders/all')} className="text-xs font-bold text-primary-dark hover:underline">View All →</button>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full border-separate border-spacing-0 text-left text-sm">
                            <thead>
                                <tr
                                    className="bg-gradient-to-r from-secondary-dark to-secondary-light border-b border-secondary-dark"
                                    style={{ clipPath: 'inset(0 round 12px 12px 0 0)' }}
                                >
                                    <th className="rounded-tl-xl px-4 py-4 text-[10px] font-bold text-[#f1d2bf] uppercase tracking-wider">Order ID</th>
                                    <th className="px-4 py-4 text-[10px] font-bold text-[#f1d2bf] uppercase tracking-wider">Customer</th>
                                    <th className="px-4 py-4 text-[10px] font-bold text-[#f1d2bf] uppercase tracking-wider">Date</th>
                                    <th className="px-4 py-4 text-[10px] font-bold text-[#f1d2bf] uppercase tracking-wider">Amount</th>
                                    <th className="px-4 py-4 text-[10px] font-bold text-[#f1d2bf] uppercase tracking-wider">Status</th>
                                    <th className="rounded-tr-xl px-4 py-4 text-[10px] font-bold text-[#f1d2bf] uppercase tracking-wider text-center">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {recentOrders && recentOrders.length > 0 ? recentOrders.map((order, i) => (
                                    <tr key={i} className="hover:bg-slate-50/60 transition-colors group">
                                        <td className="py-3 font-bold text-slate-800 text-xs">{order.id}</td>
                                        <td className="py-3">
                                            <div className="flex items-center gap-2">
                                                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center text-white text-[10px] font-black shrink-0">
                                                    {(order.customer || 'G').charAt(0).toUpperCase()}
                                                </div>
                                                <span className="font-semibold text-slate-800 text-xs truncate max-w-[100px]">{order.customer}</span>
                                            </div>
                                        </td>
                                        <td className="py-3 text-gray-400 text-xs">{formatOrderDate(order.date)}</td>
                                        <td className="py-3 font-bold text-slate-800 text-xs">{formatCurrency(order.amount)}</td>
                                        <td className="py-3">
                                            <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${getStatusStyle(order.status)}`}>
                                                {order.status}
                                            </span>
                                        </td>
                                        <td className="py-3 text-center">
                                            <button
                                                onClick={() => navigate(`/admin/orders/${order.numericId ?? order.id.replace('#ORD-0', '')}`)}
                                                className="group mx-auto flex h-7 w-7 items-center justify-center rounded-lg bg-orange-50 text-primary-dark transition-all hover:bg-red-50 hover:text-red-600"
                                            >
                                                <FiEye className="text-primary-dark transition-colors group-hover:text-red-600" size={13} />
                                            </button>
                                        </td>
                                    </tr>
                                )) : (
                                    <tr>
                                        <td colSpan={6} className="py-10 text-center text-gray-400 text-sm font-semibold">No recent orders found</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Top Selling Sarees */}
                <div className="dashboard-panel lg:col-span-4 bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
                    <div className="flex justify-between items-center mb-5">
                        <h3 className="text-base font-black text-slate-800">Top Selling Sarees</h3>
                        <button onClick={() => navigate('/admin/products/all')} className="text-xs font-bold text-primary-dark hover:underline">View All →</button>
                    </div>
                    <div className="space-y-3">
                        {topProducts && topProducts.length > 0 ? topProducts.map((item, i) => (
                            <div key={i} className="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 transition-colors group">
                                <div className="relative shrink-0">
                                    <img
                                        src={getDashboardImageUrl(item.img)}
                                        alt={item.name}
                                        className="w-12 h-12 rounded-xl object-cover border border-gray-100"
                                        onError={(event) => {
                                            event.currentTarget.onerror = null;
                                            event.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(item.name)}&background=FFF0E0&color=D9650B`;
                                        }}
                                    />
                                    <span className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-gradient-to-br from-primary to-primary-dark text-white text-[9px] font-black flex items-center justify-center shadow">
                                        {i + 1}
                                    </span>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-xs font-bold text-slate-800 truncate">{item.name}</p>
                                    <p className="text-[10px] text-gray-400 font-medium">{item.cat}</p>
                                </div>
                                <div className="text-right shrink-0">
                                    <p className="text-sm font-black text-primary-dark">{item.sales}</p>
                                    <p className="text-[10px] text-gray-400">sold</p>
                                </div>
                            </div>
                        )) : (
                            <p className="text-center text-gray-400 text-sm font-semibold py-8">No data available</p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
