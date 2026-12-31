
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  ArrowLeft,
  UserRound,
  Mail,
  Phone,
  ShieldCheck,
  CalendarDays,
  Edit3,
  Save,
  X,
  RefreshCw,
  Lock,
  Eye,
  EyeOff,
  KeyRound,
} from 'lucide-react'

import api from '../api/axios'
import './CustomerProfile.css'

function CustomerProfile() {
  const navigate = useNavigate()

  const [profile, setProfile] = useState(null)

  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
  })

  const [passwordData, setPasswordData] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  })

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  })

  const [isEditing, setIsEditing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [passwordError, setPasswordError] = useState('')
  const [passwordSuccess, setPasswordSuccess] = useState('')

  // ==========================================
  // FETCH PROFILE
  // ==========================================

  const fetchProfile = useCallback(async () => {
    try {
      const response = await api.get('/auth/me')

      setProfile(response.data)

      setFormData({
        full_name: response.data.full_name || '',
        email: response.data.email || '',
        phone: response.data.phone || '',
      })
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to load your profile.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const loadProfile = async () => {
      await fetchProfile()
    }

    loadProfile()
  }, [fetchProfile])

  // ==========================================
  // PROFILE FORM
  // ==========================================

  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  // ==========================================
  // UPDATE PROFILE
  // ==========================================

  const handleSubmit = async (event) => {
    event.preventDefault()

    try {
      setSaving(true)
      setError('')
      setSuccess('')

      const response = await api.patch('/auth/me', {
        full_name: formData.full_name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
      })

      setProfile(response.data)

      setFormData({
        full_name: response.data.full_name,
        email: response.data.email,
        phone: response.data.phone,
      })

      setIsEditing(false)
      setSuccess('Profile updated successfully!')
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to update profile.'
      )
    } finally {
      setSaving(false)
    }
  }

  // ==========================================
  // CANCEL PROFILE EDIT
  // ==========================================

  const handleCancel = () => {
    setFormData({
      full_name: profile.full_name,
      email: profile.email,
      phone: profile.phone,
    })

    setIsEditing(false)
    setError('')
    setSuccess('')
  }

  // ==========================================
  // PASSWORD FORM INPUTS
  // ==========================================

  const handlePasswordChange = (event) => {
    const { name, value } = event.target

    setPasswordData((previous) => ({
      ...previous,
      [name]: value,
    }))

    setPasswordError('')
    setPasswordSuccess('')
  }

  // ==========================================
  // SHOW / HIDE PASSWORD
  // ==========================================

  const togglePasswordVisibility = (field) => {
    setShowPasswords((previous) => ({
      ...previous,
      [field]: !previous[field],
    }))
  }

  // ==========================================
  // CHANGE PASSWORD
  // ==========================================

  const handlePasswordSubmit = async (event) => {
    event.preventDefault()

    setPasswordError('')
    setPasswordSuccess('')

    if (passwordData.new_password.length < 8) {
      setPasswordError(
        'New password must contain at least 8 characters.'
      )
      return
    }

    if (
      passwordData.new_password !== passwordData.confirm_password
    ) {
      setPasswordError(
        'New password and confirm password do not match.'
      )
      return
    }

    if (
      passwordData.current_password === passwordData.new_password
    ) {
      setPasswordError(
        'New password must be different from current password.'
      )
      return
    }

    try {
      setChangingPassword(true)

      await api.patch('/auth/change-password', {
        current_password: passwordData.current_password,
        new_password: passwordData.new_password,
      })

      setPasswordData({
        current_password: '',
        new_password: '',
        confirm_password: '',
      })

      setShowPasswords({
        current: false,
        new: false,
        confirm: false,
      })

      setPasswordSuccess(
        'Password changed successfully! Please log in again.'
      )
    } catch (err) {
      setPasswordError(
        err.response?.data?.detail ||
        'Unable to change password.'
      )
    } finally {
      setChangingPassword(false)
    }
  }

  // ==========================================
  // FORMAT DATE
  // ==========================================

  const formatDate = (dateValue) => {
    if (!dateValue) {
      return 'Not available'
    }

    const date = new Date(dateValue)

    if (Number.isNaN(date.getTime())) {
      return 'Not available'
    }

    return date.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  // ==========================================
  // FORMAT MEMBER DATE
  // ==========================================

  const formatMemberDate = (dateValue) => {
    if (!dateValue) {
      return 'Not available'
    }

    const date = new Date(dateValue)

    if (Number.isNaN(date.getTime())) {
      return 'Not available'
    }

    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })
  }

  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (loading) {
    return (
      <div className="customer-profile-loading">
        <RefreshCw className="spin" size={24} />
        <p>Loading profile...</p>
      </div>
    )
  }

  // ==========================================
  // PROFILE ERROR
  // ==========================================

  if (!profile) {
    return (
      <div className="customer-profile-page">
        <div className="profile-message error">
          {error || 'Profile not available.'}
        </div>

        <button
          onClick={() => navigate('/customer/dashboard')}
        >
          Back to Dashboard
        </button>
      </div>
    )
  }

  // ==========================================
  // MAIN UI
  // ==========================================

  return (
    <div className="customer-profile-page">

      {/* HEADER */}

      <header className="customer-profile-header">
        <div>
          <button
            className="profile-back-button"
            onClick={() => navigate('/customer/dashboard')}
          >
            <ArrowLeft size={17} />
            Back to Dashboard
          </button>

          <h1>My Profile</h1>

          <p>
            Manage your personal information and account details.
          </p>
        </div>

        {!isEditing && (
          <button
            className="profile-edit-button"
            onClick={() => {
              setIsEditing(true)
              setSuccess('')
              setError('')
            }}
          >
            <Edit3 size={17} />
            Edit Profile
          </button>
        )}
      </header>

      {/* PROFILE MESSAGES */}

      {error && (
        <div className="profile-message error">
          {error}
        </div>
      )}

      {success && (
        <div className="profile-message success">
          {success}
        </div>
      )}

      {/* PROFILE LAYOUT */}

      <div className="customer-profile-layout">

        {/* IDENTITY CARD */}

        <section className="profile-identity-card">

          <div className="profile-avatar">
            <UserRound size={42} />
          </div>

          <h2>{profile.full_name}</h2>

          <p>{profile.email}</p>

          <span className="profile-role">
            {profile.role}
          </span>

          <div className="profile-status">
            <span
              className={
                profile.is_active
                  ? 'status-dot active'
                  : 'status-dot inactive'
              }
            />

            {profile.is_active
              ? 'Active Account'
              : 'Inactive Account'}
          </div>

        </section>

        {/* PERSONAL INFORMATION */}

        <section className="profile-details-card">

          <div className="profile-details-heading">
            <div>
              <h2>Personal Information</h2>
              <p>Your registered account information</p>
            </div>
          </div>

          <form onSubmit={handleSubmit}>

            <div className="profile-fields">

              {/* FULL NAME */}

              <div className="profile-field">
                <label>
                  <UserRound size={16} />
                  Full Name
                </label>

                {isEditing ? (
                  <input
                    type="text"
                    name="full_name"
                    value={formData.full_name}
                    onChange={handleChange}
                    minLength={2}
                    maxLength={100}
                    required
                  />
                ) : (
                  <p>{profile.full_name}</p>
                )}
              </div>

              {/* EMAIL */}

              <div className="profile-field">
                <label>
                  <Mail size={16} />
                  Email Address
                </label>

                {isEditing ? (
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                  />
                ) : (
                  <p>{profile.email}</p>
                )}
              </div>

              {/* PHONE */}

              <div className="profile-field">
                <label>
                  <Phone size={16} />
                  Phone Number
                </label>

                {isEditing ? (
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    minLength={10}
                    maxLength={15}
                    required
                  />
                ) : (
                  <p>{profile.phone}</p>
                )}
              </div>

              {/* ROLE */}

              <div className="profile-field">
                <label>
                  <ShieldCheck size={16} />
                  Account Role
                </label>

                <p className="profile-readonly">
                  {profile.role}
                </p>
              </div>

              {/* MEMBER SINCE */}

              <div className="profile-field">
                <label>
                  <CalendarDays size={16} />
                  Member Since
                </label>

                <p>
                  {formatMemberDate(profile.created_at)}
                </p>
              </div>

            </div>

            {/* PROFILE ACTIONS */}

            {isEditing && (
              <div className="profile-form-actions">

                <button
                  type="button"
                  className="profile-cancel-button"
                  onClick={handleCancel}
                  disabled={saving}
                >
                  <X size={17} />
                  Cancel
                </button>

                <button
                  type="submit"
                  className="profile-save-button"
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <RefreshCw className="spin" size={17} />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save size={17} />
                      Save Changes
                    </>
                  )}
                </button>

              </div>
            )}

          </form>
        </section>

      </div>

      {/* ======================================
          CHANGE PASSWORD SECTION
      ====================================== */}

      <section
        className="profile-password-card"
        id="change-password"
      >

        <div className="profile-details-heading">
          <div className="password-heading-icon">
            <Lock size={21} />

            <div>
              <h2>Change Password</h2>
              <p>
                Keep your banking account secure with a strong password.
              </p>
            </div>
          </div>
        </div>

        {/* PASSWORD MESSAGES */}

        {passwordError && (
          <div className="profile-message error">
            {passwordError}
          </div>
        )}

        {passwordSuccess && (
          <div className="profile-message success">
            {passwordSuccess}
          </div>
        )}

        <form
          className="password-form"
          onSubmit={handlePasswordSubmit}
        >

          {/* CURRENT PASSWORD */}

          <div className="profile-field password-field">
            <label>
              <KeyRound size={16} />
              Current Password
            </label>

            <div className="password-input-wrapper">
              <input
                type={showPasswords.current ? 'text' : 'password'}
                name="current_password"
                value={passwordData.current_password}
                onChange={handlePasswordChange}
                placeholder="Enter current password"
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                className="password-visibility-button"
                onClick={() => togglePasswordVisibility('current')}
                aria-label={
                  showPasswords.current
                    ? 'Hide current password'
                    : 'Show current password'
                }
              >
                {showPasswords.current
                  ? <EyeOff size={18} />
                  : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* NEW PASSWORD */}

          <div className="profile-field password-field">
            <label>
              <Lock size={16} />
              New Password
            </label>

            <div className="password-input-wrapper">
              <input
                type={showPasswords.new ? 'text' : 'password'}
                name="new_password"
                value={passwordData.new_password}
                onChange={handlePasswordChange}
                placeholder="Enter new password"
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                required
              />

              <button
                type="button"
                className="password-visibility-button"
                onClick={() => togglePasswordVisibility('new')}
                aria-label={
                  showPasswords.new
                    ? 'Hide new password'
                    : 'Show new password'
                }
              >
                {showPasswords.new
                  ? <EyeOff size={18} />
                  : <Eye size={18} />}
              </button>
            </div>

            <span className="password-help-text">
              Minimum 8 characters.
            </span>
          </div>

          {/* CONFIRM PASSWORD */}

          <div className="profile-field password-field">
            <label>
              <ShieldCheck size={16} />
              Confirm New Password
            </label>

            <div className="password-input-wrapper">
              <input
                type={showPasswords.confirm ? 'text' : 'password'}
                name="confirm_password"
                value={passwordData.confirm_password}
                onChange={handlePasswordChange}
                placeholder="Confirm new password"
                autoComplete="new-password"
                required
              />

              <button
                type="button"
                className="password-visibility-button"
                onClick={() => togglePasswordVisibility('confirm')}
                aria-label={
                  showPasswords.confirm
                    ? 'Hide confirm password'
                    : 'Show confirm password'
                }
              >
                {showPasswords.confirm
                  ? <EyeOff size={18} />
                  : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* PASSWORD ACTIONS */}

          <div className="profile-form-actions">

            <button
              type="button"
              className="profile-cancel-button"
              onClick={() => {
                setPasswordData({
                  current_password: '',
                  new_password: '',
                  confirm_password: '',
                })

                setPasswordError('')
                setPasswordSuccess('')
              }}
              disabled={changingPassword}
            >
              <X size={17} />
              Clear
            </button>

            <button
              type="submit"
              className="profile-save-button"
              disabled={changingPassword}
            >
              {changingPassword ? (
                <>
                  <RefreshCw className="spin" size={17} />
                  Updating...
                </>
              ) : (
                <>
                  <Lock size={17} />
                  Update Password
                </>
              )}
            </button>

          </div>

        </form>

      </section>

      {/* ======================================
          ACCOUNT SECURITY SECTION
      ====================================== */}

      <section className="profile-security-card">

        <div className="profile-details-heading">
          <div className="security-heading-icon">
            <ShieldCheck size={22} />

            <div>
              <h2>Account Security</h2>
              <p>
                Monitor your account security information.
              </p>
            </div>
          </div>
        </div>

        <div className="security-items">

          {/* ACCOUNT STATUS */}

          <div className="security-item">
            <div className="security-item-icon">
              <ShieldCheck size={20} />
            </div>

            <div>
              <span>Account Status</span>

              <strong
                className={
                  profile.is_active
                    ? 'security-active'
                    : 'security-inactive'
                }
              >
                {profile.is_active ? 'Active' : 'Inactive'}
              </strong>
            </div>
          </div>

          {/* PASSWORD PROTECTION */}

          <div className="security-item">
            <div className="security-item-icon">
              <Lock size={20} />
            </div>

            <div>
              <span>Password Protection</span>

              <strong className="security-active">
                Enabled
              </strong>
            </div>
          </div>

          {/* LAST PASSWORD CHANGE */}

          <div className="security-item">
            <div className="security-item-icon">
              <CalendarDays size={20} />
            </div>

            <div>
              <span>Last Password Change</span>

              <strong>
                {formatDate(profile.password_changed_at)}
              </strong>
            </div>
          </div>

        </div>

        {/* SECURITY FOOTER */}

        <div className="security-footer">
          <p>
            Protect your banking credentials. Never share
            your password with anyone.
          </p>

          <a href="#change-password">
            <KeyRound size={16} />
            Manage Password
          </a>
        </div>

      </section>

      {/* ======================================
          SECURITY ACTIVITY SECTION
      ====================================== */}

      <section className="profile-activity-card">

        <div className="profile-details-heading">
          <div className="security-heading-icon">
            <CalendarDays size={22} />

            <div>
              <h2>Security Activity</h2>
              <p>
                Important activity related to your banking account.
              </p>
            </div>
          </div>
        </div>

        <div className="security-activity-list">

          {/* ACCOUNT CREATED */}

          <div className="security-activity-item">
            <div className="activity-icon">
              <UserRound size={19} />
            </div>

            <div className="activity-content">
              <strong>Account Created</strong>

              <span>
                Your F.M Financial account was created.
              </span>

              <small>
                {formatDate(profile.created_at)}
              </small>
            </div>

            <span className="activity-status">
              Registered
            </span>
          </div>

          {/* PASSWORD CHANGED */}

          <div className="security-activity-item">
            <div className="activity-icon">
              <Lock size={19} />
            </div>

            <div className="activity-content">
              <strong>Password Changed</strong>

              <span>
                {profile.password_changed_at
                  ? 'Your account password was last updated.'
                  : 'No password change activity available.'}
              </span>

              <small>
                {formatDate(profile.password_changed_at)}
              </small>
            </div>

            <span className="activity-status">
              {profile.password_changed_at ? 'Updated' : 'N/A'}
            </span>
          </div>

          {/* LAST LOGIN */}

          <div className="security-activity-item">
            <div className="activity-icon">
              <ShieldCheck size={19} />
            </div>

            <div className="activity-content">
              <strong>Last Login</strong>

              <span>
                Your most recent successful login.
              </span>

              <small>
                {formatDate(profile.last_login_at)}
              </small>
            </div>

            <span className="activity-status">
              {profile.last_login_at ? 'Recorded' : 'N/A'}
            </span>
          </div>

        </div>

      </section>

    </div>
  )
}

export default CustomerProfile
