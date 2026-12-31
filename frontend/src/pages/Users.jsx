
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Search,
  Users as UsersIcon,
  UserCheck,
  UserX,
  RefreshCw,
} from 'lucide-react'

import api from '../api/axios'
import AdminSidebar from '../components/AdminSidebar'
import './Users.css'

function Users() {
  const [users, setUsers] = useState([])
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatingId, setUpdatingId] = useState(null)

  const fetchUsers = useCallback(async () => {
    try {
      const response = await api.get('/admin/users')
      setUsers(Array.isArray(response.data) ? response.data : [])
    } catch (err) {
      const detail = err.response?.data?.detail

      setError(
        typeof detail === 'string'
          ? detail
          : 'Unable to load users. Please try again.'
      )
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    const loadUsers = async () => {
      await fetchUsers()
    }

    loadUsers()
  }, [fetchUsers])

  const handleRefresh = () => {
    setIsLoading(true)
    setError('')
    fetchUsers()
  }

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const searchText = search.toLowerCase()

      const matchesSearch =
        user.full_name?.toLowerCase().includes(searchText) ||
        user.email?.toLowerCase().includes(searchText)

      const matchesRole =
        roleFilter === 'all' || user.role === roleFilter

      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && user.is_active) ||
        (statusFilter === 'inactive' && !user.is_active)

      return matchesSearch && matchesRole && matchesStatus
    })
  }, [users, search, roleFilter, statusFilter])

  const handleStatusChange = async (user) => {
    const action = user.is_active ? 'deactivate' : 'activate'

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this user?`
    )

    if (!confirmed) return

    setUpdatingId(user.id)
    setError('')

    try {
      await api.patch(`/admin/users/${user.id}/${action}`)

      setUsers((currentUsers) =>
        currentUsers.map((item) =>
          item.id === user.id
            ? { ...item, is_active: !item.is_active }
            : item
        )
      )
    } catch (err) {
      const detail = err.response?.data?.detail

      setError(
        typeof detail === 'string'
          ? detail
          : `Unable to ${action} this user.`
      )
    } finally {
      setUpdatingId(null)
    }
  }

  const formatDate = (date) => {
    if (!date) return '—'

    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  }

  return (
    <main className="users-page">

      {/* Shared Admin Sidebar */}
      <AdminSidebar />

      {/* Main Content */}
      <section className="users-main">

        <div className="users-heading">
          <div>
            <span className="users-eyebrow">ADMINISTRATION</span>
            <h1>User Management</h1>
            <p>Manage and monitor registered F.M Financial users.</p>
          </div>

          <button
            className="users-refresh"
            onClick={handleRefresh}
            disabled={isLoading}
            type="button"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        <section className="users-summary">
          <div className="users-summary-card">
            <UsersIcon size={21} />
            <div>
              <span>Total Users</span>
              <strong>{users.length}</strong>
            </div>
          </div>

          <div className="users-summary-card">
            <UserCheck size={21} />
            <div>
              <span>Active Users</span>
              <strong>
                {users.filter((user) => user.is_active).length}
              </strong>
            </div>
          </div>

          <div className="users-summary-card">
            <UserX size={21} />
            <div>
              <span>Inactive Users</span>
              <strong>
                {users.filter((user) => !user.is_active).length}
              </strong>
            </div>
          </div>
        </section>

        <section className="users-table-panel">
          <div className="users-table-heading">
            <div>
              <h2>Registered Users</h2>
              <p>{filteredUsers.length} users found</p>
            </div>
          </div>

          <div className="users-filters">
            <div className="users-search">
              <Search size={17} />

              <input
                type="search"
                placeholder="Search name or email..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <select
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value)}
            >
              <option value="all">All Roles</option>
              <option value="admin">Admin</option>
              <option value="customer">Customer</option>
            </select>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          {error && (
            <div className="users-error">{error}</div>
          )}

          {isLoading ? (
            <div className="users-message">Loading users...</div>
          ) : filteredUsers.length === 0 ? (
            <div className="users-message">No users found.</div>
          ) : (
            <div className="users-table-wrapper">
              <table className="users-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Role</th>
                    <th>Joined</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredUsers.map((user) => (
                    <tr key={user.id}>
                      <td>
                        <div className="users-person">
                          <div className="users-avatar">
                            {user.full_name?.charAt(0)?.toUpperCase() || 'U'}
                          </div>

                          <div>
                            <strong>{user.full_name}</strong>
                            <span>{user.email}</span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className={`users-role ${user.role}`}>
                          {user.role}
                        </span>
                      </td>

                      <td>{formatDate(user.created_at)}</td>

                      <td>
                        <span
                          className={`users-status ${
                            user.is_active ? 'active' : 'inactive'
                          }`}
                        >
                          {user.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      <td>
                        <button
                          className={`users-action ${
                            user.is_active ? 'deactivate' : 'activate'
                          }`}
                          onClick={() => handleStatusChange(user)}
                          disabled={
                            updatingId === user.id ||
                            user.role === 'admin'
                          }
                          title={
                            user.role === 'admin'
                              ? 'Admin account cannot be changed here'
                              : ''
                          }
                          type="button"
                        >
                          {updatingId === user.id
                            ? 'Updating...'
                            : user.is_active
                              ? 'Deactivate'
                              : 'Activate'}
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

export default Users
