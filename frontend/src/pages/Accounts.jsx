
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Search,
  Landmark,
  RefreshCw,
  Lock,
  LockOpen,
} from 'lucide-react'

import api from '../api/axios'
import AdminSidebar from '../components/AdminSidebar'
import './Accounts.css'

const currency = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(Number(value || 0))

function Accounts() {
  const [accounts, setAccounts] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatingId, setUpdatingId] = useState(null)

  const fetchAccounts = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const response = await api.get('/admin/accounts')
      setAccounts(Array.isArray(response.data) ? response.data : [])
    } catch (err) {
      const detail = err.response?.data?.detail

      setError(
        typeof detail === 'string'
          ? detail
          : 'Unable to load accounts.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const loadAccounts = async () => {
      await fetchAccounts()
    }

    loadAccounts()
  }, [fetchAccounts])

  const filteredAccounts = useMemo(() => {
    return accounts.filter((account) => {
      const searchText = search.toLowerCase()

      const matchesSearch =
        String(account.account_number || '')
          .toLowerCase()
          .includes(searchText) ||
        String(account.user_id || '').includes(searchText)

      const matchesStatus =
        statusFilter === 'all' ||
        account.status === statusFilter

      const matchesType =
        typeFilter === 'all' ||
        account.account_type === typeFilter

      return matchesSearch && matchesStatus && matchesType
    })
  }, [accounts, search, statusFilter, typeFilter])

  const handleStatusChange = async (account) => {
    const isBlocked = account.status === 'blocked'
    const action = isBlocked ? 'unblock' : 'block'

    const confirmed = window.confirm(
      `Are you sure you want to ${action} account ending in ${String(
        account.account_number
      ).slice(-4)}?`
    )

    if (!confirmed) return

    setUpdatingId(account.id)
    setError('')

    try {
      await api.patch(
        `/admin/accounts/${account.id}/${action}`
      )

      await fetchAccounts()
    } catch (err) {
      const detail = err.response?.data?.detail

      setError(
        typeof detail === 'string'
          ? detail
          : `Unable to ${action} this account.`
      )
    } finally {
      setUpdatingId(null)
    }
  }

  const activeCount = accounts.filter(
    (account) => account.status === 'active'
  ).length

  const blockedCount = accounts.filter(
    (account) => account.status === 'blocked'
  ).length

  const totalBalance = accounts.reduce(
    (total, account) => total + Number(account.balance || 0),
    0
  )

  const formatDate = (date) => {
    if (!date) return '—'

    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  }

  return (
    <main className="accounts-page">
      <AdminSidebar />

      <section className="accounts-main">
        <div className="accounts-heading">
          <div>
            <span className="accounts-eyebrow">
              ADMINISTRATION
            </span>
            <h1>Account Management</h1>
            <p>Monitor and manage registered bank accounts.</p>
          </div>

          <button
            className="accounts-refresh"
            onClick={fetchAccounts}
            disabled={loading}
            type="button"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        <section className="accounts-summary">
          <article className="accounts-summary-card">
            <Landmark size={21} />
            <div>
              <span>Total Accounts</span>
              <strong>{accounts.length}</strong>
            </div>
          </article>

          <article className="accounts-summary-card">
            <LockOpen size={21} />
            <div>
              <span>Active Accounts</span>
              <strong>{activeCount}</strong>
            </div>
          </article>

          <article className="accounts-summary-card">
            <Lock size={21} />
            <div>
              <span>Blocked Accounts</span>
              <strong>{blockedCount}</strong>
            </div>
          </article>

          <article className="accounts-summary-card">
            <Landmark size={21} />
            <div>
              <span>Total Account Balance</span>
              <strong>{currency(totalBalance)}</strong>
            </div>
          </article>
        </section>

        <section className="accounts-table-panel">
          <div className="accounts-table-heading">
            <div>
              <h2>Registered Accounts</h2>
              <p>{filteredAccounts.length} accounts found</p>
            </div>
          </div>

          <div className="accounts-filters">
            <div className="accounts-search">
              <Search size={17} />
              <input
                type="search"
                placeholder="Search account number or user ID..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
            >
              <option value="all">All Account Types</option>
              <option value="savings">Savings</option>
              <option value="current">Current</option>
            </select>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="blocked">Blocked</option>
            </select>
          </div>

          {error && (
            <div className="accounts-error">{error}</div>
          )}

          {loading ? (
            <div className="accounts-message">
              Loading accounts...
            </div>
          ) : filteredAccounts.length === 0 ? (
            <div className="accounts-message">
              No accounts found.
            </div>
          ) : (
            <div className="accounts-table-wrapper">
              <table className="accounts-table">
                <thead>
                  <tr>
                    <th>Account ID</th>
                    <th>Account Number</th>
                    <th>User ID</th>
                    <th>Type</th>
                    <th>Balance</th>
                    <th>Created</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredAccounts.map((account) => (
                    <tr key={account.id}>
                      <td>#{account.id}</td>

                      <td className="accounts-number">
                        {account.account_number}
                      </td>

                      <td>#{account.user_id}</td>

                      <td>
                        <span className="accounts-type">
                          {account.account_type}
                        </span>
                      </td>

                      <td className="accounts-balance">
                        {currency(account.balance)}
                      </td>

                      <td>{formatDate(account.created_at)}</td>

                      <td>
                        <span
                          className={`accounts-status ${account.status}`}
                        >
                          {account.status}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className={`accounts-action ${
                            account.status === 'blocked'
                              ? 'unblock'
                              : 'block'
                          }`}
                          onClick={() => handleStatusChange(account)}
                          disabled={updatingId === account.id}
                        >
                          {updatingId === account.id
                            ? 'Updating...'
                            : account.status === 'blocked'
                              ? 'Unblock'
                              : 'Block'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </section>
    </main>
  )
}

export default Accounts
