import { useEffect, useRef, useState } from "react";
import AuthPage from "./components/AuthPage";
import api from "./services/api";
import {
  LayoutDashboard,
  Wallet,
  ArrowLeftRight,
  ReceiptText,
  Receipt,
  CreditCard,
  Settings,
  HelpCircle,
  Bell,
  Search,
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  ChevronDown,
  Menu,
  X,
  Send,
  Eye,
  EyeOff,
  TrendingUp,
  LogOut,
} from "lucide-react";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

const navigation = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "My Wallet", icon: Wallet },
  { label: "Transactions", icon: ReceiptText },
  { label: "Transfer Money", icon: ArrowLeftRight },
];

function Sidebar({
  active,
  setActive,
  mobileOpen,
  setMobileOpen,
  user,
  onLogout,
}) {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-white/10 bg-[#0d1220] p-5 transition-transform lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-12 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-600">
              <Wallet size={23} />
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-wide">PayFlow</h1>
              <p className="text-xs text-slate-500">Digital Finance</p>
            </div>
          </div>

          <button
            className="lg:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <X />
          </button>
        </div>

        <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-slate-500">
          Menu
        </p>

        <nav className="space-y-2">
          {navigation.map(({ label, icon: Icon }) => (
            <button
              key={label}
              onClick={() => {
                setActive(label);
                setMobileOpen(false);
              }}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${
                active === label
                  ? "bg-violet-600 text-white shadow-lg shadow-violet-950/40"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon size={19} />
              {label}
            </button>
          ))}
        </nav>

        
      </aside>
    </>
  );
}

function StatCard({ title, amount, change, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>

        <div className={`rounded-xl p-2 ${color}`}>
          <Icon size={19} />
        </div>
      </div>

      <h2 className="mt-5 text-2xl font-bold tracking-tight">{amount}</h2>

      <p className="mt-2 flex items-center gap-1 text-xs text-emerald-400">
        <TrendingUp size={14} />
        {change}
      </p>
    </div>
  );
}

function App() {
  const [active, setActive] = useState("Overview");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showBalance, setShowBalance] = useState(true);

  const [transactions, setTransactions] = useState([]);
  const [transactionsLoading, setTransactionsLoading] = useState(true);

  // Generate actual financial activity for the last 7 days.
  const chartData = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();

    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));

    const dailyTransactions = transactions.filter((tx) => {
      if (!tx.createdAt || tx.status !== "COMPLETED") {
        return false;
      }

      const transactionDate = new Date(tx.createdAt);

      return (
        transactionDate.getDate() === date.getDate() &&
        transactionDate.getMonth() === date.getMonth() &&
        transactionDate.getFullYear() === date.getFullYear()
      );
    });

    const income = dailyTransactions
      .filter((tx) => tx.type === "DEPOSIT" || tx.type === "TRANSFER RECEIVED")
      .reduce((sum, tx) => sum + tx.numericAmount, 0);

    const expense = dailyTransactions
      .filter((tx) => tx.type === "TRANSFER SENT")
      .reduce((sum, tx) => sum + tx.numericAmount, 0);

    return {
      day: date.toLocaleDateString("en-US", {
        weekday: "short",
      }),
      income,
      expense,
    };
  });

  const [selectedTransaction, setSelectedTransaction] = useState(null);

  const [balance, setBalance] = useState(null);
  const [walletLoading, setWalletLoading] = useState(true);
  const [walletError, setWalletError] = useState("");

  const [readNotificationIds, setReadNotificationIds] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem("user");
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  const [isAuthenticated, setIsAuthenticated] = useState(() =>
    Boolean(localStorage.getItem("token")),
  );

  // Notification logic: show completed deposits and incoming transfers.
  const creditNotifications = transactions
    .filter(
      (tx) =>
        (tx.type === "DEPOSIT" || tx.type === "TRANSFER RECEIVED") &&
        tx.status === "COMPLETED",
    )
    .slice(0, 10);

  const unreadNotificationCount = creditNotifications.filter(
    (tx) => !readNotificationIds.includes(String(tx.id)),
  ).length;

  // Load previously read notification IDs.
  useEffect(() => {
    if (!user?.email) {
      setReadNotificationIds([]);
      return;
    }

    try {
      const savedReadIds = JSON.parse(
        localStorage.getItem(`payflow-read-notifications-${user.email}`) ||
          "[]",
      );

      setReadNotificationIds(Array.isArray(savedReadIds) ? savedReadIds : []);
    } catch {
      setReadNotificationIds([]);
    }
  }, [user?.email]);

  // Toggle notification panel and mark displayed notifications as read.
  const handleNotificationClick = () => {
    setShowNotifications((previous) => !previous);
    setShowProfile(false);

    const updatedReadIds = [
      ...new Set([
        ...readNotificationIds,
        ...creditNotifications.map((tx) => String(tx.id)),
      ]),
    ];

    setReadNotificationIds(updatedReadIds);

    if (user?.email) {
      localStorage.setItem(
        `payflow-read-notifications-${user.email}`,
        JSON.stringify(updatedReadIds),
      );
    }
  };

  // Deposit states
  const [depositAmount, setDepositAmount] = useState("");
  const [depositLoading, setDepositLoading] = useState(false);
  const [depositMessage, setDepositMessage] = useState("");
  const [depositError, setDepositError] = useState("");

  // Transfer states
  const [receiverEmail, setReceiverEmail] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferLoading, setTransferLoading] = useState(false);
  const [transferMessage, setTransferMessage] = useState("");
  const [transferError, setTransferError] = useState("");

  const transferRequestRef = useRef(null);

  const pageTitle = active === "Overview" ? "Dashboard" : active;

  const handleLogin = (data) => {
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));

    setUser(data.user);
    setIsAuthenticated(true);
    setActive("Overview");
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setUser(null);
    setIsAuthenticated(false);
    setBalance(null);
    setTransactions([]);
    setReadNotificationIds([]);
    setShowNotifications(false);
    setShowProfile(false);
    setWalletError("");
    setActive("Overview");
    setMobileOpen(false);
  };

  // Pay Again: reuse the recipient from a previous transaction.
  const handlePayAgain = (transaction) => {
    if (!transaction.email) {
      alert("Recipient email is not available for this transaction.");
      return;
    }

    setReceiverEmail(transaction.email);
    setTransferAmount("");
    setTransferError("");
    setTransferMessage("");
    setActive("Transfer Money");
  };
  // Fetch wallet
  useEffect(() => {
    if (!isAuthenticated) {
      setBalance(null);
      setWalletError("");
      setWalletLoading(false);
      return;
    }

    let cancelled = false;

    const fetchWallet = async () => {
      setWalletLoading(true);

      try {
        const response = await api.get("/wallet");

        if (!cancelled) {
          setBalance(Number(response.data.wallet.balance));
          setWalletError("");
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Wallet fetch failed:", error);
          setWalletError(
            error.response?.data?.message || "Unable to load wallet",
          );
        }
      } finally {
        if (!cancelled) {
          setWalletLoading(false);
        }
      }
    };

    fetchWallet();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  // Fetch transactions
  useEffect(() => {
    if (!isAuthenticated) {
      setTransactions([]);
      setTransactionsLoading(false);
      return;
    }

    let cancelled = false;

    const fetchTransactions = async () => {
      setTransactionsLoading(true);

      try {
        const response = await api.get("/transactions");

        const formattedTransactions = response.data.transactions.map((tx) => {
          const incoming =
            tx.type === "DEPOSIT" || tx.type === "TRANSFER_RECEIVED";

          return {
            id: tx.id,
            createdAt: tx.createdAt,
            numericAmount: Number(tx.amount),
            name:
              tx.counterpartyName ||
              tx.description ||
              tx.type.replaceAll("_", " "),
            email: tx.counterpartyEmail || "",
            type: tx.type.replaceAll("_", " "),
            date: new Date(tx.createdAt).toLocaleString(),
            amount: `${incoming ? "+" : "-"}₹${Number(tx.amount).toFixed(2)}`,
            status: tx.status,
            icon: incoming ? "↓" : "↑",
          };
        });

        if (!cancelled) {
          setTransactions(formattedTransactions);
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Transaction fetch failed:", error);
        }
      } finally {
        if (!cancelled) {
          setTransactionsLoading(false);
        }
      }
    };

    fetchTransactions();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  // Automatically refresh wallet and transactions every 5 seconds
  useEffect(() => {
    if (!isAuthenticated) return;

    const refreshData = async () => {
      try {
        const [walletResponse, transactionResponse] = await Promise.all([
          api.get("/wallet"),
          api.get("/transactions"),
        ]);

        setBalance(Number(walletResponse.data.wallet.balance));

        const formattedTransactions = transactionResponse.data.transactions.map(
          (tx) => {
            const incoming =
              tx.type === "DEPOSIT" || tx.type === "TRANSFER_RECEIVED";

            return {
              id: tx.id,
              createdAt: tx.createdAt,
              numericAmount: Number(tx.amount),
              name:
                tx.counterpartyName ||
                tx.description ||
                tx.type.replaceAll("_", " "),
              email: tx.counterpartyEmail || "",
              type: tx.type.replaceAll("_", " "),
              date: new Date(tx.createdAt).toLocaleString(),
              amount: `${incoming ? "+" : "-"}₹${Number(tx.amount).toFixed(2)}`,
              status: tx.status,
              icon: incoming ? "↓" : "↑",
            };
          },
        );

        setTransactions(formattedTransactions);
      } catch (error) {
        console.error("Automatic refresh failed:", error);
      }
    };

    const interval = setInterval(refreshData, 5000);
    const handleFocus = () => refreshData();

    window.addEventListener("focus", handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", handleFocus);
    };
  }, [isAuthenticated]);

  // Deposit money
  const handleDeposit = async (e) => {
    e.preventDefault();

    setDepositMessage("");
    setDepositError("");

    if (
      !/^\d{1,13}(\.\d{1,2})?$/.test(depositAmount) ||
      Number(depositAmount) <= 0
    ) {
      setDepositError(
        "Enter a valid positive amount with up to 2 decimal places.",
      );
      return;
    }

    try {
      setDepositLoading(true);

      const response = await api.post("/transactions/deposit", {
        amount: depositAmount,
      });

      setBalance(Number(response.data.balance));

      const transactionResponse = await api.get("/transactions");

      const formattedTransactions = transactionResponse.data.transactions.map(
        (tx) => {
          const incoming =
            tx.type === "DEPOSIT" || tx.type === "TRANSFER_RECEIVED";

          return {
            id: tx.id,
            createdAt: tx.createdAt,
            numericAmount: Number(tx.amount),
            name:
              tx.counterpartyName ||
              tx.description ||
              tx.type.replaceAll("_", " "),
            email: tx.counterpartyEmail || "",
            type: tx.type.replaceAll("_", " "),
            date: new Date(tx.createdAt).toLocaleString(),
            amount: `${incoming ? "+" : "-"}₹${Number(tx.amount).toFixed(2)}`,
            status: tx.status,
            icon: incoming ? "↓" : "↑",
          };
        },
      );

      setTransactions(formattedTransactions);
      setDepositMessage(response.data.message || "Deposit successful!");
      setDepositAmount("");
    } catch (error) {
      setDepositError(
        error.response?.data?.message || "Deposit failed. Please try again.",
      );
    } finally {
      setDepositLoading(false);
    }
  };

  // Transfer money
  const handleTransfer = async (e) => {
    e.preventDefault();

    setTransferMessage("");
    setTransferError("");

    const normalizedEmail = receiverEmail.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setTransferError("Enter a valid receiver email address.");
      return;
    }

    if (normalizedEmail === user?.email?.toLowerCase()) {
      setTransferError("You cannot transfer money to your own account.");
      return;
    }

    if (
      !/^\d{1,13}(\.\d{1,2})?$/.test(transferAmount) ||
      Number(transferAmount) <= 0
    ) {
      setTransferError(
        "Enter a valid positive amount with up to 2 decimal places.",
      );
      return;
    }

    if (balance !== null && Number(transferAmount) > balance) {
      setTransferError("Insufficient wallet balance.");
      return;
    }

    const requestSignature = `${normalizedEmail}|${Number(
      transferAmount,
    ).toFixed(2)}`;

    if (transferRequestRef.current?.signature !== requestSignature) {
      transferRequestRef.current = {
        signature: requestSignature,
        key:
          globalThis.crypto?.randomUUID?.() ||
          `transfer-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      };
    }

    try {
      setTransferLoading(true);

      const response = await api.post(
        "/transactions/transfer",
        {
          receiverEmail: normalizedEmail,
          amount: transferAmount,
        },
        {
          headers: {
            "Idempotency-Key": transferRequestRef.current.key,
          },
        },
      );

      setTransferMessage(
        response.data.message || "Transfer completed successfully!",
      );

      setTransferAmount("");
      setReceiverEmail("");
      transferRequestRef.current = null;

      const [walletResponse, transactionResponse] = await Promise.all([
        api.get("/wallet"),
        api.get("/transactions"),
      ]);

      setBalance(Number(walletResponse.data.wallet.balance));

      const refreshedTransactions = transactionResponse.data.transactions.map(
        (tx) => {
          const incoming =
            tx.type === "DEPOSIT" || tx.type === "TRANSFER_RECEIVED";

          return {
            id: tx.id,
            createdAt: tx.createdAt,
            numericAmount: Number(tx.amount),
            name:
              tx.counterpartyName ||
              tx.description ||
              tx.type.replaceAll("_", " "),
            email: tx.counterpartyEmail || "",
            type: tx.type.replaceAll("_", " "),
            date: new Date(tx.createdAt).toLocaleString(),
            amount: `${incoming ? "+" : "-"}₹${Number(tx.amount).toFixed(2)}`,
            status: tx.status,
            icon: incoming ? "↓" : "↑",
          };
        },
      );

      setTransactions(refreshedTransactions);
    } catch (error) {
      setTransferError(
        error.response?.data?.message ||
          "Transfer could not be confirmed. If you retry the same details, the same request key will be reused.",
      );
    } finally {
      setTransferLoading(false);
    }
  };

  if (!isAuthenticated) {
    return <AuthPage onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-[#080b14] text-white">
      <Sidebar
        active={active}
        setActive={setActive}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
        user={user}
        onLogout={handleLogout}
      />

      <main className="min-h-screen lg:ml-64">
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-white/10 bg-[#080b14]/90 px-5 backdrop-blur-xl md:px-8">
          <div className="flex items-center gap-3">
            <button
              className="text-slate-400 lg:hidden"
              onClick={() => setMobileOpen(true)}
            >
              <Menu />
            </button>

            <div>
              <h2 className="text-lg font-bold">{pageTitle}</h2>
              <p className="hidden text-xs text-slate-500 sm:block">
                Welcome back! Here's your financial overview.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button className="hidden h-10 items-center gap-2 rounded-xl border border-white/10 px-3 text-sm text-slate-400 md:flex">
              <Search size={17} />
              Search
              <span className="text-xs text-slate-600">⌘ K</span>
            </button>

            {/* Notification bell */}
            <div className="relative">
              <button
                type="button"
                onClick={handleNotificationClick}
                aria-label="Notifications"
                className="relative rounded-xl border border-white/10 p-2.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <Bell size={19} />

                {unreadNotificationCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                    {unreadNotificationCount > 9
                      ? "9+"
                      : unreadNotificationCount}
                  </span>
                )}
              </button>

              {/* Credit notification dropdown */}
              {showNotifications && (
                <div className="absolute right-0 top-14 z-50 w-80 overflow-hidden rounded-2xl border border-white/10 bg-[#111827] shadow-2xl">
                  <div className="flex items-center justify-between border-b border-white/10 p-4">
                    <h3 className="font-semibold">Notifications</h3>

                    <span className="text-xs text-slate-400">
                      {unreadNotificationCount} unread
                    </span>
                  </div>

                  <div className="max-h-80 overflow-y-auto">
                    {creditNotifications.length === 0 ? (
                      <p className="p-6 text-center text-sm text-slate-500">
                        No notifications yet
                      </p>
                    ) : (
                      creditNotifications.map((tx) => (
                        <div
                          key={tx.id}
                          className="flex items-start gap-3 border-b border-white/5 p-4"
                        >
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-500/10">
                            <ArrowDownLeft
                              size={20}
                              className="text-emerald-400"
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold">
                              Money received!
                            </p>

                            <p className="mt-1 text-xs text-slate-400">
                              You received {tx.amount} from {tx.name}
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                              {tx.date}
                            </p>
                          </div>

                          {!readNotificationIds.includes(String(tx.id)) && (
                            <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-violet-500" />
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowNotifications(false)}
                    className="w-full border-t border-white/10 p-3 text-center text-xs text-violet-400 hover:bg-white/5"
                  >
                    Close notifications
                  </button>
                </div>
              )}
            </div>

            {/* Profile button and dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowProfile((previous) => !previous);
                  setShowNotifications(false);
                }}
                aria-label="Open profile"
                aria-expanded={showProfile}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-600 font-bold transition hover:bg-violet-500"
                title="View Profile"
              >
                {(user?.name || "U").charAt(0).toUpperCase()}
              </button>

              {showProfile && (
                <div className="absolute right-0 top-14 z-50 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-white/10 bg-[#111827] shadow-2xl">
                  <div className="border-b border-white/10 p-5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-violet-600 text-xl font-bold">
                        {(user?.name || "U").charAt(0).toUpperCase()}
                      </div>

                      <div className="min-w-0">
                        <h3 className="truncate font-semibold">
                          {user?.name || "User"}
                        </h3>
                        <p className="truncate text-xs text-slate-400">
                          {user?.email || "Email unavailable"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4 p-5">
                    <div>
                      <p className="text-xs text-slate-500">FULL NAME</p>
                      <p className="mt-1 text-sm font-medium">
                        {user?.name || "Not available"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">EMAIL ADDRESS</p>
                      <p className="mt-1 break-all text-sm font-medium">
                        {user?.email || "Not available"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">WALLET BALANCE</p>
                      <p className="mt-1 text-lg font-bold text-emerald-400">
                        {walletLoading
                          ? "Loading..."
                          : walletError
                            ? "Unavailable"
                            : `₹${(balance ?? 0).toFixed(2)}`}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">ACCOUNT STATUS</p>
                      <p className="mt-1 text-sm font-medium text-emerald-400">
                        Active session
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-white/10 p-3">
                    <button
                      type="button"
                      onClick={() => {
                        setShowProfile(false);
                        setActive("My Wallet");
                      }}
                      className="w-full rounded-xl px-4 py-3 text-left text-sm text-slate-300 transition hover:bg-white/5"
                    >
                      <Wallet size={17} className="mr-2 inline" />
                      My Wallet
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowProfile(false);
                        handleLogout();
                      }}
                      className="w-full rounded-xl px-4 py-3 text-left text-sm text-red-400 transition hover:bg-red-500/10"
                    >
                      <LogOut size={17} className="mr-2 inline" />
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1500px] space-y-7 p-5 md:p-8">
          {active === "Overview" && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold">Financial Overview</h1>
                  <p className="mt-1 text-sm text-slate-500">
                    Track and manage your money in one place.
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setActive("Transfer Money")}
                    className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold shadow-lg shadow-violet-950/40 hover:bg-violet-500"
                  >
                    <Send size={17} /> Send Money
                  </button>

                  <button
                    onClick={() => setActive("My Wallet")}
                    className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm hover:bg-white/10"
                  >
                    <Plus size={17} /> Add Money
                  </button>
                </div>
              </div>

              <section className="grid gap-5 xl:grid-cols-3">
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-violet-700 via-violet-600 to-indigo-700 p-6 shadow-xl shadow-violet-950/20 xl:col-span-1">
                  <div className="absolute -right-12 -top-16 h-56 w-56 rounded-full border-[35px] border-white/10" />
                  <div className="absolute -bottom-24 right-20 h-48 w-48 rounded-full bg-white/5" />

                  <div className="relative">
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-violet-100">
                        Total Wallet Balance
                      </p>

                      <button onClick={() => setShowBalance(!showBalance)}>
                        {showBalance ? <Eye size={19} /> : <EyeOff size={19} />}
                      </button>
                    </div>

                    <h2 className="mt-5 text-4xl font-bold">
                      {showBalance
                        ? walletLoading
                          ? "Loading..."
                          : walletError
                            ? "Unavailable"
                            : `₹${(balance ?? 0).toFixed(2)}`
                        : "••••••"}
                    </h2>

                    <p className="mt-2 text-sm text-violet-100/80">
                      Available balance
                    </p>

                    <div className="mt-10 flex items-end justify-between">
                      <div>
                        <p className="text-xs text-violet-100/70">
                          ACCOUNT HOLDER
                        </p>
                        <p className="mt-1 font-semibold">
                          {user?.name || "User"}
                        </p>
                      </div>

                      <CreditCard size={36} className="text-white/70" />
                    </div>
                  </div>
                </div>

                <StatCard
                  title="Total Income"
                  amount={`₹${transactions
                    .filter((tx) => tx.amount.startsWith("+"))
                    .reduce(
                      (sum, tx) =>
                        sum + Number(tx.amount.replace(/[+₹,]/g, "")),
                      0,
                    )
                    .toFixed(2)}`}
                  change="Deposits and transfers received"
                  icon={ArrowDownLeft}
                  color="bg-emerald-500/10 text-emerald-400"
                />

                <StatCard
                  title="Total Expenses"
                  amount={`₹${transactions
                    .filter((tx) => tx.amount.startsWith("-"))
                    .reduce(
                      (sum, tx) =>
                        sum + Number(tx.amount.replace(/[-₹,]/g, "")),
                      0,
                    )
                    .toFixed(2)}`}
                  change="Transfers sent"
                  icon={ArrowUpRight}
                  color="bg-rose-500/10 text-rose-400"
                />
              </section>

              <section className="grid gap-5 xl:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-[#111827] p-5 xl:col-span-2">
                  <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-semibold">Income vs Expenses</h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Your actual wallet activity for the last 7 days
                      </p>
                    </div>

                    <div className="flex items-center gap-4 text-xs">
                      <span className="flex items-center gap-2 text-slate-400">
                        <span className="h-2 w-2 rounded-full bg-violet-500" />
                        Income
                      </span>

                      <span className="flex items-center gap-2 text-slate-400">
                        <span className="h-2 w-2 rounded-full bg-cyan-400" />
                        Expenses
                      </span>
                    </div>
                  </div>

                  <div className="h-[280px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={chartData}
                        margin={{
                          top: 10,
                          right: 10,
                          left: -15,
                          bottom: 0,
                        }}
                      >
                        <defs>
                          <linearGradient
                            id="incomeGradient"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="5%"
                              stopColor="#8b5cf6"
                              stopOpacity={0.35}
                            />
                            <stop
                              offset="95%"
                              stopColor="#8b5cf6"
                              stopOpacity={0}
                            />
                          </linearGradient>

                          <linearGradient
                            id="expenseGradient"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="5%"
                              stopColor="#22d3ee"
                              stopOpacity={0.25}
                            />
                            <stop
                              offset="95%"
                              stopColor="#22d3ee"
                              stopOpacity={0}
                            />
                          </linearGradient>
                        </defs>

                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#263244"
                          vertical={false}
                        />

                        <XAxis
                          dataKey="day"
                          stroke="#64748b"
                          tickLine={false}
                          axisLine={false}
                          fontSize={12}
                        />

                        <YAxis
                          stroke="#64748b"
                          tickLine={false}
                          axisLine={false}
                          fontSize={11}
                          tickFormatter={(value) => `₹${value}`}
                        />

                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#111827",
                            border: "1px solid #334155",
                            borderRadius: "12px",
                            color: "#fff",
                          }}
                          formatter={(value, name) => [
                            `₹${Number(value).toFixed(2)}`,
                            name === "income" ? "Income" : "Expenses",
                          ]}
                        />

                        <Area
                          type="monotone"
                          dataKey="income"
                          stroke="#8b5cf6"
                          strokeWidth={3}
                          fill="url(#incomeGradient)"
                        />

                        <Area
                          type="monotone"
                          dataKey="expense"
                          stroke="#22d3ee"
                          strokeWidth={3}
                          fill="url(#expenseGradient)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Quick actions */}
                <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
                  <h3 className="font-semibold">Quick Actions</h3>

                  <p className="mt-1 text-xs text-slate-500">
                    Manage your money quickly
                  </p>

                  <div className="mt-6 space-y-3">
                    <button
                      onClick={() => setActive("Transfer Money")}
                      className="flex w-full items-center gap-4 rounded-xl border border-white/10 p-4 text-left transition hover:border-violet-500/50 hover:bg-violet-500/5"
                    >
                      <div className="rounded-xl bg-violet-500/10 p-3 text-violet-400">
                        <Send size={20} />
                      </div>

                      <div>
                        <p className="text-sm font-semibold">Send Money</p>
                        <p className="mt-1 text-xs text-slate-500">
                          Transfer to another user
                        </p>
                      </div>
                    </button>

                    <button
                      onClick={() => setActive("My Wallet")}
                      className="flex w-full items-center gap-4 rounded-xl border border-white/10 p-4 text-left transition hover:border-emerald-500/50 hover:bg-emerald-500/5"
                    >
                      <div className="rounded-xl bg-emerald-500/10 p-3 text-emerald-400">
                        <Plus size={20} />
                      </div>

                      <div>
                        <p className="text-sm font-semibold">Add Money</p>
                        <p className="mt-1 text-xs text-slate-500">
                          Deposit into your wallet
                        </p>
                      </div>
                    </button>

                    <button
                      onClick={() => setActive("Transactions")}
                      className="flex w-full items-center gap-4 rounded-xl border border-white/10 p-4 text-left transition hover:border-cyan-500/50 hover:bg-cyan-500/5"
                    >
                      <div className="rounded-xl bg-cyan-500/10 p-3 text-cyan-400">
                        <Receipt size={20} />
                      </div>

                      <div>
                        <p className="text-sm font-semibold">
                          View Transactions
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Check your payment history
                        </p>
                      </div>
                    </button>
                  </div>
                </div>
              </section>

              {/* Recent transactions */}
              <section className="rounded-2xl border border-white/10 bg-[#111827] p-5">
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold">Recent Transactions</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Your latest wallet activity
                    </p>
                  </div>

                  <button
                    onClick={() => setActive("Transactions")}
                    className="text-sm font-medium text-violet-400 hover:text-violet-300"
                  >
                    View All
                  </button>
                </div>

                <TransactionTable
                  transactions={transactions.slice(0, 5)}
                  onPayAgain={handlePayAgain}
                  onViewDetails={setSelectedTransaction}
                  loading={transactionsLoading}
                />
              </section>
            </>
          )}
          {/* My Wallet Page */}
          {active === "My Wallet" && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold">My Wallet</h1>
                <p className="mt-1 text-sm text-slate-500">
                  Manage your wallet balance and add money.
                </p>
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <div className="rounded-2xl bg-gradient-to-br from-violet-700 to-indigo-700 p-6">
                  <p className="text-sm text-violet-100">
                    Available Wallet Balance
                  </p>

                  <h2 className="mt-5 text-4xl font-bold">
                    {walletLoading
                      ? "Loading..."
                      : walletError
                        ? "Unavailable"
                        : `₹${(balance ?? 0).toFixed(2)}`}
                  </h2>

                  <p className="mt-3 text-sm text-violet-100/80">
                    Your current simulated wallet balance
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#111827] p-6">
                  <h3 className="text-lg font-semibold">Add Money</h3>

                  <p className="mt-1 text-sm text-slate-500">
                    Deposit money into your PayFlow wallet.
                  </p>

                  <form onSubmit={handleDeposit} className="mt-6 space-y-4">
                    <div>
                      <label className="mb-2 block text-sm text-slate-400">
                        Deposit Amount (₹)
                      </label>

                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={depositAmount}
                        onChange={(e) => setDepositAmount(e.target.value)}
                        placeholder="Enter amount"
                        className="w-full rounded-xl border border-white/10 bg-[#080b14] px-4 py-3 text-white outline-none transition focus:border-violet-500"
                      />
                    </div>

                    {depositError && (
                      <p className="text-sm text-red-400">{depositError}</p>
                    )}

                    {depositMessage && (
                      <p className="text-sm text-emerald-400">
                        {depositMessage}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={depositLoading}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 font-semibold transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Plus size={18} />
                      {depositLoading ? "Processing..." : "Deposit Money"}
                    </button>
                  </form>
                </div>
              </div>

              <section className="rounded-2xl border border-white/10 bg-[#111827] p-5">
                <h3 className="font-semibold">Recent Wallet Activity</h3>

                <p className="mt-1 text-xs text-slate-500">
                  Your recent deposits and transfers
                </p>

                <div className="mt-5">
                  <TransactionTable
                    transactions={transactions.slice(0, 5)}
                    onPayAgain={handlePayAgain}
                    onViewDetails={setSelectedTransaction}
                    loading={transactionsLoading}
                  />
                </div>
              </section>
            </div>
          )}

          {/* Transactions Page */}
          {active === "Transactions" && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold">Transactions</h1>

                <p className="mt-1 text-sm text-slate-500">
                  View and manage your complete transaction history.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
                  <p className="text-sm text-slate-400">Total Transactions</p>

                  <h2 className="mt-3 text-2xl font-bold">
                    {transactions.length}
                  </h2>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
                  <p className="text-sm text-slate-400">Money Received</p>

                  <h2 className="mt-3 text-2xl font-bold text-emerald-400">
                    ₹
                    {transactions
                      .filter((tx) => tx.amount.startsWith("+"))
                      .reduce(
                        (sum, tx) =>
                          sum + Number(tx.amount.replace(/[+₹,]/g, "")),
                        0,
                      )
                      .toFixed(2)}
                  </h2>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
                  <p className="text-sm text-slate-400">Money Sent</p>

                  <h2 className="mt-3 text-2xl font-bold text-rose-400">
                    ₹
                    {transactions
                      .filter((tx) => tx.amount.startsWith("-"))
                      .reduce(
                        (sum, tx) =>
                          sum + Number(tx.amount.replace(/[-₹,]/g, "")),
                        0,
                      )
                      .toFixed(2)}
                  </h2>
                </div>
              </div>

              <section className="rounded-2xl border border-white/10 bg-[#111827] p-5">
                <div className="mb-5">
                  <h3 className="font-semibold">All Transactions</h3>

                  <p className="mt-1 text-xs text-slate-500">
                    Your complete transaction history
                  </p>
                </div>

                <TransactionTable
                  transactions={transactions}
                  onPayAgain={handlePayAgain}
                  onViewDetails={setSelectedTransaction}
                  loading={transactionsLoading}
                />
              </section>
            </div>
          )}

          {/* Transfer Money Page */}
          {active === "Transfer Money" && (
            <div className="mx-auto max-w-3xl space-y-6">
              <div>
                <h1 className="text-2xl font-bold">Transfer Money</h1>

                <p className="mt-1 text-sm text-slate-500">
                  Send money securely to another PayFlow user.
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#111827] p-6 md:p-8">
                <div className="mb-7 flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold">Send Money</h3>

                    <p className="mt-1 text-sm text-slate-500">
                      Enter the recipient details below.
                    </p>
                  </div>

                  <div className="rounded-xl bg-violet-500/10 p-3 text-violet-400">
                    <Send size={23} />
                  </div>
                </div>

                <div className="mb-7 rounded-xl border border-white/10 bg-[#080b14] p-4">
                  <p className="text-xs text-slate-500">AVAILABLE BALANCE</p>

                  <h2 className="mt-2 text-2xl font-bold">
                    {walletLoading
                      ? "Loading..."
                      : walletError
                        ? "Unavailable"
                        : `₹${(balance ?? 0).toFixed(2)}`}
                  </h2>
                </div>

                <form onSubmit={handleTransfer} className="space-y-5">
                  <div>
                    <label className="mb-2 block text-sm text-slate-400">
                      Receiver Email
                    </label>

                    <input
                      type="email"
                      value={receiverEmail}
                      onChange={(e) => setReceiverEmail(e.target.value)}
                      placeholder="Enter receiver's email"
                      required
                      className="w-full rounded-xl border border-white/10 bg-[#080b14] px-4 py-3 text-white outline-none transition focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-slate-400">
                      Amount (₹)
                    </label>

                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={transferAmount}
                      onChange={(e) => setTransferAmount(e.target.value)}
                      placeholder="Enter amount to transfer"
                      required
                      className="w-full rounded-xl border border-white/10 bg-[#080b14] px-4 py-3 text-white outline-none transition focus:border-violet-500"
                    />
                  </div>

                  {transferError && (
                    <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
                      {transferError}
                    </div>
                  )}

                  {transferMessage && (
                    <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-400">
                      {transferMessage}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={transferLoading}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 font-semibold transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Send size={18} />
                    {transferLoading ? "Processing Transfer..." : "Send Money"}
                  </button>
                </form>

                <div className="mt-6 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
                  <p className="text-xs leading-relaxed text-amber-300/80">
                    Note: PayFlow is a simulated digital wallet project.
                    Transfers and deposits update the project's wallet records;
                    they do not move real bank money.
                  </p>
                </div>
              </div>
            </div>
          )}
          {/* Transaction Details Popup */}
          {selectedTransaction && (
            <div
              className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
              onClick={() => setSelectedTransaction(null)}
            >
              <div
                className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111827] p-6 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="mb-6 flex items-center justify-between">
                  <h2 className="text-lg font-bold">Transaction Details</h2>

                  <button
                    onClick={() => setSelectedTransaction(null)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
                  >
                    <X size={19} />
                  </button>
                </div>

                <div className="mb-6 flex flex-col items-center rounded-xl bg-[#080b14] p-5">
                  <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-violet-500/10 text-violet-400">
                    <Receipt size={25} />
                  </div>

                  <p className="text-sm text-slate-400">
                    {selectedTransaction.type}
                  </p>

                  <h3
                    className={`mt-2 text-3xl font-bold ${
                      selectedTransaction.amount.startsWith("+")
                        ? "text-emerald-400"
                        : "text-white"
                    }`}
                  >
                    {selectedTransaction.amount}
                  </h3>

                  <span
                    className={`mt-3 rounded-full px-3 py-1 text-xs font-medium ${
                      selectedTransaction.status === "COMPLETED"
                        ? "bg-emerald-500/10 text-emerald-400"
                        : selectedTransaction.status === "PENDING"
                          ? "bg-amber-500/10 text-amber-400"
                          : "bg-red-500/10 text-red-400"
                    }`}
                  >
                    {selectedTransaction.status}
                  </span>
                </div>

                <div className="space-y-4">
                  <div className="flex justify-between gap-4">
                    <span className="text-sm text-slate-500">
                      Transaction ID
                    </span>

                    <span className="break-all text-right text-sm font-medium">
                      {selectedTransaction.id}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-sm text-slate-500">
                      Transaction Type
                    </span>

                    <span className="text-right text-sm font-medium">
                      {selectedTransaction.type}
                    </span>
                  </div>

                  <div className="flex justify-between gap-4">
                    <span className="text-sm text-slate-500">Counterparty</span>

                    <span className="text-right text-sm font-medium">
                      {selectedTransaction.name}
                    </span>
                  </div>

                  {selectedTransaction.email && (
                    <div className="flex justify-between gap-4">
                      <span className="text-sm text-slate-500">Email</span>

                      <span className="break-all text-right text-sm font-medium">
                        {selectedTransaction.email}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between gap-4">
                    <span className="text-sm text-slate-500">
                      Date and Time
                    </span>

                    <span className="text-right text-sm font-medium">
                      {selectedTransaction.date}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedTransaction(null)}
                  className="mt-7 w-full rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold hover:bg-violet-500"
                >
                  Close
                </button>
              </div>
            </div>
          )}

          <footer className="mt-12 border-t border-white/10 py-6 text-center text-xs text-slate-600">
            © {new Date().getFullYear()} PayFlow. All rights reserved.
          </footer>
        </div>
      </main>
    </div>
  );
}

// Reusable Transaction Table Component
function TransactionTable({
  transactions,
  onPayAgain,
  onViewDetails,
  loading,
}) {
  if (loading) {
    return (
      <div className="py-10 text-center text-sm text-slate-500">
        Loading transactions...
      </div>
    );
  }

  if (!transactions || transactions.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-slate-500">
        No transactions found.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[650px] text-left">
        <thead>
          <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-slate-500">
            <th className="px-4 py-4 font-medium">Transaction</th>
            <th className="px-4 py-4 font-medium">Date</th>
            <th className="px-4 py-4 font-medium">Amount</th>
            <th className="px-4 py-4 font-medium">Status</th>
            <th className="px-4 py-4 text-right font-medium">Actions</th>
          </tr>
        </thead>

        <tbody>
          {transactions.map((tx) => (
            <tr
              key={tx.id}
              className="border-b border-white/5 transition hover:bg-white/[0.02]"
            >
              <td className="px-4 py-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      tx.amount.startsWith("+")
                        ? "bg-emerald-500/10 text-emerald-400"
                        : "bg-rose-500/10 text-rose-400"
                    }`}
                  >
                    {tx.amount.startsWith("+") ? (
                      <ArrowDownLeft size={19} />
                    ) : (
                      <ArrowUpRight size={19} />
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{tx.name}</p>

                    <p className="mt-1 text-xs text-slate-500">{tx.type}</p>
                  </div>
                </div>
              </td>

              <td className="px-4 py-4 text-sm text-slate-400">{tx.date}</td>

              <td
                className={`px-4 py-4 text-sm font-semibold ${
                  tx.amount.startsWith("+") ? "text-emerald-400" : "text-white"
                }`}
              >
                {tx.amount}
              </td>

              <td className="px-4 py-4">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    tx.status === "COMPLETED"
                      ? "bg-emerald-500/10 text-emerald-400"
                      : tx.status === "PENDING"
                        ? "bg-amber-500/10 text-amber-400"
                        : "bg-red-500/10 text-red-400"
                  }`}
                >
                  {tx.status}
                </span>
              </td>

              <td className="px-4 py-4">
                <div className="flex items-center justify-end gap-2">
                  <button
                    onClick={() => onViewDetails(tx)}
                    className="whitespace-nowrap rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 transition hover:bg-white/10"
                  >
                    View Details
                  </button>

                  {tx.type === "TRANSFER SENT" &&
                    tx.status === "COMPLETED" &&
                    tx.email && (
                      <button
                        onClick={() => onPayAgain(tx)}
                        className="whitespace-nowrap rounded-lg bg-violet-600/15 px-3 py-2 text-xs font-medium text-violet-400 transition hover:bg-violet-600/25"
                      >
                        Pay Again
                      </button>
                    )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default App;