
import { useEffect, useState } from 'react'
import {
  Landmark,
  ArrowLeftRight,
  Send,
} from 'lucide-react'

import { useAuth } from '../auth/useAuth'
import api from '../api/axios'

import './FundTransfer.css'

const currency = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(Number(value || 0))

function FundTransfer() {
  const { user } = useAuth()

  const [accounts, setAccounts] = useState([])
  const [fromAccount, setFromAccount] = useState('')
  const [toAccount, setToAccount] = useState('')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    const fetchAccounts = async () => {
      try {
        const response = await api.get('/accounts/')
        const data = Array.isArray(response.data)
          ? response.data
          : []

        setAccounts(data)

        const activeAccount = data.find(
          (account) => account.status === 'active'
        )

        if (activeAccount) {
          setFromAccount(activeAccount.account_number)
        }
      } catch (err) {
        setError(
          err.response?.data?.detail ||
          'Unable to load your accounts.'
        )
      } finally {
        setIsLoading(false)
      }
    }

    fetchAccounts()
  }, [])

  const handleTransfer = async (event) => {
    event.preventDefault()

    setError('')
    setSuccess('')

    if (!fromAccount || !toAccount || !amount || !description.trim()) {
      setError('Please fill in all fields.')
      return
    }

    if (fromAccount === toAccount) {
      setError('You cannot transfer to your own account.')
      return
    }

    if (Number(amount) <= 0 || !Number.isFinite(Number(amount))) {
      setError('Please enter a valid transfer amount.')
      return
    }

    const confirmed = window.confirm(
      `Transfer ${currency(amount)} to account ${toAccount}?`
    )

    if (!confirmed) return

    try {
      await api.post('/transfers/', {
        from_account_number: fromAccount,
        to_account_number: toAccount.trim(),
        amount: Number(amount),
        description: description.trim(),
      })

      setSuccess('Fund transfer completed successfully!')
      setToAccount('')
      setAmount('')
      setDescription('')
    } catch (err) {
      const detail = err.response?.data?.detail

      setError(
        typeof detail === 'string'
          ? detail
          : 'Transfer failed. Please try again.'
      )
    }
  }

  if (isLoading) {
    return <main className="fund-transfer-page">Loading accounts...</main>
  }

  return (
    <main className="fund-transfer-page">
      <header className="fund-transfer-header">
        <div className="fund-transfer-brand">
          <Landmark size={25} />
          <div>
            <h2>F.M FINANCIAL</h2>
            <span>Customer Banking</span>
          </div>
        </div>

        <span>{user?.full_name}</span>
      </header>

      <section className="fund-transfer-content">
        <div className="fund-transfer-heading">
          <div>
            <p className="fund-transfer-eyebrow">YOUR BANKING</p>
            <h1>Fund Transfer</h1>
            <p>Transfer money securely to another bank account.</p>
          </div>
        </div>

        <section className="fund-transfer-card">
          <div className="fund-transfer-card-heading">
            <ArrowLeftRight size={23} />
            <div>
              <h2>Transfer Details</h2>
              <p>Enter the recipient and payment information.</p>
            </div>
          </div>

          {error && (
            <div className="fund-transfer-error">{String(error)}</div>
          )}

          {success && (
            <div className="fund-transfer-success">{success}</div>
          )}

          <form onSubmit={handleTransfer}>
            <label htmlFor="fromAccount">From Account</label>
            <select
              id="fromAccount"
              value={fromAccount}
              onChange={(event) => setFromAccount(event.target.value)}
              required
            >
              <option value="">Select your account</option>
              {accounts
                .filter((account) => account.status === 'active')
                .map((account) => (
                  <option
                    key={account.id}
                    value={account.account_number}
                  >
                    {account.account_number} — {currency(account.balance)}
                  </option>
                ))}
            </select>

            <label htmlFor="toAccount">Beneficiary Account Number</label>
            <input
              id="toAccount"
              type="text"
              inputMode="numeric"
              placeholder="Enter recipient account number"
              value={toAccount}
              onChange={(event) => setToAccount(event.target.value)}
              required
            />

            <label htmlFor="amount">Transfer Amount (INR)</label>
            <input
              id="amount"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="Enter amount"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              required
            />

            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              placeholder="Example: Personal Payment"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
              required
            />

            <button
              type="submit"
              disabled={!accounts.some(
                (account) =>
                  account.account_number === fromAccount &&
                  account.status === 'active'
              )}
            >
              <Send size={17} />
              Confirm Transfer
            </button>
          </form>
        </section>
      </section>
    </main>
  )
}

export default FundTransfer
