
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeft,
  RefreshCw,
  ReceiptText,
  Download,
} from 'lucide-react'

import api from '../api/axios'
import './TransactionHistory.css'

const currency = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(Number(value || 0))

const formatDate = (value) =>
  new Date(value).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

function TransactionHistory() {
  const navigate = useNavigate()

  const [accounts, setAccounts] = useState([])
  const [selectedAccount, setSelectedAccount] = useState('')
  const [transactions, setTransactions] = useState([])
  const [filter, setFilter] = useState('all')

  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(5)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  // Fetch customer accounts
  useEffect(() => {
    const fetchAccounts = async () => {
      try {
        setLoading(true)
        setError('')

        const response = await api.get('/accounts/')
        const accountList = response.data

        setAccounts(accountList)

        const activeAccounts = accountList.filter(
          (account) => account.status === 'active'
        )

        if (activeAccounts.length > 0) {
          setSelectedAccount(String(activeAccounts[0].id))
        } else {
          setLoading(false)
        }
      } catch (err) {
        setError(
          err.response?.data?.detail ||
          'Unable to load accounts.'
        )
        setLoading(false)
      }
    }

    fetchAccounts()
  }, [])

  // Fetch transactions
  useEffect(() => {
    if (!selectedAccount) return

    const fetchTransactions = async () => {
      try {
        setLoading(true)
        setError('')

        const response = await api.get(
          `/accounts/${selectedAccount}/transactions`
        )

        setTransactions(response.data)
      } catch (err) {
        setTransactions([])
        setError(
          err.response?.data?.detail ||
          'Unable to load transaction history.'
        )
      } finally {
        setLoading(false)
      }
    }

    fetchTransactions()
  }, [selectedAccount, refreshKey])

  // Filter transactions
  const filteredTransactions = transactions.filter((transaction) => {
    if (filter === 'all') return true

    if (filter === 'credit') {
      return transaction.transaction_type === 'deposit'
    }

    if (filter === 'debit') {
      return ['withdrawal', 'transfer'].includes(
        transaction.transaction_type
      )
    }

    return true
  })

  // Pagination calculations
  const totalPages = Math.ceil(
    filteredTransactions.length / itemsPerPage
  )

  const startIndex = (currentPage - 1) * itemsPerPage

  const paginatedTransactions = filteredTransactions.slice(
    startIndex,
    startIndex + itemsPerPage
  )

  // Credit total
  const totalCredits = transactions
    .filter((item) => item.transaction_type === 'deposit')
    .reduce((total, item) => total + Number(item.amount), 0)

  // Debit total
  const totalDebits = transactions
    .filter((item) =>
      ['withdrawal', 'transfer'].includes(item.transaction_type)
    )
    .reduce((total, item) => total + Number(item.amount), 0)

  // Transaction labels
  const getTransactionLabel = (type) => {
    const labels = {
      deposit: 'Deposit',
      withdrawal: 'Withdrawal',
      transfer: 'Fund Transfer',
    }

    return labels[type] || type
  }

  // Export transactions to CSV
  const exportToCSV = () => {
    if (filteredTransactions.length === 0) return

    const headers = [
      'Transaction ID',
      'Type',
      'Description',
      'Amount (INR)',
      'Balance After (INR)',
      'Date',
    ]

    const rows = filteredTransactions.map((transaction) => [
      transaction.id,
      getTransactionLabel(transaction.transaction_type),
      transaction.description || 'No description',
      transaction.amount,
      transaction.balance_after,
      formatDate(transaction.created_at),
    ])

    const csvContent = [
      headers,
      ...rows,
    ]
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(',')
      )
      .join('\n')

    const blob = new Blob(
      ['\uFEFF' + csvContent],
      { type: 'text/csv;charset=utf-8;' }
    )

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'FM-Financial-Transactions.csv'

    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    URL.revokeObjectURL(url)
  }

  // Loading screen
  if (loading && accounts.length === 0) {
    return (
      <div className="transaction-history-loading">
        <RefreshCw className="spin" size={22} />
        <p>Loading transaction history...</p>
      </div>
    )
  }

  return (
    <div className="transaction-history-page">

      {/* Header */}
      <header className="transaction-history-header">
        <div>
          <button
            className="transaction-back-button"
            onClick={() => navigate('/customer/dashboard')}
          >
            <ArrowLeft size={17} />
            Back to Dashboard
          </button>

          <h1>Transaction History</h1>

          <p>
            View and track all your account transactions.
          </p>
        </div>

        <div className="transaction-header-actions">
          <button
            className="transaction-export-button"
            onClick={exportToCSV}
            disabled={loading || filteredTransactions.length === 0}
          >
            <Download size={17} />
            Export CSV
          </button>

          <button
            className="transaction-refresh-button"
            onClick={() => setRefreshKey((previous) => previous + 1)}
            disabled={loading || !selectedAccount}
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>
      </header>

      {/* Error */}
      {error && (
        <div className="transaction-error">
          {error}
        </div>
      )}

      {/* Summary */}
      <section className="transaction-summary">

        <article className="transaction-summary-card">
          <span>Total Transactions</span>
          <h2>{transactions.length}</h2>
          <ReceiptText size={23} />
        </article>

        <article className="transaction-summary-card credit-card">
          <span>Total Credits</span>
          <h2>{currency(totalCredits)}</h2>
          <ArrowDownLeft size={23} />
        </article>

        <article className="transaction-summary-card debit-card">
          <span>Total Debits</span>
          <h2>{currency(totalDebits)}</h2>
          <ArrowUpRight size={23} />
        </article>

      </section>

      {/* Transaction content */}
      <section className="transaction-history-content">

        {/* Toolbar */}
        <div className="transaction-toolbar">
          <div>
            <h2>All Transactions</h2>
            <p>Your account activity</p>
          </div>

          <select
            value={selectedAccount}
            onChange={(event) => {
              setSelectedAccount(event.target.value)
              setCurrentPage(1)
            }}
          >
            {accounts
              .filter((account) => account.status === 'active')
              .map((account) => (
                <option
                  key={account.id}
                  value={account.id}
                >
                  {account.account_type.toUpperCase()} - {account.account_number}
                </option>
              ))}
          </select>
        </div>

        {/* Filters */}
        <div className="transaction-filters">
          {[
            { value: 'all', label: 'All' },
            { value: 'credit', label: 'Credit' },
            { value: 'debit', label: 'Debit' },
          ].map((item) => (
            <button
              key={item.value}
              className={filter === item.value ? 'active' : ''}
              onClick={() => {
                setFilter(item.value)
                setCurrentPage(1)
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Transaction list */}
        {loading ? (
          <div className="transaction-empty">
            <RefreshCw className="spin" size={25} />
            <p>Loading transactions...</p>
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="transaction-empty">
            <ReceiptText size={35} />

            <h3>No transactions found</h3>

            <p>
              Transactions will appear here when your account is used.
            </p>
          </div>
        ) : (
          <>
            <div className="transaction-list">

              {paginatedTransactions.map((transaction) => {
                const isCredit =
                  transaction.transaction_type === 'deposit'

                return (
                  <article
                    className="transaction-item"
                    key={transaction.id}
                  >
                    <div
                      className={`transaction-icon ${
                        isCredit ? 'credit' : 'debit'
                      }`}
                    >
                      {isCredit ? (
                        <ArrowDownLeft size={21} />
                      ) : (
                        <ArrowUpRight size={21} />
                      )}
                    </div>

                    <div className="transaction-info">
                      <h3>
                        {getTransactionLabel(
                          transaction.transaction_type
                        )}
                      </h3>

                      <p>
                        {transaction.description || 'No description'}
                      </p>

                      <span>
                        {formatDate(transaction.created_at)}
                      </span>
                    </div>

                    <div className="transaction-amount">
                      <strong
                        className={
                          isCredit ? 'credit-text' : 'debit-text'
                        }
                      >
                        {isCredit ? '+' : '-'}
                        {currency(transaction.amount)}
                      </strong>

                      <span>
                        Balance: {currency(transaction.balance_after)}
                      </span>
                    </div>
                  </article>
                )
              })}

            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="transaction-pagination">

                <span>
                  Showing {startIndex + 1}–
                  {Math.min(
                    startIndex + itemsPerPage,
                    filteredTransactions.length
                  )}{' '}
                  of {filteredTransactions.length} transactions
                </span>

                <div className="pagination-buttons">

                  <button
                    disabled={currentPage === 1}
                    onClick={() =>
                      setCurrentPage((page) => page - 1)
                    }
                  >
                    Previous
                  </button>

                  <span>
                    Page {currentPage} of {totalPages}
                  </span>

                  <button
                    disabled={currentPage === totalPages}
                    onClick={() =>
                      setCurrentPage((page) => page + 1)
                    }
                  >
                    Next
                  </button>

                </div>
              </div>
            )}
          </>
        )}

      </section>
    </div>
  )
}

export default TransactionHistory
