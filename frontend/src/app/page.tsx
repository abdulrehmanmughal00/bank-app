import Link from "next/link";
import styles from "./page.module.css";

const features = [
  {
    number: "01",
    title: "Account Management",
    description:
      "Create and manage your banking account with a simple, organized experience.",
    icon: "◫",
  },
  {
    number: "02",
    title: "Secure Transfers",
    description:
      "Transfer money between accounts through a secure and reliable process.",
    icon: "⇄",
  },
  {
    number: "03",
    title: "Transaction History",
    description:
      "Keep track of your financial activity and review your transactions anytime.",
    icon: "↗",
  },
];

export default function Home() {
  return (
    <main className={styles.home}>
      {/* Hero Section */}
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <span className={styles.eyebrow}>BANKING, MADE SIMPLE</span>

          <h1>
            Your money.
            <br />
            Your control.
            <br />
            <span>Your Bankly.</span>
          </h1>

          <p className={styles.heroDescription}>
            A simpler way to manage your money. Create your account, make secure
            transfers, and stay in control of your finances.
          </p>

          <div className={styles.heroActions}>
            <Link href="/register" className={styles.primaryButton}>
              Get Started <span>→</span>
            </Link>

            <Link href="/login" className={styles.secondaryButton}>
              Login
            </Link>
          </div>

          <div className={styles.heroNote}>
            <span className={styles.statusDot} />
            Simple banking. Clear control.
          </div>
        </div>

        <div className={styles.heroVisual}>
          <div className={styles.visualGlow} />

          <div className={styles.bankCard}>
            <div className={styles.cardTop}>
              <span className={styles.cardBrand}>BANKLY</span>
              <span className={styles.cardChip}>▦</span>
            </div>

            <div className={styles.cardMiddle}>
              <span className={styles.cardLabel}>YOUR FINANCES</span>
              <span className={styles.cardTitle}>Under control.</span>
            </div>

            <div className={styles.cardBottom}>
              <span>SECURE BANKING</span>
              <span>01 / 01</span>
            </div>
          </div>

          <div className={styles.floatingBadge}>
            <span className={styles.badgeIcon}>✓</span>
            <div>
              <strong>Secure by design</strong>
              <span>Your account, protected.</span>
            </div>
          </div>

          <div className={styles.visualCaption}>
            <span>01</span>
            <span>Banking that works for you</span>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className={styles.featuresSection}>
        <div className={styles.sectionHeading}>
          <span className={styles.eyebrow}>WHAT BANKLY OFFERS</span>

          <h2>
            Everything you need.
            <br />
            <span>Nothing you don&apos;t.</span>
          </h2>

          <p>
            Manage your banking activities through one straightforward
            experience.
          </p>
        </div>

        <div className={styles.featureGrid}>
          {features.map((feature) => (
            <article className={styles.featureCard} key={feature.number}>
              <div className={styles.featureTop}>
                <span className={styles.featureNumber}>{feature.number}</span>
                <span className={styles.featureIcon}>{feature.icon}</span>
              </div>

              <h3>{feature.title}</h3>
              <p>{feature.description}</p>

              <span className={styles.featureArrow}>↗</span>
            </article>
          ))}
        </div>
      </section>

      {/* Security Section */}
      <section id="security" className={styles.securitySection}>
        <div className={styles.securityVisual}>
          <div className={styles.securityCircle}>
            <div className={styles.securityInner}>
              <span>✓</span>
            </div>
          </div>

          <div className={styles.securityLabel}>
            <span className={styles.statusDot} />
            Security comes first
          </div>
        </div>

        <div className={styles.securityContent}>
          <span className={styles.eyebrow}>YOUR TRUST MATTERS</span>

          <h2>
            Your finances deserve
            <span> careful protection.</span>
          </h2>

          <p>
            Bankly is designed with security-focused features to help protect
            your account and keep your banking activities private.
          </p>

          <ul className={styles.securityList}>
            <li>
              <span>✓</span>
              Protected account access
            </li>
            <li>
              <span>✓</span>
              Secure authentication
            </li>
            <li>
              <span>✓</span>
              Account-based access control
            </li>
          </ul>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className={styles.aboutSection}>
        <span className={styles.eyebrow}>ABOUT BANKLY</span>

        <h2>
          Banking should feel
          <span> straightforward.</span>
        </h2>

        <p>
          Bankly is a modern banking application focused on making everyday
          financial activities easier to understand and manage. From account
          creation to money transfers, the goal is simple: give users a clear
          view and better control of their banking.
        </p>

        <Link href="/register" className={styles.aboutLink}>
          Start with Bankly <span>→</span>
        </Link>
      </section>

      {/* CTA Section */}
      <section className={styles.ctaSection}>
        <div>
          <span className={styles.eyebrow}>TAKE CONTROL</span>
          <h2>Ready to get started?</h2>
          <p>Your banking experience starts here.</p>
        </div>

        <Link href="/register" className={styles.ctaButton}>
          Create Your Account <span>→</span>
        </Link>
      </section>

      {/* Footer */}
      <footer className={styles.footer}>
        <Link href="/" className={styles.footerBrand}>
          BANK<span>LY.</span>
        </Link>

        <p>Simple banking. Clear control.</p>

        <div className={styles.footerLinks}>
          <Link href="/login">Login</Link>
          <Link href="/register">Register</Link>
          <a href="#features">Features</a>
        </div>

        <span className={styles.copyright}>
          © 2026 Bankly. All rights reserved.
        </span>
      </footer>
    </main>
  );
}
