
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  Users,
  Wallet,
  ArrowDownToLine,
  ArrowUpFromLine,
  ShieldCheck,
  LogOut,
  RefreshCw,
  Landmark,
} from 'lucide-react'

import api from '../api/axios'
import { useAuth } from '../auth/useAuth'
import AdminSidebar from '../components/AdminSidebar'
import './Dashboard.css'

const currency = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(Number(value || 0))

function Dashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchStats = useCallback(async () => {
    try {
      const response = await api.get('/admin/dashboard/stats')
      setStats(response.data)
    } catch (err) {
      const detail = err.response?.data?.detail

      setError(
        typeof detail === 'string'
          ? detail
          : 'Unable to load dashboard information.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const loadStats = async () => {
      await fetchStats()
    }

    loadStats()
  }, [fetchStats])

  const handleRefresh = () => {
    setLoading(true)
    setError('')
    fetchStats()
  }

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const cards = stats
    ? [
        {
          title: 'Total Users',
          value: stats.total_users,
          icon: Users,
        },
        {
          title: 'Total Customers',
          value: stats.total_customers,
          icon: ShieldCheck,
        },
        {
          title: 'Total Accounts',
          value: stats.total_accounts,
          icon: Landmark,
        },
        {
          title: 'Active Users',
          value: stats.active_users,
          icon: Wallet,
        },
      ]
    : []

  return (
    <main className="admin-dashboard">

      {/* Shared Admin Sidebar */}
      <AdminSidebar />

      {/* Main Dashboard Content */}
      <section className="admin-main">

        <header className="admin-header">
          <div>
            <span className="admin-overline">
              F.M FINANCIAL / OVERVIEW
            </span>
            <h1>Admin Dashboard</h1>
          </div>

          <button
            className="admin-logout"
            onClick={handleLogout}
            type="button"
          >
            <LogOut size={16} />
            Logout
          </button>
        </header>

        <div className="admin-welcome">
          <div>
            <span>WELCOME BACK</span>
            <h2>{user?.full_name || 'Administrator'}</h2>
            <p>Here is your banking system overview.</p>
          </div>

          <span className="admin-role">ADMINISTRATOR</span>
        </div>

        {loading && (
          <div className="admin-message">
            Loading dashboard information...
          </div>
        )}

        {error && (
          <div className="admin-error">
            <p>{error}</p>

            <button onClick={handleRefresh} type="button">
              <RefreshCw size={15} />
              Try again
            </button>
          </div>
        )}

        {!loading && stats && (
          <>
            <div className="admin-section-heading">
              <div>
                <span>YOUR INSTITUTION</span>
                <h2>Key Statistics</h2>
              </div>

              <button
                className="admin-refresh"
                onClick={handleRefresh}
                type="button"
              >
                <RefreshCw size={15} />
                Refresh
              </button>
            </div>

            <div className="admin-stats-grid">
              {cards.map((card) => {
                const Icon = card.icon

                return (
                  <article
                    className="admin-stat-card"
                    key={card.title}
                  >
                    <div className="admin-stat-top">
                      <span>{card.title}</span>
                      <Icon size={20} />
                    </div>

                    <strong>{card.value}</strong>
                  </article>
                )
              })}
            </div>

            <div className="admin-section-heading">
              <div>
                <span>FINANCIAL ACTIVITY</span>
                <h2>Banking Summary</h2>
              </div>
            </div>

            <div className="admin-finance-grid">

              <article className="admin-finance-card">
                <div className="finance-icon deposit-icon">
                  <ArrowDownToLine size={21} />
                </div>

                <span>Total Deposits</span>
                <strong>
                  {currency(stats.total_deposits)}
                </strong>
                <small>Recorded deposits</small>
              </article>

              <article className="admin-finance-card">
                <div className="finance-icon withdrawal-icon">
                  <ArrowUpFromLine size={21} />
                </div>

                <span>Total Withdrawals</span>
                <strong>
                  {currency(stats.total_withdrawals)}
                </strong>
                <small>Recorded withdrawals</small>
              </article>

            </div>

            <div className="admin-user-summary">
              <div>
                <span>USER STATUS</span>
                <h2>Account Overview</h2>
              </div>

              <div className="admin-user-counts">

                <div>
                  <strong>{stats.active_users}</strong>
                  <span>Active users</span>
                </div>

                <div>
                  <strong>{stats.inactive_users}</strong>
                  <span>Inactive users</span>
                </div>

                <div>
                  <strong>{stats.total_admins}</strong>
                  <span>Administrators</span>
                </div>

              </div>
            </div>
          </>
        )}

      </section>
    </main>
  )
}

export default Dashboard
