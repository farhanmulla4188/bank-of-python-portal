
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Landmark,
  Users,
  Wallet,
  ArrowLeftRight,
  ShieldCheck,
  Menu,
  X,
} from 'lucide-react'

import './AdminSidebar.css'

function AdminSidebar() {
  const navigate = useNavigate()
  const location = useLocation()
  const [isOpen, setIsOpen] = useState(false)

  const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: Landmark },
    { label: 'User Management', path: '/admin/users', icon: Users },
    { label: 'Account Management', path: '/admin/accounts', icon: Wallet },
    {
      label: 'Transaction Management',
      path: '/admin/transactions',
      icon: ArrowLeftRight,
    },
  ]

  const handleNavigation = (path) => {
    navigate(path)
    setIsOpen(false)
  }

  return (
    <>
      <button
        className="admin-mobile-menu"
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
      >
        {isOpen ? <X size={23} /> : <Menu size={23} />}
      </button>

      {isOpen && (
        <button
          className="admin-sidebar-overlay"
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setIsOpen(false)}
        />
      )}

      <aside className={`admin-sidebar ${isOpen ? 'mobile-open' : ''}`}>
        <div className="admin-brand">
          <span className="admin-brand-mark">FM</span>
          <div>
            <strong>F.M FINANCIAL</strong>
            <small>ADMINISTRATION</small>
          </div>
        </div>

        <div className="admin-sidebar-label">WORKSPACE</div>

        {navItems.map((item) => {
          const Icon = item.icon

          return (
            <button
              key={item.path}
              type="button"
              className={`admin-nav-item ${
                location.pathname === item.path ? 'active' : ''
              }`}
              onClick={() => handleNavigation(item.path)}
            >
              <Icon size={18} />
              {item.label}
            </button>
          )
        })}

        <div className="admin-sidebar-bottom">
          <ShieldCheck size={18} />
          <span>Secure Admin Portal</span>
        </div>
      </aside>
    </>
  )
}

export default AdminSidebar
