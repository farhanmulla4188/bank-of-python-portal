
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Search,
  RefreshCw,
  ArrowDownToLine,
  ArrowUpFromLine,
  Receipt,
  Download,
} from 'lucide-react'

import api from '../api/axios'
import AdminSidebar from '../components/AdminSidebar'
import './Transactions.css'

const currency = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(Number(value || 0))

function Transactions() {
  const [transactions, setTransactions] = useState([])
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize] = useState(10)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  const fetchTransactions = useCallback(async (pageNumber) => {
    try {
      const response = await api.get('/admin/transactions', {
        params: {
          page: pageNumber,
          page_size: pageSize,
        },
      })

      setTransactions(response.data.items || [])
      setTotal(response.data.total || 0)
      setPage(response.data.page || pageNumber)
      setTotalPages(response.data.total_pages || 1)
    } catch (err) {
      const detail = err.response?.data?.detail

      setError(
        Array.isArray(detail)
          ? detail.map((item) => item.msg).join(', ')
          : typeof detail === 'string'
            ? detail
            : 'Unable to load transactions.'
      )
    } finally {
      setLoading(false)
    }
  }, [pageSize])

  const handleFetchTransactions = (pageNumber) => {
    setLoading(true)
    setError('')
    fetchTransactions(pageNumber)
  }

  const handleExport = async () => {
    setError('')

    try {
      const response = await api.get('/admin/transactions/export', {
        responseType: 'blob',
      })

      const url = window.URL.createObjectURL(
        new Blob([response.data], { type: 'text/csv' })
      )

      const link = document.createElement('a')
      link.href = url
      link.download = 'fm-financial-transactions.csv'

      document.body.appendChild(link)
      link.click()
      link.remove()

      window.URL.revokeObjectURL(url)
    } catch {
      setError('Unable to export transactions.')
    }
  }

  useEffect(() => {
    const loadTransactions = async () => {
      await fetchTransactions(1)
    }

    loadTransactions()
  }, [fetchTransactions])

  const filteredTransactions = useMemo(() => {
    return transactions.filter((transaction) => {
      const searchText = search.toLowerCase()

      const matchesSearch =
        String(transaction.id).includes(searchText) ||
        String(transaction.account_id).includes(searchText) ||
        String(transaction.description || '')
          .toLowerCase()
          .includes(searchText)

      const matchesType =
        typeFilter === 'all' ||
        transaction.transaction_type === typeFilter

      return matchesSearch && matchesType
    })
  }, [transactions, search, typeFilter])

  const deposits = transactions.filter(
    (t) => t.transaction_type === 'deposit'
  ).length

  const withdrawals = transactions.filter(
    (t) => t.transaction_type === 'withdrawal'
  ).length

  const formatDate = (date) =>
    date ? new Date(date).toLocaleString('en-IN') : '—'

  return (
    <main className="transactions-page">
      <AdminSidebar />

      <section className="transactions-main">
        <header className="transactions-heading">
          <div>
            <span className="transactions-eyebrow">
              F.M FINANCIAL / ADMINISTRATION
            </span>
            <h1>Transaction Management</h1>
            <p>Monitor and review customer transactions.</p>
          </div>

          <div className="transactions-actions">
            <button
              className="transactions-export"
              onClick={handleExport}
              type="button"
            >
              <Download size={16} />
              Export CSV
            </button>

            <button
              className="transactions-refresh"
              onClick={() => handleFetchTransactions(page)}
              disabled={loading}
              type="button"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>
        </header>

        <section className="transactions-summary">
          <article className="transaction-stat">
            <span>Total Transactions</span>
            <strong>{total}</strong>
          </article>

          <article className="transaction-stat">
            <span>Deposits on This Page</span>
            <strong>{deposits}</strong>
          </article>

          <article className="transaction-stat">
            <span>Withdrawals on This Page</span>
            <strong>{withdrawals}</strong>
          </article>
        </section>

        <section className="transactions-panel">
          <div className="transactions-toolbar">
            <div className="transactions-search">
              <Search size={17} />
              <input
                type="text"
                placeholder="Search transaction, account or description..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="all">All Transactions</option>
              <option value="deposit">Deposits</option>
              <option value="withdrawal">Withdrawals</option>
            </select>
          </div>

          {error && (
            <div className="transactions-error">{error}</div>
          )}

          {loading ? (
            <p className="transactions-message">
              Loading transactions...
            </p>
          ) : (
            <div className="transactions-table-wrap">
              <table className="transactions-table">
                <thead>
                  <tr>
                    <th>Transaction ID</th>
                    <th>Account ID</th>
                    <th>Type</th>
                    <th>Description</th>
                    <th>Amount</th>
                    <th>Balance After</th>
                    <th>Date</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredTransactions.map((transaction) => {
                    const isDeposit =
                      transaction.transaction_type === 'deposit'

                    return (
                      <tr key={transaction.id}>
                        <td>#{transaction.id}</td>
                        <td>{transaction.account_id}</td>

                        <td>
                          <span
                            className={`transaction-type ${
                              isDeposit ? 'deposit' : 'withdrawal'
                            }`}
                          >
                            {isDeposit ? (
                              <ArrowDownToLine size={14} />
                            ) : (
                              <ArrowUpFromLine size={14} />
                            )}
                            {transaction.transaction_type}
                          </span>
                        </td>

                        <td>{transaction.description || '—'}</td>

                        <td className="transaction-amount">
                          {currency(transaction.amount)}
                        </td>

                        <td>{currency(transaction.balance_after)}</td>

                        <td>{formatDate(transaction.created_at)}</td>
                      </tr>
                    )
                  })}

                  {filteredTransactions.length === 0 && (
                    <tr>
                      <td colSpan="7" className="transactions-empty">
                        <Receipt size={24} />
                        No transactions found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          <div className="transactions-footer">
            <span>
              Showing {transactions.length} records on this page
              of {total} total transactions
            </span>

            <div className="transactions-pagination">
              <button
                type="button"
                onClick={() => handleFetchTransactions(page - 1)}
                disabled={page <= 1 || loading}
              >
                Previous
              </button>

              <span>
                Page {page} of {totalPages}
              </span>

              <button
                type="button"
                onClick={() => handleFetchTransactions(page + 1)}
                disabled={page >= totalPages || loading}
              >
                Next
              </button>
            </div>
          </div>
        </section>
      </section>
    </main>
  )
}

export default Transactions
