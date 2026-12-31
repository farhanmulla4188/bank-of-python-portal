
import { lazy, Suspense, useState } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  Navigate,
} from 'react-router-dom'

import { AuthProvider } from './auth/AuthContext'
import { useAuth } from './auth/useAuth'

import {
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  Landmark,
  Wallet,
  ArrowLeftRight,
  FileText,
  Menu,
  X,
  LockKeyhole,
  BadgeCheck,
  Headset,
  ChevronRight,
} from 'lucide-react'

import heroImg from './assets/hero.png'
import './App.css'

// ==========================================
// LAZY LOADED PAGE COMPONENTS
// ==========================================

const Dashboard = lazy(() => import('./pages/Dashboard'))
const Users = lazy(() => import('./pages/Users'))
const Accounts = lazy(() => import('./pages/Accounts'))
const Transactions = lazy(() => import('./pages/Transactions'))

const CustomerDashboard = lazy(
  () => import('./pages/CustomerDashboard')
)

const MyAccounts = lazy(() => import('./pages/MyAccounts'))
const AccountDetails = lazy(() => import('./pages/AccountDetails'))
const FundTransfer = lazy(() => import('./pages/FundTransfer'))

const TransactionHistory = lazy(
  () => import('./pages/TransactionHistory')
)

const CustomerProfile = lazy(
  () => import('./pages/CustomerProfile')
)

const Login = lazy(() => import('./pages/Login'))

// ==========================================
// LANDING PAGE DATA
// ==========================================

const services = [
  {
    icon: Landmark,
    number: '01',
    title: 'Bank Accounts',
    description:
      'A clear view of your banking relationships and account information.',
  },
  {
    icon: ArrowLeftRight,
    number: '02',
    title: 'Money Transfers',
    description:
      'A straightforward experience for managing your money transfers.',
  },
  {
    icon: Wallet,
    number: '03',
    title: 'Deposits & Withdrawals',
    description:
      'Manage deposits and withdrawals through a simple banking experience.',
  },
  {
    icon: FileText,
    number: '04',
    title: 'Account Statements',
    description:
      'Keep your account activity and transaction records organised.',
  },
]

const principles = [
  {
    icon: ShieldCheck,
    title: 'Security First',
    description:
      'A banking experience designed with security and responsible access in mind.',
  },
  {
    icon: BadgeCheck,
    title: 'Built for Precision',
    description:
      'Clear information and carefully considered financial workflows.',
  },
  {
    icon: Headset,
    title: 'Customer Focus',
    description:
      'A considered experience that puts clarity and usability first.',
  },
]

// ==========================================
// LANDING PAGE
// ==========================================

function App() {
  const [menuOpen, setMenuOpen] = useState(false)

  const closeMenu = () => setMenuOpen(false)

  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#home" onClick={closeMenu}>
          <span className="brand-mark">FM</span>

          <span className="brand-copy">
            <strong>F.M FINANCIAL</strong>
            <small>BUILT ON TRUST</small>
          </span>
        </a>

        <button
          className="mobile-menu-button"
          type="button"
          aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X size={23} /> : <Menu size={23} />}
        </button>

        <nav className={`main-nav ${menuOpen ? 'is-open' : ''}`}>
          <a href="#home" onClick={closeMenu}>Home</a>
          <a href="#about" onClick={closeMenu}>About</a>
          <a href="#services" onClick={closeMenu}>Services</a>
          <a href="#security" onClick={closeMenu}>Our Approach</a>
          <a href="#contact" onClick={closeMenu}>Contact</a>
        </nav>

        <div className="header-actions">
          <Link
            className="button button-outline button-small"
            to="/login"
          >
            Login <ArrowUpRight size={15} />
          </Link>

          <Link
            className="button button-solid button-small"
            to="/login"
          >
            Get Started <ArrowRight size={15} />
          </Link>
        </div>
      </header>

      {/* HERO */}

      <section className="hero-section" id="home">
        <div className="hero-content">
          <span className="eyebrow">
            <span className="eyebrow-line" />
            A MORE CONSIDERED BANKING EXPERIENCE
          </span>

          <h1>
            Banking with
            <br />
            <em>purpose.</em>
            Built on trust.
          </h1>

          <p className="hero-description">
            Experience a thoughtful approach to modern banking,
            where clarity, precision and a timeless sense of trust
            come together.
          </p>

          <div className="hero-actions">
            <a
              className="button button-outline button-large"
              href="#services"
            >
              Explore Our Services <ArrowRight size={17} />
            </a>

            <a className="text-link" href="#about">
              Discover F.M Financial <ArrowUpRight size={16} />
            </a>
          </div>

          <div className="hero-note">
            <LockKeyhole size={16} />
            <span>
              A banking experience designed around responsibility.
            </span>
          </div>
        </div>

        <div className="hero-visual">
          <img
            src={heroImg}
            alt="Architectural inspiration for F.M Financial"
            className="hero-image"
          />

          <div className="hero-image-overlay" />

          <div className="hero-image-caption">
            <span>F.M FINANCIAL</span>
            <span>EST. IN PRINCIPLE</span>
          </div>

          <div className="hero-crest">
            <span>FM</span>
            <small>FINANCIAL</small>
          </div>
        </div>

        <div className="hero-bottom">
          <span>01 — A NEW PERSPECTIVE ON BANKING</span>

          <a href="#about" aria-label="Scroll to about section">
            SCROLL TO DISCOVER <ChevronRight size={15} />
          </a>
        </div>
      </section>

      {/* ABOUT */}

      <section className="intro-section" id="about">
        <div className="section-kicker">
          THE F.M FINANCIAL PHILOSOPHY
        </div>

        <div className="intro-content">
          <h2>
            Tradition in values.
            <br />
            <em>Modernity in experience.</em>
          </h2>

          <div className="intro-description">
            <p>
              We believe banking should feel considered, understandable
              and dependable. F.M Financial brings a heritage-inspired
              identity together with a modern digital experience.
            </p>

            <a className="dark-text-link" href="#security">
              Discover our approach <ArrowUpRight size={16} />
            </a>
          </div>
        </div>

        <div className="intro-rule" />
      </section>

      {/* SERVICES */}

      <section className="services-section" id="services">
        <div className="section-heading">
          <div>
            <span className="section-kicker">WHAT WE OFFER</span>
            <h2>Banking, made <em>clear.</em></h2>
          </div>

          <p>
            Explore the essential banking services planned for
            the F.M Financial digital experience.
          </p>
        </div>

        <div className="services-grid">
          {services.map((service) => {
            const Icon = service.icon

            return (
              <article
                className="service-card"
                key={service.number}
              >
                <div className="service-card-top">
                  <span>{service.number}</span>
                  <Icon size={25} strokeWidth={1.5} />
                </div>

                <div>
                  <h3>{service.title}</h3>
                  <p>{service.description}</p>
                </div>

                <a
                  href="#customer-access"
                  aria-label={`Explore ${service.title}`}
                >
                  <ArrowUpRight size={19} />
                </a>
              </article>
            )
          })}
        </div>
      </section>

      {/* SECURITY */}

      <section className="security-section" id="security">
        <div className="security-copy">
          <span className="section-kicker light-kicker">
            OUR COMMITMENT
          </span>

          <h2>
            Confidence begins
            <br />
            with <em>clarity.</em>
          </h2>

          <p>
            A considered banking experience is about more than appearance.
            It is about clear information, responsible access and
            thoughtful financial workflows.
          </p>

          <a
            className="button button-light-outline"
            href="#contact"
          >
            Our Philosophy <ArrowRight size={17} />
          </a>
        </div>

        <div className="principles-list">
          {principles.map((principle, index) => {
            const Icon = principle.icon

            return (
              <article
                className="principle-item"
                key={principle.title}
              >
                <div className="principle-icon">
                  <Icon size={23} strokeWidth={1.5} />
                </div>

                <div>
                  <span>0{index + 1}</span>
                  <h3>{principle.title}</h3>
                  <p>{principle.description}</p>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      {/* BRAND STATEMENT */}

      <section className="statement-section">
        <span className="section-kicker">
          THE F.M FINANCIAL PROMISE
        </span>

        <h2>
          Built on Trust.
          <br />
          <em>Engineered for Precision.</em>
        </h2>

        <p>
          A timeless philosophy for a changing financial world.
        </p>
      </section>

      {/* CUSTOMER ACCESS */}

      <section className="access-section" id="customer-access">
        <div>
          <span className="section-kicker">
            YOUR FINANCIAL EXPERIENCE
          </span>

          <h2>
            Your banking journey starts <em>here.</em>
          </h2>

          <p>
            The customer portal is the next stage of our development.
            We are building a clear and convenient digital banking experience.
          </p>
        </div>

        <Link
          className="button button-outline button-large"
          to="/login"
        >
          Access Your Account <ArrowUpRight size={17} />
        </Link>
      </section>

      {/* FOOTER */}

      <footer className="site-footer" id="contact">
        <div className="footer-main">
          <a className="brand footer-brand" href="#home">
            <span className="brand-mark">FM</span>

            <span className="brand-copy">
              <strong>F.M FINANCIAL</strong>
              <small>BUILT ON TRUST</small>
            </span>
          </a>

          <p className="footer-tagline">
            Built on Trust.
            <br />
            Engineered for Precision.
          </p>

          <div className="footer-links">
            <div>
              <h4>EXPLORE</h4>
              <a href="#about">About Us</a>
              <a href="#services">Services</a>
              <a href="#security">Our Approach</a>
            </div>

            <div>
              <h4>INFORMATION</h4>
              <a href="#contact">Contact</a>
              <a href="#customer-access">Customer Access</a>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} F.M Financial. All rights reserved.
          </span>

          <span>
            BUILT ON TRUST. ENGINEERED FOR PRECISION.
          </span>
        </div>
      </footer>
    </main>
  )
}

// ==========================================
// LOADING FALLBACK
// ==========================================

function PageLoading() {
  return (
    <div className="auth-loading">
      Loading...
    </div>
  )
}

// ==========================================
// ROUTE PROTECTION
// ==========================================

function AppRoutes() {
  const { user, isAuthenticated, isLoading } = useAuth()

  if (isLoading) {
    return <PageLoading />
  }

  const isAdmin = user?.role === 'admin'

  const dashboardPath = isAdmin
    ? '/dashboard'
    : '/customer/dashboard'

  const adminRedirect = isAuthenticated
    ? dashboardPath
    : '/login'

  const customerRedirect = isAuthenticated
    ? dashboardPath
    : '/login'

  return (
    <Suspense fallback={<PageLoading />}>
      <Routes>

        {/* PUBLIC ROUTES */}

        <Route path="/" element={<App />} />

        <Route
          path="/login"
          element={
            isAuthenticated
              ? <Navigate to={dashboardPath} replace />
              : <Login />
          }
        />

        {/* ADMIN ROUTES */}

        <Route
          path="/dashboard"
          element={
            isAuthenticated && isAdmin
              ? <Dashboard />
              : <Navigate to={adminRedirect} replace />
          }
        />

        <Route
          path="/admin/users"
          element={
            isAuthenticated && isAdmin
              ? <Users />
              : <Navigate to={adminRedirect} replace />
          }
        />

        <Route
          path="/admin/accounts"
          element={
            isAuthenticated && isAdmin
              ? <Accounts />
              : <Navigate to={adminRedirect} replace />
          }
        />

        <Route
          path="/admin/transactions"
          element={
            isAuthenticated && isAdmin
              ? <Transactions />
              : <Navigate to={adminRedirect} replace />
          }
        />

        {/* CUSTOMER ROUTES */}

        <Route
          path="/customer/dashboard"
          element={
            isAuthenticated && !isAdmin
              ? <CustomerDashboard />
              : <Navigate to={customerRedirect} replace />
          }
        />

        <Route
          path="/customer/accounts"
          element={
            isAuthenticated && !isAdmin
              ? <MyAccounts />
              : <Navigate to={customerRedirect} replace />
          }
        />

        <Route
          path="/customer/accounts/:id"
          element={
            isAuthenticated && !isAdmin
              ? <AccountDetails />
              : <Navigate to={customerRedirect} replace />
          }
        />

        <Route
          path="/customer/transfer"
          element={
            isAuthenticated && !isAdmin
              ? <FundTransfer />
              : <Navigate to={customerRedirect} replace />
          }
        />

        <Route
          path="/customer/transactions"
          element={
            isAuthenticated && !isAdmin
              ? <TransactionHistory />
              : <Navigate to={customerRedirect} replace />
          }
        />

        <Route
          path="/customer/profile"
          element={
            isAuthenticated && !isAdmin
              ? <CustomerProfile />
              : <Navigate to={customerRedirect} replace />
          }
        />

        {/* FALLBACK ROUTE */}

        <Route
          path="*"
          element={
            <Navigate
              to={isAuthenticated ? dashboardPath : '/'}
              replace
            />
          }
        />

      </Routes>
    </Suspense>
  )
}

// ==========================================
// ROOT APPLICATION
// ==========================================

function RootApp() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default RootApp
