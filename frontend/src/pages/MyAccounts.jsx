
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Landmark,
  RefreshCw,
  Wallet,
} from 'lucide-react'

import { useAuth } from '../auth/useAuth'
import api from '../api/axios'

import './MyAccounts.css'

const currency = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(Number(value || 0))

const formatDate = (value) => {
  if (!value) return 'N/A'

  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

function MyAccounts() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [accounts, setAccounts] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchAccounts = useCallback(async () => {
    try {
      const response = await api.get('/accounts/')
      setAccounts(response.data)
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to load your accounts.'
      )
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    const loadAccounts = async () => {
      await fetchAccounts()
    }

    loadAccounts()
  }, [fetchAccounts])

  const handleRefresh = () => {
    setIsLoading(true)
    setError('')
    fetchAccounts()
  }

  const totalBalance = accounts.reduce(
    (total, account) => total + Number(account.balance || 0),
    0
  )

  return (
    <main className="my-accounts-page">
      <header className="my-accounts-header">
        <div className="my-accounts-brand">
          <Landmark size={25} />
          <div>
            <h2>F.M FINANCIAL</h2>
            <span>Customer Banking</span>
          </div>
        </div>

        <div className="my-accounts-header-right">
          <span>{user?.full_name}</span>
          <button onClick={logout}>Logout</button>
        </div>
      </header>

      <section className="my-accounts-content">
        <div className="my-accounts-heading">
          <div>
            <p className="my-accounts-eyebrow">YOUR MONEY</p>
            <h1>My Accounts</h1>
            <p>View and manage your bank accounts.</p>
          </div>

          <button
            className="my-accounts-refresh"
            onClick={handleRefresh}
            disabled={isLoading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="my-accounts-error">
            {String(error)}
          </div>
        )}

        <section className="my-accounts-summary">
          <div>
            <Wallet size={25} />
            <p>Total Available Balance</p>
            <h2>
              {isLoading ? 'Loading...' : currency(totalBalance)}
            </h2>
          </div>

          <div>
            <Landmark size={25} />
            <p>Total Accounts</p>
            <h2>{isLoading ? '...' : accounts.length}</h2>
          </div>
        </section>

        <section className="my-accounts-list-section">
          <h2>All Bank Accounts</h2>

          {isLoading ? (
            <p className="my-accounts-message">
              Loading your accounts...
            </p>
          ) : accounts.length === 0 ? (
            <p className="my-accounts-message">
              No bank accounts found.
            </p>
          ) : (
            <div className="my-accounts-grid">
              {accounts.map((account) => (
               <article
  className="my-account-card"
  key={account.id}
  onClick={() => navigate(`/customer/accounts/${account.id}`)}
  role="button"
  tabIndex={0}
  onKeyDown={(event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      navigate(`/customer/accounts/${account.id}`)
    }
  }}
>
                  <div className="my-account-card-top">
                    <div className="my-account-icon">
                      <Landmark size={24} />
                    </div>

                    <span
                      className={`my-account-status ${account.status}`}
                    >
                      {account.status}
                    </span>
                  </div>

                  <p className="my-account-type">
                    {account.account_type} account
                  </p>

                  <h3>{currency(account.balance)}</h3>

                  <div className="my-account-number">
                    <span>ACCOUNT NUMBER</span>
                    <strong>{account.account_number}</strong>
                  </div>

                  <div className="my-account-details">
                    <div>
                      <span>Account ID</span>
                      <strong>{account.id}</strong>
                    </div>

                    <div>
                      <span>Created On</span>
                      <strong>{formatDate(account.created_at)}</strong>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </section>
    </main>
  )
}

export default MyAccounts
