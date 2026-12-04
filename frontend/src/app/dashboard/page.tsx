"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";
import styles from "./dashboard.module.css";

interface Account {
  _id: string;
  user: string;
  status: "Active" | "Frozen" | "Closed";
  currency: string;
  createdAt: string;
  updatedAt: string;
  balance: number | null;
}

interface DashboardData {
  userName: string;
  accounts: Account[];
}

interface TransactionUser {
  _id: string;
  name: string;
  email?: string;
}

interface TransactionAccount {
  _id: string;
  currency: string;
  user: TransactionUser | string | null;
}

interface Transaction {
  _id: string;
  fromAccount: TransactionAccount | string | null;
  toAccount: TransactionAccount | string | null;
  amount: number;
  status: "Pending" | "Completed" | "Failed" | "Reversed";
  createdAt: string;
}

type Section = "Overview" | "My Accounts" | "Transfers" | "Transactions";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const navigation: { label: Section; icon: string }[] = [
  { label: "Overview", icon: "⌂" },
  { label: "My Accounts", icon: "▤" },
  { label: "Transfers", icon: "⇄" },
  { label: "Transactions", icon: "↗" },
];

export default function DashboardPage() {
  const [activeSection, setActiveSection] = useState<Section>("Overview");
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [userName, setUserName] = useState("");
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingTransactions, setIsLoadingTransactions] = useState(true);
  const [transactionError, setTransactionError] = useState("");

  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [isTransferring, setIsTransferring] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const [pageError, setPageError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [formError, setFormError] = useState("");

  const [fromAccount, setFromAccount] = useState("");
  const [toAccount, setToAccount] = useState("");
  const [amount, setAmount] = useState("");

  // Fetch dashboard data.
  const fetchDashboardData = useCallback(async (): Promise<DashboardData> => {
    if (!API_URL) {
      throw new Error("API URL is not configured.");
    }

    const profileResponse = await axios.get(`${API_URL}/api/auth/profile`, {
      withCredentials: true,
    });

    const accountsResponse = await axios.get(
      `${API_URL}/api/account/get-all-account`,
      { withCredentials: true },
    );

    const fetchedAccounts: Omit<Account, "balance">[] =
      accountsResponse.data.accounts ?? [];

    const accountsWithBalance = await Promise.all(
      fetchedAccounts.map(async (account) => {
        try {
          const balanceResponse = await axios.get(
            `${API_URL}/api/account/get-account-balance/${account._id}`,
            { withCredentials: true },
          );

          return {
            ...account,
            balance: balanceResponse.data.balance as number,
          };
        } catch (error) {
          console.error("Balance fetch failed:", error);
          return { ...account, balance: null };
        }
      }),
    );

    return {
      userName: profileResponse.data.user?.name ?? "",
      accounts: accountsWithBalance,
    };
  }, []);

  // Fetch the logged-in user's sent and received transactions.
  const fetchTransactionHistory = useCallback(async (): Promise<
    Transaction[]
  > => {
    if (!API_URL) {
      throw new Error("API URL is not configured.");
    }

    const response = await axios.get(`${API_URL}/api/transaction/history`, {
      withCredentials: true,
    });

    return response.data.transactions ?? [];
  }, []);

  // Refresh transaction history independently from dashboard account data.
  const refreshTransactionHistory = useCallback(async () => {
    try {
      setIsLoadingTransactions(true);
      setTransactionError("");

      const fetchedTransactions = await fetchTransactionHistory();
      setTransactions(fetchedTransactions);
    } catch (error) {
      console.error("Transaction history fetch error:", error);

      if (axios.isAxiosError(error) && error.response?.status === 401) {
        setTransactionError("");
      } else if (axios.isAxiosError(error)) {
        setTransactionError(
          error.response?.data?.message ??
            "Unable to load transaction history.",
        );
      } else if (error instanceof Error) {
        setTransactionError(error.message);
      } else {
        setTransactionError("Unable to load transaction history.");
      }
    } finally {
      setIsLoadingTransactions(false);
    }
  }, [fetchTransactionHistory]);

  // Update dashboard state.
  const applyDashboardData = useCallback((data: DashboardData) => {
    setUserName(data.userName);
    setAccounts(data.accounts);

    setFromAccount((currentAccount) => {
      const currentAccountIsActive = data.accounts.some(
        (account) =>
          account._id === currentAccount && account.status === "Active",
      );

      if (currentAccount && currentAccountIsActive) {
        return currentAccount;
      }

      return (
        data.accounts.find((account) => account.status === "Active")?._id ?? ""
      );
    });
  }, []);

  // Check authentication and load dashboard.
  useEffect(() => {
    let isMounted = true;

    async function loadDashboard() {
      try {
        const data = await fetchDashboardData();

        if (!isMounted) return;

        applyDashboardData(data);
        setIsAuthenticated(true);
        setPageError("");
        await refreshTransactionHistory();
      } catch (error) {
        if (!isMounted) return;

        if (axios.isAxiosError(error) && error.response?.status === 401) {
          setIsAuthenticated(false);
          return;
        }

        console.error("Dashboard fetch error:", error);

        if (
          error instanceof Error &&
          error.message === "API URL is not configured."
        ) {
          setPageError(error.message);
        } else {
          setPageError("Unable to fetch dashboard data. Please try again.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void loadDashboard();

    return () => {
      isMounted = false;
    };
  }, [fetchDashboardData, applyDashboardData, refreshTransactionHistory]);

  // Refresh dashboard after account creation or transfer.
  async function refreshDashboardData() {
    const data = await fetchDashboardData();
    applyDashboardData(data);
  }

  const totalBalance = accounts.reduce(
    (total, account) => total + (account.balance ?? 0),
    0,
  );

  const hasAllBalances = accounts.every((account) => account.balance !== null);

  const allAccountsArePKR = accounts.every(
    (account) => account.currency === "PKR",
  );

  const formatBalance = (currency: string, balance: number) =>
    `${currency} ${balance.toLocaleString("en-PK", {
      maximumFractionDigits: 2,
    })}`;

  const avatarInitial = userName ? userName.charAt(0).toUpperCase() : "U";

  const activeAccounts = accounts.filter(
    (account) => account.status === "Active",
  );

  async function handleCreateAccount() {
    if (!API_URL) {
      setFormError("API URL is not configured.");
      return;
    }

    try {
      setIsCreatingAccount(true);
      setFormError("");
      setSuccessMessage("");

      const response = await axios.post(
        `${API_URL}/api/account/create`,
        {},
        { withCredentials: true },
      );

      await refreshDashboardData();

      setSuccessMessage(
        response.data.message ?? "Account created successfully.",
      );

      setActiveSection("My Accounts");
    } catch (error) {
      console.error("Create account error:", error);

      if (axios.isAxiosError(error)) {
        setFormError(
          error.response?.data?.message ?? "Unable to create account.",
        );
      } else {
        setFormError("Something went wrong while creating your account.");
      }
    } finally {
      setIsCreatingAccount(false);
    }
  }

  async function handleTransfer(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!API_URL) {
      setFormError("API URL is not configured.");
      return;
    }

    const numericAmount = Number(amount);

    if (!fromAccount || !toAccount || !amount) {
      setFormError("Please complete all fields.");
      return;
    }

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setFormError("Enter a valid amount greater than zero.");
      return;
    }

    if (fromAccount === toAccount) {
      setFormError("Sender and receiver accounts must be different.");
      return;
    }

    const sender = accounts.find((account) => account._id === fromAccount);

    if (!sender || sender.status !== "Active") {
      setFormError("Your sender account is not active.");
      return;
    }

    if (sender.balance !== null && sender.balance < numericAmount) {
      setFormError("Insufficient balance.");
      return;
    }

    try {
      setIsTransferring(true);
      setFormError("");
      setSuccessMessage("");

      const response = await axios.post(
        `${API_URL}/api/transaction/`,
        {
          fromAccount,
          toAccount,
          amount: numericAmount,
          idempotencyKey: crypto.randomUUID(),
        },
        { withCredentials: true },
      );

      setAmount("");
      setToAccount("");

      await refreshDashboardData();
      await refreshTransactionHistory();

      setSuccessMessage(
        response.data.message ?? "Transfer completed successfully.",
      );
    } catch (error) {
      console.error("Transfer error:", error);

      if (axios.isAxiosError(error)) {
        setFormError(
          error.response?.data?.message ?? "Unable to complete transfer.",
        );
      } else {
        setFormError("Something went wrong while processing the transfer.");
      }
    } finally {
      setIsTransferring(false);
    }
  }

  function changeSection(section: Section) {
    setActiveSection(section);
    setFormError("");
    setSuccessMessage("");
  }

  // Logout the current user and return to the home page.
  async function handleLogout() {
    if (!API_URL) {
      setPageError("API URL is not configured.");
      return;
    }

    try {
      setIsLoggingOut(true);
      setPageError("");
      setFormError("");
      setSuccessMessage("");

      await axios.post(
        `${API_URL}/api/auth/logout`,
        {},
        { withCredentials: true },
      );

      // Full navigation clears the current dashboard state.
      window.location.replace("/");
    } catch (error) {
      // The backend returns 400 when the cookie is already missing.
      // In that case, the user is already logged out, so send them home.
      if (
        axios.isAxiosError(error) &&
        [400, 401].includes(error.response?.status ?? 0)
      ) {
        window.location.replace("/");
        return;
      }

      console.error("Logout error:", error);

      if (axios.isAxiosError(error)) {
        setPageError(
          error.response?.data?.message ??
            "Unable to logout. Please try again.",
        );
      } else {
        setPageError(
          "Something went wrong while logging out. Please try again.",
        );
      }

      setIsLoggingOut(false);
    }
  }

  // Loading state while checking authentication.
  if (isLoading) {
    return (
      <main className={styles.authRequired}>
        <div className={styles.authLoading}>
          <div className={styles.authLogo}>
            BANK<span>LY.</span>
          </div>
          <p>Checking your authentication...</p>
        </div>
      </main>
    );
  }

  // Show authentication interface if user is not logged in.
  if (!isAuthenticated) {
    return (
      <main className={styles.authRequired}>
        <div className={styles.authCard}>
          <Link href="/" className={styles.authLogo}>
            BANK<span>LY.</span>
          </Link>

          <div className={styles.authIcon}>🔒</div>

          <span className={styles.authEyebrow}>BANKLY SECURE ACCESS</span>

          <h1>Login Required</h1>

          <p>
            You need to login or create an account to access your Bankly
            dashboard and manage your banking activities.
          </p>

          <div className={styles.authActions}>
            <Link href="/login" className={styles.authLoginButton}>
              Login to Your Account
              <span>→</span>
            </Link>

            <Link href="/register" className={styles.authRegisterButton}>
              Create an Account
            </Link>
          </div>

          <span className={styles.authFooter}>
            Secure banking starts with your account.
          </span>

          <Link href="/" className={styles.authBackLink}>
            ← Back to Home
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.dashboard}>
      <aside className={styles.sidebar}>
        <Link href="/" className={styles.brand}>
          BANK<span>LY.</span>
        </Link>

        <div className={styles.sidebarLabel}>MENU</div>

        <nav className={styles.navigation}>
          {navigation.map((item) => (
            <button
              type="button"
              key={item.label}
              onClick={() => changeSection(item.label)}
              className={`${styles.navItem} ${
                activeSection === item.label ? styles.navActive : ""
              }`}
            >
              <span className={styles.navIcon}>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className={styles.sidebarBottom}>
          <div className={styles.helpCard}>
            <span className={styles.helpIcon}>?</span>
            <strong>Need help?</strong>
            <p>We&apos;re here to help you with your banking experience.</p>
          </div>

          <Link href="/" className={styles.backLink}>
            ← Back to Home
          </Link>

          <button
            type="button"
            className={styles.logoutButton}
            onClick={handleLogout}
            disabled={isLoggingOut}
          >
            <span className={styles.logoutIcon} aria-hidden="true">
              ↪
            </span>
            <span>{isLoggingOut ? "Logging out..." : "Logout"}</span>
          </button>
        </div>
      </aside>

      <section className={styles.mainContent}>
        <header className={styles.topbar}>
          <div>
            <span className={styles.breadcrumb}>
              Pages / Dashboard / {activeSection}
            </span>
            <h1>{activeSection}</h1>
          </div>

          <div className={styles.topbarRight}>
            <div className={styles.userAvatar}>{avatarInitial}</div>
            <div className={styles.userInfo}>
              <strong>{userName || "Loading..."}</strong>
              <span>My Account</span>
            </div>
          </div>
        </header>

        <div className={styles.content}>
          {pageError && <div className={styles.errorState}>{pageError}</div>}

          {successMessage && (
            <div className={styles.successState}>{successMessage}</div>
          )}

          {formError && <div className={styles.errorState}>{formError}</div>}

          {activeSection === "Overview" && (
            <>
              <section className={styles.welcomeSection}>
                <div>
                  <span className={styles.eyebrow}>YOUR BANKING SPACE</span>
                  <h2>Welcome{userName ? `, ${userName}` : ""}.</h2>
                  <p>
                    Manage your accounts and keep track of your money from one
                    place.
                  </p>
                </div>
                <div className={styles.welcomeDecoration}>B.</div>
              </section>

              <section className={styles.overviewGrid}>
                <article className={styles.overviewCard}>
                  <div className={styles.cardHeader}>
                    <span className={styles.cardIcon}>▤</span>
                    <span className={styles.cardLabel}>TOTAL ACCOUNTS</span>
                  </div>
                  <strong className={styles.cardValue}>
                    {accounts.length}
                  </strong>
                  <span className={styles.cardDescription}>
                    Your banking accounts
                  </span>
                </article>

                <article className={styles.overviewCard}>
                  <div className={styles.cardHeader}>
                    <span className={styles.cardIcon}>◉</span>
                    <span className={styles.cardLabel}>TOTAL BALANCE</span>
                  </div>
                  <strong className={styles.cardValue}>
                    {accounts.length === 0
                      ? "PKR 0"
                      : hasAllBalances && allAccountsArePKR
                        ? formatBalance("PKR", totalBalance)
                        : "Unavailable"}
                  </strong>
                  <span className={styles.cardDescription}>
                    Across your PKR accounts
                  </span>
                </article>

                <article className={styles.overviewCard}>
                  <div className={styles.cardHeader}>
                    <span className={styles.cardIcon}>↗</span>
                    <span className={styles.cardLabel}>TRANSACTIONS</span>
                  </div>
                  <strong className={styles.cardValue}>
                    {transactions.length}
                  </strong>
                  <span className={styles.cardDescription}>
                    Your sent and received transactions
                  </span>
                </article>
              </section>

              <AccountSection
                accounts={accounts}
                onCreateAccount={handleCreateAccount}
                isCreatingAccount={isCreatingAccount}
                formatBalance={formatBalance}
              />
            </>
          )}

          {activeSection === "My Accounts" && (
            <section className={styles.accountSection}>
              <div className={styles.sectionHeader}>
                <div>
                  <h3>My Accounts</h3>
                  <p>View your account balances and status.</p>
                </div>
                <span className={styles.accountCount}>
                  {accounts.length}{" "}
                  {accounts.length === 1 ? "Account" : "Accounts"}
                </span>
              </div>

              <AccountList accounts={accounts} formatBalance={formatBalance} />

              <button
                type="button"
                className={styles.createButton}
                onClick={handleCreateAccount}
                disabled={isCreatingAccount}
              >
                {isCreatingAccount ? "Creating..." : "Create Bank Account"}
                <span>→</span>
              </button>
            </section>
          )}

          {activeSection === "Transfers" && (
            <section className={styles.formSection}>
              <div className={styles.sectionHeader}>
                <div>
                  <h3>Transfer Money</h3>
                  <p>Send money from your account to another Bankly account.</p>
                </div>
              </div>

              {activeAccounts.length === 0 ? (
                <div className={styles.emptyState}>
                  <h3>No active account available</h3>
                  <p>You need an active account before making a transfer.</p>
                </div>
              ) : (
                <form className={styles.transferForm} onSubmit={handleTransfer}>
                  <label className={styles.fieldLabel}>
                    From account
                    <select
                      value={fromAccount}
                      onChange={(event) => setFromAccount(event.target.value)}
                      required
                    >
                      <option value="">Select sender account</option>
                      {activeAccounts.map((account) => (
                        <option key={account._id} value={account._id}>
                          {account.currency} — {account._id}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className={styles.fieldLabel}>
                    Receiver account ID
                    <input
                      type="text"
                      value={toAccount}
                      onChange={(event) => setToAccount(event.target.value)}
                      placeholder="Enter receiver account ID"
                      required
                    />
                  </label>

                  <label className={styles.fieldLabel}>
                    Amount
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={amount}
                      onChange={(event) => setAmount(event.target.value)}
                      placeholder="Enter amount"
                      required
                    />
                  </label>

                  <button
                    type="submit"
                    className={styles.primaryButton}
                    disabled={isTransferring}
                  >
                    {isTransferring ? "Processing..." : "Transfer Money"}
                    <span>→</span>
                  </button>
                </form>
              )}
            </section>
          )}

          {activeSection === "Transactions" && (
            <section className={styles.accountSection}>
              <div className={styles.sectionHeader}>
                <div>
                  <h3>Transaction History</h3>
                  <p>View money sent from and received into your accounts.</p>
                </div>

                <button
                  type="button"
                  className={styles.historyRefreshButton}
                  onClick={refreshTransactionHistory}
                  disabled={isLoadingTransactions}
                >
                  {isLoadingTransactions ? "Refreshing..." : "Refresh"}
                </button>
              </div>

              {transactionError && (
                <div className={styles.transactionError}>
                  {transactionError}
                </div>
              )}

              {isLoadingTransactions ? (
                <div className={styles.emptyState}>
                  <h3>Loading transactions...</h3>
                  <p>Your transaction history is being fetched.</p>
                </div>
              ) : transactions.length === 0 ? (
                <div className={styles.emptyState}>
                  <div className={styles.emptyIcon}>↗</div>
                  <h3>No transactions yet</h3>
                  <p>Your sent and received transactions will appear here.</p>
                </div>
              ) : (
                <div className={styles.transactionList}>
                  {transactions.map((transaction) => {
                    const fromAccountId = getTransactionAccountId(
                      transaction.fromAccount,
                    );
                    const toAccountId = getTransactionAccountId(
                      transaction.toAccount,
                    );

                    const isSent = accounts.some(
                      (account) => account._id === fromAccountId,
                    );

                    const senderName = getTransactionOwnerName(
                      transaction.fromAccount,
                    );
                    const receiverName = getTransactionOwnerName(
                      transaction.toAccount,
                    );

                    const currency = getTransactionCurrency(
                      transaction.fromAccount,
                      transaction.toAccount,
                    );

                    return (
                      <article
                        className={styles.transactionCard}
                        key={transaction._id}
                      >
                        <div className={styles.transactionCardHeader}>
                          <div className={styles.transactionHeading}>
                            <span
                              className={`${styles.transactionDirection} ${
                                isSent
                                  ? styles.sentDirection
                                  : styles.receivedDirection
                              }`}
                            >
                              {isSent ? "↑ Sent" : "↓ Received"}
                            </span>

                            <strong>
                              {isSent
                                ? `To ${receiverName}`
                                : `From ${senderName}`}
                            </strong>
                          </div>

                          <strong
                            className={`${styles.transactionAmount} ${
                              isSent ? styles.sentAmount : styles.receivedAmount
                            }`}
                          >
                            {isSent ? "−" : "+"}
                            {formatBalance(currency, transaction.amount)}
                          </strong>
                        </div>

                        <div className={styles.transactionParties}>
                          <div>
                            <span>From</span>
                            <strong>{senderName}</strong>
                            <small>
                              {fromAccountId || "Account unavailable"}
                            </small>
                          </div>

                          <div>
                            <span>To</span>
                            <strong>{receiverName}</strong>
                            <small>
                              {toAccountId || "Account unavailable"}
                            </small>
                          </div>
                        </div>

                        <div className={styles.transactionCardFooter}>
                          <span
                            className={`${styles.transactionStatus} ${getTransactionStatusClass(
                              transaction.status,
                            )}`}
                          >
                            {transaction.status}
                          </span>

                          <time dateTime={transaction.createdAt}>
                            {new Date(transaction.createdAt).toLocaleString(
                              "en-GB",
                              {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              },
                            )}
                          </time>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          <footer className={styles.dashboardFooter}>
            <span>© 2026 Bankly. All rights reserved.</span>
            <span>Simple banking. Clear control.</span>
          </footer>
        </div>
      </section>
    </main>
  );
}

function getTransactionAccountId(
  account: TransactionAccount | string | null,
): string {
  if (!account) return "";
  return typeof account === "string" ? account : account._id;
}

function getTransactionOwnerName(
  account: TransactionAccount | string | null,
): string {
  if (!account || typeof account === "string") {
    return "Unknown user";
  }

  if (!account.user || typeof account.user === "string") {
    return "Unknown user";
  }

  return account.user.name || "Unknown user";
}

function getTransactionCurrency(
  fromAccount: TransactionAccount | string | null,
  toAccount: TransactionAccount | string | null,
): string {
  if (fromAccount && typeof fromAccount !== "string") {
    return fromAccount.currency || "PKR";
  }

  if (toAccount && typeof toAccount !== "string") {
    return toAccount.currency || "PKR";
  }

  return "PKR";
}

function getTransactionStatusClass(status: Transaction["status"]): string {
  switch (status) {
    case "Completed":
      return styles.statusCompleted;
    case "Pending":
      return styles.statusPending;
    case "Failed":
      return styles.statusFailed;
    case "Reversed":
      return styles.statusReversed;
    default:
      return "";
  }
}

function AccountSection({
  accounts,
  onCreateAccount,
  isCreatingAccount,
  formatBalance,
}: {
  accounts: Account[];
  onCreateAccount: () => void;
  isCreatingAccount: boolean;
  formatBalance: (currency: string, balance: number) => string;
}) {
  return (
    <section className={styles.accountSection}>
      <div className={styles.sectionHeader}>
        <div>
          <h3>Your Accounts</h3>
          <p>Your banking accounts appear here.</p>
        </div>
        <span className={styles.accountCount}>
          {accounts.length} {accounts.length === 1 ? "Account" : "Accounts"}
        </span>
      </div>

      {accounts.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>
            <span>▤</span>
            <i>+</i>
          </div>
          <h3>No bank account yet</h3>
          <p>
            Create your first account to start managing your money with Bankly.
          </p>
          <button
            type="button"
            className={styles.createButton}
            onClick={onCreateAccount}
            disabled={isCreatingAccount}
          >
            {isCreatingAccount ? "Creating..." : "Create Bank Account"}
            <span>→</span>
          </button>
        </div>
      ) : (
        <AccountList accounts={accounts} formatBalance={formatBalance} />
      )}
    </section>
  );
}

function AccountList({
  accounts,
  formatBalance,
}: {
  accounts: Account[];
  formatBalance: (currency: string, balance: number) => string;
}) {
  if (accounts.length === 0) {
    return (
      <div className={styles.emptyState}>
        <div className={styles.emptyIcon}>▤</div>
        <h3>No accounts found</h3>
        <p>Create an account to get started.</p>
      </div>
    );
  }

  return (
    <div className={styles.accountList}>
      {accounts.map((account) => (
        <article className={styles.accountCard} key={account._id}>
          <div className={styles.accountCardTop}>
            <span className={styles.accountCardIcon}>▤</span>
            <span
              className={`${styles.accountStatus} ${
                account.status === "Active" ? styles.activeStatus : ""
              }`}
            >
              {account.status}
            </span>
          </div>

          <h4>{account.currency} Account</h4>

          <strong className={styles.accountBalance}>
            {account.balance === null
              ? "Balance unavailable"
              : formatBalance(account.currency, account.balance)}
          </strong>

          <p className={styles.accountId}>Account ID: {account._id}</p>

          <span className={styles.accountDate}>
            Created: {new Date(account.createdAt).toLocaleDateString("en-GB")}
          </span>
        </article>
      ))}
    </div>
  );
}
