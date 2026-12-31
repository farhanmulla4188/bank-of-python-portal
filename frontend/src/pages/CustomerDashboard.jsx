
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  Wallet,
  CreditCard,
  ArrowUpRight,
  ArrowDownLeft,
  RefreshCw,
  UserRound,
  Landmark,
  ArrowLeftRight,
  ReceiptText,
  ShieldCheck,
  Lock,
  CalendarDays,
  Clock,
  Settings,
} from 'lucide-react'

import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'

import { useAuth } from '../auth/useAuth'
import api from '../api/axios'
import './CustomerDashboard.css'

// ==========================================
// CURRENCY FORMAT
// ==========================================

const currency = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(Number(value || 0))

function formatDate(dateValue) {
  if (!dateValue) return 'Not available'

  const date = new Date(dateValue)

  if (Number.isNaN(date.getTime())) {
    return 'Not available'
  }

  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// ==========================================
// GET CURRENT MONTH USING INDIA TIMEZONE
// ==========================================

function getCurrentMonthRange() {
  const now = new Date()

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(now)

  const year = parts.find((part) => part.type === 'year').value
  const month = parts.find((part) => part.type === 'month').value

  const lastDay = new Date(
    Date.UTC(Number(year), Number(month), 0)
  ).getUTCDate()

  const label = new Intl.DateTimeFormat('en-IN', {
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(now)

  return {
    startDate: `${year}-${month}-01`,
    endDate: `${year}-${month}-${String(lastDay).padStart(2, '0')}`,
    label,
  }
}

// ==========================================
// GET LAST SIX MONTHS DATE RANGE
// ==========================================

function getSixMonthRange() {
  const now = new Date()

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(now)

  const year = Number(
    parts.find((part) => part.type === 'year').value
  )

  const month = Number(
    parts.find((part) => part.type === 'month').value
  )

  const oldestMonth = new Date(
    Date.UTC(year, month - 6, 1)
  )

  const currentMonth = new Date(
    Date.UTC(year, month - 1, 1)
  )

  const lastDay = new Date(
    Date.UTC(
      currentMonth.getUTCFullYear(),
      currentMonth.getUTCMonth() + 1,
      0
    )
  ).getUTCDate()

  const startDate = [
    oldestMonth.getUTCFullYear(),
    String(oldestMonth.getUTCMonth() + 1).padStart(2, '0'),
    '01',
  ].join('-')

  const endDate = [
    currentMonth.getUTCFullYear(),
    String(currentMonth.getUTCMonth() + 1).padStart(2, '0'),
    String(lastDay).padStart(2, '0'),
  ].join('-')

  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(
      Date.UTC(year, month - 6 + index, 1)
    )

    const monthYear = date.getUTCFullYear()
    const monthNumber = date.getUTCMonth() + 1

    return {
      key: `${monthYear}-${String(monthNumber).padStart(2, '0')}`,
      month: date.toLocaleString('en-IN', {
        month: 'short',
        timeZone: 'UTC',
      }),
      deposits: 0,
      withdrawals: 0,
      netCashFlow: 0,
    }
  })

  return {
    startDate,
    endDate,
    months,
  }
}

// ==========================================
// GET TRANSACTION MONTH IN INDIA TIMEZONE
// ==========================================

function getIndiaMonthKey(dateValue) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(new Date(dateValue))

  const year = parts.find((part) => part.type === 'year').value
  const month = parts.find((part) => part.type === 'month').value

  return `${year}-${month}`
}

// ==========================================
// FETCH ALL TRANSACTIONS WITH PAGINATION
// ==========================================

async function fetchAllMonthlyTransactions(
  accountId,
  startDate,
  endDate
) {
  const pageSize = 100

  let skip = 0
  let allTransactions = []

  while (true) {
    const response = await api.get(
      `/accounts/${accountId}/transactions`,
      {
        params: {
          skip,
          limit: pageSize,
          start_date: startDate,
          end_date: endDate,
        },
      }
    )

    const page = response.data

    allTransactions = [...allTransactions, ...page]

    if (page.length < pageSize) {
      break
    }

    skip += pageSize
  }

  return allTransactions
}

// ==========================================
// FORMAT CHART AXIS VALUES
// ==========================================

function formatChartAxis(value) {
  const amount = Number(value || 0)

  if (Math.abs(amount) >= 100000) {
    return `₹${(amount / 100000).toFixed(1)}L`
  }

  if (Math.abs(amount) >= 1000) {
    return `₹${(amount / 1000).toFixed(1)}k`
  }

  return `₹${amount}`
}

// ==========================================
// CUSTOM CHART TOOLTIP
// ==========================================

function CashFlowTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) {
    return null
  }

  return (
    <div className="customer-chart-tooltip">
      <strong>{label}</strong>

      {payload.map((item) => (
        <div
          className="customer-chart-tooltip-row"
          key={item.dataKey}
        >
          <span style={{ color: item.color }}>
            {item.name}
          </span>

          <strong>
            {currency(item.value)}
          </strong>
        </div>
      ))}
    </div>
  )
}

// ==========================================
// CUSTOMER DASHBOARD
// ==========================================

function CustomerDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [accounts, setAccounts] = useState([])
  const [profile, setProfile] = useState(null)
  const [recentTransactions, setRecentTransactions] = useState([])

  const [monthlySummary, setMonthlySummary] = useState({
    deposits: 0,
    withdrawals: 0,
    netCashFlow: 0,
  })

  const [monthlyError, setMonthlyError] = useState('')
  const [monthlyLabel, setMonthlyLabel] = useState('')

  const [cashFlowData, setCashFlowData] = useState([])
  const [cashFlowError, setCashFlowError] = useState('')

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const totalBalance = accounts.reduce(
    (total, account) =>
      total + Number(account.balance || 0),
    0
  )

  // ==========================================
  // FETCH DASHBOARD DATA
  // ==========================================

  const fetchDashboardData = useCallback(async () => {
    try {
      const [accountsResponse, profileResponse] =
        await Promise.all([
          api.get('/accounts/'),
          api.get('/auth/me'),
        ])

      const customerAccounts = accountsResponse.data

      setAccounts(customerAccounts)
      setProfile(profileResponse.data)

      // ======================================
      // FETCH RECENT TRANSACTIONS
      // ======================================

      const transactionResponses = await Promise.allSettled(
        customerAccounts.map((account) =>
          api.get(
            `/accounts/${account.id}/transactions`,
            {
              params: {
                skip: 0,
                limit: 5,
              },
            }
          )
        )
      )

      const allTransactions = transactionResponses
        .filter((result) => result.status === 'fulfilled')
        .flatMap((result) => result.value.data)

      allTransactions.sort(
        (a, b) =>
          new Date(b.created_at).getTime() -
          new Date(a.created_at).getTime()
      )

      setRecentTransactions(allTransactions.slice(0, 5))

      // ======================================
      // MONTHLY FINANCIAL SUMMARY
      // ======================================

      const {
        startDate,
        endDate,
        label,
      } = getCurrentMonthRange()

      setMonthlyLabel(label)

      const monthlyResponses = await Promise.allSettled(
        customerAccounts.map((account) =>
          fetchAllMonthlyTransactions(
            account.id,
            startDate,
            endDate
          )
        )
      )

      const failedMonthlyRequests = monthlyResponses.filter(
        (result) => result.status === 'rejected'
      )

      const monthlyTransactions = monthlyResponses
        .filter((result) => result.status === 'fulfilled')
        .flatMap((result) => result.value)

      const monthlyDeposits = monthlyTransactions
        .filter(
          (transaction) =>
            transaction.transaction_type === 'deposit'
        )
        .reduce(
          (total, transaction) =>
            total + Number(transaction.amount || 0),
          0
        )

      const monthlyWithdrawals = monthlyTransactions
        .filter(
          (transaction) =>
            transaction.transaction_type === 'withdrawal'
        )
        .reduce(
          (total, transaction) =>
            total + Number(transaction.amount || 0),
          0
        )

      setMonthlySummary({
        deposits: monthlyDeposits,
        withdrawals: monthlyWithdrawals,
        netCashFlow: monthlyDeposits - monthlyWithdrawals,
      })

      if (failedMonthlyRequests.length > 0) {
        setMonthlyError(
          'Some account transactions could not be loaded. Monthly totals may be incomplete.'
        )
      }

      // ======================================
      // SIX-MONTH CASH FLOW CHART
      // ======================================

      const sixMonthRange = getSixMonthRange()

      const sixMonthResponses = await Promise.allSettled(
        customerAccounts.map((account) =>
          fetchAllMonthlyTransactions(
            account.id,
            sixMonthRange.startDate,
            sixMonthRange.endDate
          )
        )
      )

      const failedChartRequests = sixMonthResponses.filter(
        (result) => result.status === 'rejected'
      )

      const sixMonthTransactions = sixMonthResponses
        .filter((result) => result.status === 'fulfilled')
        .flatMap((result) => result.value)

      const monthlyChartData = sixMonthRange.months.map(
        (month) => ({ ...month })
      )

      const monthMap = new Map(
        monthlyChartData.map((month) => [
          month.key,
          month,
        ])
      )

      sixMonthTransactions.forEach((transaction) => {
        const monthKey = getIndiaMonthKey(
          transaction.created_at
        )

        const monthData = monthMap.get(monthKey)

        if (!monthData) return

        const amount = Number(transaction.amount || 0)

        if (transaction.transaction_type === 'deposit') {
          monthData.deposits += amount
        } else if (
          transaction.transaction_type === 'withdrawal'
        ) {
          monthData.withdrawals += amount
        }
      })

      monthlyChartData.forEach((month) => {
        month.netCashFlow =
          month.deposits - month.withdrawals
      })

      setCashFlowData(monthlyChartData)

      if (failedChartRequests.length > 0) {
        setCashFlowError(
          'Some account transactions could not be loaded. Chart figures may be incomplete.'
        )
      }

    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to load your dashboard information.'
      )
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    const loadDashboardData = async () => {
      await fetchDashboardData()
    }

    loadDashboardData()
  }, [fetchDashboardData])

  const handleRefresh = () => {
    setIsLoading(true)
    setError('')
    setMonthlyError('')
    setCashFlowError('')
    setMonthlySummary({
      deposits: 0,
      withdrawals: 0,
      netCashFlow: 0,
    })
    setCashFlowData([])
    fetchDashboardData()
  }

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <main className="customer-dashboard">

      {/* HEADER */}

      <header className="customer-header">

        <div className="customer-brand">
          <Landmark size={25} />

          <div>
            <h2>F.M FINANCIAL</h2>
            <span>Customer Banking</span>
          </div>
        </div>

        <div className="customer-header-right">
          <span>{user?.full_name}</span>

          <button
            className="customer-logout"
            onClick={logout}
          >
            Logout
          </button>
        </div>

      </header>

      <section className="customer-content">

        {/* WELCOME SECTION */}

        <div className="customer-welcome">

          <div>
            <p className="customer-eyebrow">
              CUSTOMER OVERVIEW
            </p>

            <h1>
              Welcome back, {user?.full_name?.split(' ')[0]}.
            </h1>

            <p>
              Here is an overview of your banking relationship.
            </p>
          </div>

          <button
            className="customer-refresh"
            onClick={handleRefresh}
            disabled={isLoading}
          >
            <RefreshCw
              size={17}
              className={isLoading ? 'spin' : ''}
            />
            Refresh
          </button>

        </div>

        {error && (
          <div className="customer-error">
            {String(error)}
          </div>
        )}

        {/* DASHBOARD STATISTICS */}

        <section className="customer-stats">

          <article className="customer-stat-card balance-card">

            <div className="customer-stat-icon">
              <Wallet size={23} />
            </div>

            <p>Total Balance</p>

            <h2>
              {isLoading ? 'Loading...' : currency(totalBalance)}
            </h2>

            <span>Across all your accounts</span>

          </article>

          <article className="customer-stat-card">

            <div className="customer-stat-icon">
              <CreditCard size={23} />
            </div>

            <p>Total Accounts</p>

            <h2>
              {isLoading ? '...' : accounts.length}
            </h2>

            <span>Your registered bank accounts</span>

          </article>

          <article className="customer-stat-card">

            <div className="customer-stat-icon">
              <UserRound size={23} />
            </div>

            <p>Account Holder</p>

            <h2 className="customer-holder-name">
              {user?.full_name || 'Customer'}
            </h2>

            <span>Verified customer profile</span>

          </article>

        </section>

        {/* MY ACCOUNTS */}

        <section className="customer-section">

          <div className="customer-section-heading">
            <div>
              <p className="customer-eyebrow">YOUR MONEY</p>
              <h2>My Accounts</h2>
            </div>
          </div>

          {isLoading ? (
            <p className="customer-message">
              Loading accounts...
            </p>
          ) : accounts.length === 0 ? (
            <p className="customer-message">
              No bank accounts found.
            </p>
          ) : (
            <div className="customer-account-grid">

              {accounts.map((account) => (

                <article
                  className="customer-account-card"
                  key={account.id}
                >

                  <div className="customer-account-top">

                    <div className="customer-account-icon">
                      <Landmark size={22} />
                    </div>

                    <span
                      className={`customer-status ${account.status}`}
                    >
                      {account.status}
                    </span>

                  </div>

                  <p className="customer-account-type">
                    {account.account_type} account
                  </p>

                  <h3>{currency(account.balance)}</h3>

                  <div className="customer-account-number">
                    <span>ACCOUNT NUMBER</span>
                    <strong>{account.account_number}</strong>
                  </div>

                </article>

              ))}

            </div>
          )}

        </section>

        {/* QUICK ACTIONS */}

        <section className="customer-section">

          <div className="customer-section-heading">
            <div>
              <p className="customer-eyebrow">BANKING SERVICES</p>
              <h2>Quick Actions</h2>
            </div>
          </div>

          <div className="customer-actions">

            <button
              className="customer-action"
              onClick={() => navigate('/customer/transfer')}
            >
              <ArrowLeftRight size={22} />
              <span>Fund Transfer</span>
            </button>

            <button
              className="customer-action"
              onClick={() => navigate('/customer/transactions')}
            >
              <ReceiptText size={22} />
              <span>Transactions</span>
            </button>

            <button
              className="customer-action"
              disabled
            >
              <ArrowUpRight size={22} />
              <span>Withdraw</span>
            </button>

          </div>

        </section>

        {/* MONTHLY FINANCIAL SUMMARY */}

        <section className="customer-section">

          <div className="customer-section-heading">
            <div>
              <p className="customer-eyebrow">
                FINANCIAL OVERVIEW
              </p>

              <h2>Monthly Financial Summary</h2>

              <span className="customer-month-label">
                {monthlyLabel || 'Current Month'}
              </span>
            </div>
          </div>

          {monthlyError && (
            <div className="customer-error">
              {monthlyError}
            </div>
          )}

          <div className="customer-monthly-grid">

            {/* MONTHLY DEPOSITS */}

            <article className="customer-monthly-card">

              <div className="customer-monthly-card-top">

                <div className="customer-monthly-icon monthly-deposit-icon">
                  <ArrowDownLeft size={22} />
                </div>

                <span>Money In</span>

              </div>

              <p>Monthly Deposits</p>

              <h3 className="monthly-deposit-text">
                {isLoading
                  ? 'Loading...'
                  : `+${currency(monthlySummary.deposits)}`}
              </h3>

              <small>Total deposited this month</small>

            </article>

            {/* MONTHLY WITHDRAWALS */}

            <article className="customer-monthly-card">

              <div className="customer-monthly-card-top">

                <div className="customer-monthly-icon monthly-withdrawal-icon">
                  <ArrowUpRight size={22} />
                </div>

                <span>Money Out</span>

              </div>

              <p>Monthly Withdrawals</p>

              <h3 className="monthly-withdrawal-text">
                {isLoading
                  ? 'Loading...'
                  : `-${currency(monthlySummary.withdrawals)}`}
              </h3>

              <small>Total withdrawn this month</small>

            </article>

            {/* NET CASH FLOW */}

            <article className="customer-monthly-card">

              <div className="customer-monthly-card-top">

                <div className="customer-monthly-icon monthly-net-icon">
                  <Wallet size={22} />
                </div>

                <span>Net Movement</span>

              </div>

              <p>Net Cash Flow</p>

              <h3
                className={
                  monthlySummary.netCashFlow >= 0
                    ? 'monthly-deposit-text'
                    : 'monthly-withdrawal-text'
                }
              >
                {isLoading
                  ? 'Loading...'
                  : `${monthlySummary.netCashFlow >= 0 ? '+' : '-'}${currency(
                      Math.abs(monthlySummary.netCashFlow)
                    )}`}
              </h3>

              <small>Deposits minus withdrawals</small>

            </article>

          </div>

        </section>

        {/* SIX-MONTH CASH FLOW CHART */}

        <section className="customer-section">

          <div className="customer-section-heading">
            <div>
              <p className="customer-eyebrow">
                FINANCIAL ANALYTICS
              </p>

              <h2>Six-Month Cash Flow</h2>

              <span className="customer-month-label">
                Deposits, withdrawals and net cash flow
              </span>
            </div>
          </div>

          {cashFlowError && (
            <div className="customer-error">
              {cashFlowError}
            </div>
          )}

          <div className="customer-cashflow-card">

            {isLoading ? (
              <p className="customer-message">
                Loading cash flow chart...
              </p>
            ) : (
              <div className="customer-cashflow-chart">

                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >
                  <ComposedChart
                    data={cashFlowData}
                    margin={{
                      top: 15,
                      right: 15,
                      left: 10,
                      bottom: 5,
                    }}
                  >

                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#E2D7C5"
                    />

                    <XAxis
                      dataKey="month"
                      tick={{
                        fill: '#5A615D',
                        fontSize: 12,
                      }}
                      axisLine={{ stroke: '#E2D7C5' }}
                      tickLine={false}
                    />

                    <YAxis
                      tickFormatter={formatChartAxis}
                      tick={{
                        fill: '#5A615D',
                        fontSize: 11,
                      }}
                      axisLine={false}
                      tickLine={false}
                      width={65}
                    />

                    <Tooltip
                      content={<CashFlowTooltip />}
                    />

                    <Legend
                      wrapperStyle={{
                        fontSize: '12px',
                        paddingTop: '12px',
                      }}
                    />

                    <Bar
                      dataKey="deposits"
                      name="Deposits"
                      fill="#1F6B4E"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={32}
                    />

                    <Bar
                      dataKey="withdrawals"
                      name="Withdrawals"
                      fill="#8A2C2C"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={32}
                    />

                    <Line
                      type="monotone"
                      dataKey="netCashFlow"
                      name="Net Cash Flow"
                      stroke="#B08D57"
                      strokeWidth={3}
                      dot={{
                        r: 4,
                        fill: '#B08D57',
                        strokeWidth: 2,
                        stroke: '#FFFFFF',
                      }}
                      activeDot={{ r: 6 }}
                    />

                  </ComposedChart>
                </ResponsiveContainer>

              </div>
            )}

            <p className="customer-cashflow-caption">
              Figures combine transactions across all your accounts.
            </p>

          </div>

        </section>

        {/* RECENT TRANSACTIONS */}

        <section className="customer-section">

          <div className="customer-section-heading">

            <div>
              <p className="customer-eyebrow">
                ACCOUNT ACTIVITY
              </p>

              <h2>Recent Transactions</h2>
            </div>

            <button
              className="customer-view-all"
              onClick={() => navigate('/customer/transactions')}
            >
              View All Transactions
              <ArrowUpRight size={16} />
            </button>

          </div>

          {isLoading ? (
            <p className="customer-message">
              Loading recent transactions...
            </p>
          ) : recentTransactions.length === 0 ? (
            <p className="customer-message">
              No transactions found.
            </p>
          ) : (

            <div className="customer-recent-transactions">

              {recentTransactions.map((transaction) => {

                const isDeposit =
                  transaction.transaction_type === 'deposit'

                return (
                  <article
                    className="customer-recent-item"
                    key={transaction.id}
                  >

                    <div
                      className={`customer-transaction-icon ${
                        isDeposit ? 'transaction-credit' : 'transaction-debit'
                      }`}
                    >
                      {isDeposit ? (
                        <ArrowDownLeft size={21} />
                      ) : (
                        <ArrowUpRight size={21} />
                      )}
                    </div>

                    <div className="customer-transaction-details">

                      <strong>
                        {isDeposit ? 'Deposit' : 'Withdrawal'}
                      </strong>

                      <span>
                        {transaction.description || 'Bank transaction'}
                      </span>

                      <small>
                        {formatDate(transaction.created_at)}
                      </small>

                    </div>

                    <div className="customer-transaction-amount">

                      <strong
                        className={
                          isDeposit
                            ? 'transaction-credit-text'
                            : 'transaction-debit-text'
                        }
                      >
                        {isDeposit ? '+' : '-'}
                        {currency(transaction.amount)}
                      </strong>

                      <small>
                        Balance: {currency(transaction.balance_after)}
                      </small>

                    </div>

                  </article>
                )
              })}

            </div>

          )}

        </section>

        {/* ACCOUNT SECURITY SUMMARY */}

        <section className="customer-security-section">

          <div className="customer-security-heading">

            <div className="customer-security-title">
              <ShieldCheck size={23} />

              <div>
                <p className="customer-eyebrow">
                  ACCOUNT PROTECTION
                </p>

                <h2>Account Security</h2>

                <span>
                  Review your account security information.
                </span>
              </div>
            </div>

            <button
              className="customer-security-manage"
              onClick={() => navigate('/customer/profile')}
            >
              <Settings size={16} />
              Manage
            </button>

          </div>

          <div className="customer-security-grid">

            <article className="customer-security-item">

              <div className="customer-security-icon">
                <ShieldCheck size={21} />
              </div>

              <div>
                <span>Account Status</span>

                <strong
                  className={
                    profile?.is_active
                      ? 'customer-security-active'
                      : 'customer-security-inactive'
                  }
                >
                  {isLoading
                    ? 'Loading...'
                    : profile?.is_active
                      ? 'Active'
                      : 'Inactive'}
                </strong>
              </div>

            </article>

            <article className="customer-security-item">

              <div className="customer-security-icon">
                <Lock size={21} />
              </div>

              <div>
                <span>Password Protection</span>

                <strong className="customer-security-active">
                  Enabled
                </strong>
              </div>

            </article>

            <article className="customer-security-item">

              <div className="customer-security-icon">
                <Clock size={21} />
              </div>

              <div>
                <span>Last Login</span>

                <strong>
                  {isLoading
                    ? 'Loading...'
                    : formatDate(profile?.last_login_at)}
                </strong>
              </div>

            </article>

            <article className="customer-security-item">

              <div className="customer-security-icon">
                <CalendarDays size={21} />
              </div>

              <div>
                <span>Password Last Updated</span>

                <strong>
                  {isLoading
                    ? 'Loading...'
                    : formatDate(profile?.password_changed_at)}
                </strong>
              </div>

            </article>

          </div>

          <div className="customer-security-footer">

            <ShieldCheck size={17} />

            <p>
              Never share your password or banking credentials
              with anyone.
            </p>

          </div>

        </section>

      </section>

    </main>
  )
}

export default CustomerDashboard
