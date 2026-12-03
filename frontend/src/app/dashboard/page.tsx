"use client";

import { useEffect, useState } from "react";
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

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const navigation = [
  { label: "Overview", icon: "⌂", active: true },
  { label: "My Accounts", icon: "▤", active: false },
  { label: "Transfers", icon: "⇄", active: false },
  { label: "Transactions", icon: "↗", active: false },
];

export default function DashboardPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [userName, setUserName] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchDashboardData() {
      try {
        setIsLoading(true);
        setError("");

        // Fetch logged-in user profile
        try {
          const profileResponse = await axios.get(
            `${API_URL}/api/auth/profile`,
            { withCredentials: true },
          );

          setUserName(profileResponse.data.user.name);
        } catch (profileError) {
          console.error("Fetch profile error:", profileError);
        }

        // Fetch all accounts
        const response = await axios.get(
          `${API_URL}/api/account/get-all-account`,
          { withCredentials: true },
        );

        const fetchedAccounts = response.data.accounts ?? [];

        // Fetch balance for each account
        const accountsWithBalance = await Promise.all(
          fetchedAccounts.map(async (account: Omit<Account, "balance">) => {
            try {
              const balanceResponse = await axios.get(
                `${API_URL}/api/account/get-account-balance/${account._id}`,
                { withCredentials: true },
              );

              return {
                ...account,
                balance: balanceResponse.data.balance,
              };
            } catch (balanceError) {
              console.error(
                `Balance fetch failed for account ${account._id}:`,
                balanceError,
              );

              return {
                ...account,
                balance: null,
              };
            }
          }),
        );

        setAccounts(accountsWithBalance);
      } catch (error) {
        console.error("Fetch dashboard data error:", error);
        setError("Unable to fetch your accounts. Please try again.");
      } finally {
        setIsLoading(false);
      }
    }

    fetchDashboardData();
  }, []);

  const hasAllBalances = accounts.every((account) => account.balance !== null);

  const totalBalance = accounts.reduce(
    (total, account) => total + (account.balance ?? 0),
    0,
  );

  const formatBalance = (currency: string, balance: number) =>
    `${currency} ${balance.toLocaleString("en-PK")}`;

  const avatarInitial = userName ? userName.charAt(0).toUpperCase() : "U";

  return (
    <main className={styles.dashboard}>
      <aside className={styles.sidebar}>
        <Link href="/" className={styles.brand}>
          BANK<span>LY.</span>
        </Link>

        <div className={styles.sidebarLabel}>MENU</div>

        <nav className={styles.navigation}>
          {navigation.map((item) => (
            <div
              key={item.label}
              className={`${styles.navItem} ${
                item.active ? styles.navActive : ""
              }`}
            >
              <span className={styles.navIcon}>{item.icon}</span>
              <span>{item.label}</span>
            </div>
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
        </div>
      </aside>

      <section className={styles.mainContent}>
        <header className={styles.topbar}>
          <div>
            <span className={styles.breadcrumb}>Pages / Dashboard</span>
            <h1>Overview</h1>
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

          {isLoading ? (
            <div className={styles.loadingState}>Loading your accounts...</div>
          ) : error ? (
            <div className={styles.errorState}>{error}</div>
          ) : (
            <>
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
                      : hasAllBalances &&
                          accounts.every(
                            (account) => account.currency === "PKR",
                          )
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

                  <strong className={styles.cardValue}>—</strong>

                  <span className={styles.cardDescription}>
                    Your recent activity
                  </span>
                </article>
              </section>

              <section className={styles.accountSection}>
                <div className={styles.sectionHeader}>
                  <div>
                    <h3>Your Accounts</h3>
                    <p>Your banking accounts appear here.</p>
                  </div>

                  <span className={styles.accountCount}>
                    {accounts.length}{" "}
                    {accounts.length === 1 ? "Account" : "Accounts"}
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
                      Create your first account to start managing your money
                      with Bankly.
                    </p>

                    <button className={styles.createButton} disabled>
                      Create Bank Account <span>→</span>
                    </button>

                    <span className={styles.emptyNote}>
                      Account creation will be available here.
                    </span>
                  </div>
                ) : (
                  <div className={styles.accountList}>
                    {accounts.map((account) => (
                      <article className={styles.accountCard} key={account._id}>
                        <div className={styles.accountCardTop}>
                          <span className={styles.accountCardIcon}>▤</span>

                          <span
                            className={`${styles.accountStatus} ${
                              account.status === "Active"
                                ? styles.activeStatus
                                : ""
                            }`}
                          >
                            {account.status}
                          </span>
                        </div>

                        <h4>{account.currency} Account</h4>

                        <strong className={styles.cardValue}>
                          {account.balance === null
                            ? "Balance unavailable"
                            : formatBalance(account.currency, account.balance)}
                        </strong>

                        <p className={styles.accountId}>
                          Account ID: {account._id}
                        </p>

                        <span className={styles.accountDate}>
                          Created:{" "}
                          {new Date(account.createdAt).toLocaleDateString(
                            "en-GB",
                          )}
                        </span>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </>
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
