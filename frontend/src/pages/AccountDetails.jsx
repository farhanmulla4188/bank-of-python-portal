
import { useCallback, useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  Landmark,
  ArrowLeft,
  RefreshCw,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
} from 'lucide-react'

import api from '../api/axios'
import { useAuth } from '../auth/useAuth'

import './AccountDetails.css'

const currency = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(Number(value || 0))

const formatDate = (value) => {
  if (!value) return 'N/A'

  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function AccountDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [account, setAccount] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchAccountDetails = useCallback(async () => {
    setIsLoading(true)
    setError('')

    try {
      const [accountResponse, transactionResponse] =
        await Promise.all([
          api.get(`/accounts/${id}`),
          api.get(`/accounts/${id}/transactions`),
        ])

      setAccount(accountResponse.data)

      const transactionData = transactionResponse.data

      setTransactions(
        Array.isArray(transactionData)
          ? transactionData
          : transactionData?.transactions || []
      )
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to load account details.'
      )
    } finally {
      setIsLoading(false)
    }
  }, [id])

  useEffect(() => {
    const loadAccountDetails = async () => {
      await fetchAccountDetails()
    }

    loadAccountDetails()
  }, [fetchAccountDetails])

  if (isLoading) {
    return (
      <main className="account-details-page">
        <p className="account-details-message">
          Loading account details...
        </p>
      </main>
    )
  }

  if (error || !account) {
    return (
      <main className="account-details-page">
        <div className="account-details-error">
          {String(error || 'Account not found.')}
        </div>

        <button
          className="account-back-button"
          onClick={() => navigate('/customer/accounts')}
        >
          <ArrowLeft size={17} />
          Back to My Accounts
        </button>
      </main>
    )
  }

  return (
    <main className="account-details-page">
      <header className="account-details-header">
        <div className="account-details-brand">
          <Landmark size={25} />
          <div>
            <h2>F.M FINANCIAL</h2>
            <span>Customer Banking</span>
          </div>
        </div>

        <div className="account-details-header-right">
          <span>{user?.full_name}</span>
        </div>
      </header>

      <section className="account-details-content">
        <div className="account-details-heading">
          <div>
            <p className="account-details-eyebrow">
              YOUR BANKING
            </p>
            <h1>Account Details</h1>
            <p>View your account information and activity.</p>
          </div>

          <button
            className="account-refresh-button"
            onClick={fetchAccountDetails}
            disabled={isLoading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>

        <button
          className="account-back-button"
          onClick={() => navigate('/customer/accounts')}
        >
          <ArrowLeft size={17} />
          Back to My Accounts
        </button>

        <section className="account-overview-card">
          <div className="account-overview-top">
            <div className="account-overview-icon">
              <Wallet size={26} />
            </div>

            <span
              className={`account-details-status ${account.status}`}
            >
              {account.status}
            </span>
          </div>

          <p className="account-details-type">
            {account.account_type} account
          </p>

          <h2>{currency(account.balance)}</h2>

          <span className="account-balance-label">
            Available Balance
          </span>
        </section>

        <section className="account-information">
          <h2>Account Information</h2>

          <div className="account-information-grid">
            <div>
              <span>Account Number</span>
              <strong>{account.account_number}</strong>
            </div>

            <div>
              <span>Account ID</span>
              <strong>{account.id}</strong>
            </div>

            <div>
              <span>Account Type</span>
              <strong className="capitalize">
                {account.account_type}
              </strong>
            </div>

            <div>
              <span>Account Status</span>
              <strong className="capitalize">
                {account.status}
              </strong>
            </div>

            <div>
              <span>Account Holder</span>
              <strong>{user?.full_name || 'Customer'}</strong>
            </div>

            <div>
              <span>Created On</span>
              <strong>{formatDate(account.created_at)}</strong>
            </div>
          </div>
        </section>

        <section className="account-transactions">
          <div className="account-transactions-heading">
            <div>
              <p className="account-details-eyebrow">
                ACCOUNT ACTIVITY
              </p>
              <h2>Transaction History</h2>
            </div>

            <span>{transactions.length} records</span>
          </div>

          {transactions.length === 0 ? (
            <p className="account-details-message">
              No transactions found for this account.
            </p>
          ) : (
            <div className="account-transactions-table-wrap">
              <table className="account-transactions-table">
                <thead>
                  <tr>
                    <th>Transaction</th>
                    <th>Description</th>
                    <th>Amount</th>
                    <th>Date</th>
                  </tr>
                </thead>

                <tbody>
                  {transactions.map((transaction) => {
                    const type = String(
                      transaction.transaction_type ||
                      transaction.type ||
                      ''
                    ).toLowerCase()

                    const isDeposit = type === 'deposit'

                    return (
                      <tr key={transaction.id}>
                        <td>
                          <div className="account-transaction-type">
                            <span className={isDeposit ? 'deposit' : 'withdrawal'}>
                              {isDeposit
                                ? <ArrowDownLeft size={17} />
                                : <ArrowUpRight size={17} />}
                            </span>
                            <strong className="capitalize">
                              {type || 'Transaction'}
                            </strong>
                          </div>
                        </td>

                        <td>
                          {transaction.description || 'Bank transaction'}
                        </td>

                        <td className={isDeposit ? 'deposit-text' : 'withdrawal-text'}>
                          {isDeposit ? '+' : '-'}
                          {currency(transaction.amount)}
                        </td>

                        <td>
                          {formatDate(
                            transaction.created_at ||
                            transaction.transaction_date
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </section>
    </main>
  )
}

export default AccountDetails
