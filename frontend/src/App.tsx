import React, { useState, useEffect } from 'react';
import { 
  Star, 
  Search, 
  Plus, 
  LogOut, 
  User, 
  Store, 
  Users, 
  ChevronLeft, 
  ChevronRight, 
  Key, 
  AlertTriangle,
  Building,
  CheckCircle,
  ArrowUpDown,
  X
} from 'lucide-react';

// API base URL configuration (configured to proxy through Vite config)
const API_URL = '/api';

interface UserSession {
  id: number;
  name: string;
  email: string;
  address: string;
  role: 'admin' | 'user' | 'owner';
}

interface UserDetail {
  id: number;
  name: string;
  email: string;
  address: string;
  role: 'admin' | 'user' | 'owner';
  created_at: string;
}

interface StoreDetail {
  id: number;
  name: string;
  email: string;
  address: string;
  owner_id: number | null;
  overall_rating: number;
  total_ratings: number;
  user_submitted_rating: number | null;
  owner_name?: string;
  owner_email?: string;
}

interface Review {
  id: number;
  rating: number;
  created_at: string;
  user_name: string;
  user_email: string;
}

export default function App() {
  // Navigation & Session
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [currentUser, setCurrentUser] = useState<UserSession | null>(
    localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')!) : null
  );
  const [currentPage, setCurrentPage] = useState<string>('login');
  
  // Feedback Messages
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // --- Auth Checks & Page Routing on Boot ---
  useEffect(() => {
    if (token && currentUser) {
      if (currentUser.role === 'admin') setCurrentPage('admin');
      else if (currentUser.role === 'owner') setCurrentPage('owner');
      else setCurrentPage('user');
    } else {
      setCurrentPage('login');
    }
  }, [token, currentUser]);

  // Alert helper
  const triggerAlert = (type: 'success' | 'error', message: string) => {
    setAlert({ type, message });
    setTimeout(() => setAlert(null), 5000);
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setCurrentUser(null);
    setCurrentPage('login');
    triggerAlert('success', 'Logged out successfully');
  };

  return (
    <div className="app-container animate-fade-in">
      {alert && (
        <div style={{ position: 'fixed', top: '20px', right: '20px', zIndex: 1100 }}>
          <div className={`alert-banner ${alert.type} glass-panel`}>
            {alert.type === 'success' ? <CheckCircle size={18} /> : <AlertTriangle size={18} />}
            <span>{alert.message}</span>
          </div>
        </div>
      )}

      {/* RENDER PAGES */}
      {currentPage === 'login' && (
        <LoginPage 
          setToken={setToken} 
          setCurrentUser={setCurrentUser} 
          setCurrentPage={setCurrentPage} 
          triggerAlert={triggerAlert}
        />
      )}
      
      {currentPage === 'signup' && (
        <SignupPage 
          setCurrentPage={setCurrentPage} 
          triggerAlert={triggerAlert}
        />
      )}

      {currentUser && (
        <div className="dashboard-layout">
          {/* Header */}
          <header className="navbar">
            <div className="logo">
              ⭐ StoreRating <span>{currentUser.role}</span>
            </div>
            
            <div className="nav-actions">
              <div className="user-badge">
                <User size={16} />
                <span className="user-badge-name">{currentUser.name}</span>
                <span className={`role-tag ${currentUser.role}`}>{currentUser.role}</span>
              </div>
              
              <button className="btn btn-secondary" onClick={() => setCurrentPage('profile')}>
                <Key size={16} /> Password
              </button>
              
              <button className="btn btn-danger" onClick={handleLogout}>
                <LogOut size={16} /> Logout
              </button>
            </div>
          </header>

          <main className="dashboard-main">
            {currentPage === 'profile' && (
              <ProfilePage 
                token={token} 
                setCurrentPage={setCurrentPage} 
                currentUser={currentUser} 
                triggerAlert={triggerAlert} 
              />
            )}
            
            {currentPage === 'admin' && (
              <AdminDashboard 
                token={token} 
                triggerAlert={triggerAlert} 
              />
            )}

            {currentPage === 'user' && (
              <UserDashboard 
                token={token} 
                triggerAlert={triggerAlert} 
              />
            )}

            {currentPage === 'owner' && (
              <OwnerDashboard 
                token={token} 
                triggerAlert={triggerAlert} 
              />
            )}
          </main>
        </div>
      )}
    </div>
  );
}

/* =========================================================================
   LOGIN COMPONENT
   ========================================================================= */
interface LoginProps {
  setToken: (token: string) => void;
  setCurrentUser: (user: UserSession) => void;
  setCurrentPage: (page: string) => void;
  triggerAlert: (type: 'success' | 'error', message: string) => void;
}
function LoginPage({ setToken, setCurrentUser, setCurrentPage, triggerAlert }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.message || 'Login failed');
      }

      localStorage.setItem('token', data.data.token);
      localStorage.setItem('user', JSON.stringify(data.data.user));
      setToken(data.data.token);
      setCurrentUser(data.data.user);
      
      triggerAlert('success', `Welcome back, ${data.data.user.name}!`);
    } catch (err: any) {
      triggerAlert('error', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card glass-panel animate-slide-up">
        <div className="auth-header">
          <h1>Store Rating Platform</h1>
          <p>Sign in to access your dashboard</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email Address</label>
            <input 
              type="email" 
              className="form-control" 
              placeholder="e.g. admin@storerating.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input 
              type="password" 
              className="form-control" 
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '10px' }} disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '24px', fontSize: '14px', color: 'var(--text-secondary)' }}>
          Don't have an account?{' '}
          <span style={{ color: 'var(--color-primary)', cursor: 'pointer', fontWeight: 500 }} onClick={() => setCurrentPage('signup')}>
            Sign Up
          </span>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   SIGNUP COMPONENT
   ========================================================================= */
interface SignupProps {
  setCurrentPage: (page: string) => void;
  triggerAlert: (type: 'success' | 'error', message: string) => void;
}
function SignupPage({ setCurrentPage, triggerAlert }: SignupProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, address, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        // Parse validation errors
        if (data.errors && Array.isArray(data.errors)) {
          throw new Error(data.errors.map((e: any) => e.message).join('. '));
        }
        throw new Error(data.message || 'Registration failed');
      }

      triggerAlert('success', 'Registration successful! You can now log in.');
      setCurrentPage('login');
    } catch (err: any) {
      triggerAlert('error', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card glass-panel animate-slide-up" style={{ maxWidth: '540px' }}>
        <div className="auth-header">
          <h1>Create Account</h1>
          <p>Join as a customer to search and rate stores</p>
        </div>

        <div className="validation-rules">
          <strong>Registration Rules:</strong>
          <ul>
            <li>Name must be between 20 and 60 characters</li>
            <li>Address must not exceed 400 characters</li>
            <li>Password must be 8-16 characters and contain 1 uppercase letter and 1 special character</li>
          </ul>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Full Name (20 - 60 chars)</label>
            <input 
              type="text" 
              className="form-control" 
              placeholder="e.g. Normal Customer Account One"
              value={name}
              onChange={(e) => setName(e.target.value)}
              minLength={20}
              maxLength={60}
              required
            />
          </div>

          <div className="form-group">
            <label>Email Address</label>
            <input 
              type="email" 
              className="form-control" 
              placeholder="e.g. user@storerating.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Billing / Home Address (Max 400 chars)</label>
            <textarea 
              className="form-control" 
              placeholder="Enter your home or delivery address..."
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              maxLength={400}
              rows={3}
              required
            />
          </div>

          <div className="form-group">
            <label>Password (8 - 16 chars, 1 uppercase, 1 special)</label>
            <input 
              type="password" 
              className="form-control" 
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              maxLength={16}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '10px' }} disabled={loading}>
            {loading ? 'Creating Account...' : 'Register'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '24px', fontSize: '14px', color: 'var(--text-secondary)' }}>
          Already have an account?{' '}
          <span style={{ color: 'var(--color-primary)', cursor: 'pointer', fontWeight: 500 }} onClick={() => setCurrentPage('login')}>
            Sign In
          </span>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   PROFILE PASSWORD UPDATE COMPONENT
   ========================================================================= */
interface ProfileProps {
  token: string | null;
  setCurrentPage: (page: string) => void;
  currentUser: UserSession;
  triggerAlert: (type: 'success' | 'error', message: string) => void;
}
function ProfilePage({ token, setCurrentPage, currentUser, triggerAlert }: ProfileProps) {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/auth/password`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.errors && Array.isArray(data.errors)) {
          throw new Error(data.errors.map((e: any) => e.message).join('. '));
        }
        throw new Error(data.message || 'Password update failed');
      }

      triggerAlert('success', 'Password updated successfully!');
      // Return to respective dashboard
      if (currentUser.role === 'admin') setCurrentPage('admin');
      else if (currentUser.role === 'owner') setCurrentPage('owner');
      else setCurrentPage('user');
    } catch (err: any) {
      triggerAlert('error', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (currentUser.role === 'admin') setCurrentPage('admin');
    else if (currentUser.role === 'owner') setCurrentPage('owner');
    else setCurrentPage('user');
  };

  return (
    <div className="profile-card glass-panel animate-slide-up">
      <h3 style={{ fontSize: '24px', fontWeight: 600, marginBottom: '10px' }}>Change Password</h3>
      <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '24px' }}>
        Update password for account: <strong>{currentUser.email}</strong>
      </p>

      <div className="validation-rules">
        <strong>Password Requirements:</strong>
        <ul>
          <li>Length: 8 to 16 characters</li>
          <li>Must contain at least 1 uppercase letter</li>
          <li>Must contain at least 1 special character (e.g. !, @, #, $, %, etc.)</li>
        </ul>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>New Password</label>
          <input 
            type="password" 
            className="form-control" 
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            maxLength={16}
            required
          />
        </div>

        <div style={{ display: 'flex', gap: '12px', marginTop: '30px' }}>
          <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={loading}>
            {loading ? 'Updating...' : 'Update Password'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={handleCancel}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

/* =========================================================================
   ADMIN DASHBOARD COMPONENT
   ========================================================================= */
interface DashboardProps {
  token: string | null;
  triggerAlert: (type: 'success' | 'error', message: string) => void;
}

function AdminDashboard({ token, triggerAlert }: DashboardProps) {
  // Stats
  const [stats, setStats] = useState({ totalUsers: 0, totalStores: 0, totalRatings: 0 });

  // Users List State
  const [users, setUsers] = useState<UserDetail[]>([]);
  const [usersPage, setUsersPage] = useState(1);
  const [usersTotalPages, setUsersTotalPages] = useState(1);
  const [usersSortBy, setUsersSortBy] = useState('name');
  const [usersSortOrder, setUsersSortOrder] = useState<'asc' | 'desc'>('asc');
  const [usersSearch, setUsersSearch] = useState('');

  // Stores List State
  const [stores, setStores] = useState<StoreDetail[]>([]);
  const [storesPage, setStoresPage] = useState(1);
  const [storesTotalPages, setStoresTotalPages] = useState(1);
  const [storesSortBy, setStoresSortBy] = useState('name');
  const [storesSortOrder, setStoresSortOrder] = useState<'asc' | 'desc'>('asc');
  const [storesSearch, setStoresSearch] = useState('');

  // Dropdown list for Store Owners (when adding a store)
  const [availableOwners, setAvailableOwners] = useState<UserDetail[]>([]);

  // Modals
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [showAddStoreModal, setShowAddStoreModal] = useState(false);
  const [userDetailModal, setUserDetailModal] = useState<{ user: UserDetail; store: StoreDetail | null } | null>(null);
  const [storeDetailModal, setStoreDetailModal] = useState<{ store: StoreDetail; reviews: Review[] } | null>(null);

  // Forms
  const [newUser, setNewUser] = useState({ name: '', email: '', address: '', role: 'user', password: '' });
  const [newStore, setNewStore] = useState({ name: '', email: '', address: '', ownerId: '' });

  // Fetch Stats
  const fetchStats = async () => {
    try {
      const res = await fetch(`${API_URL}/admin/stats`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setStats(data.data);
    } catch (err) {}
  };

  // Fetch Users
  const fetchUsers = async () => {
    try {
      const queryParams = new URLSearchParams({
        page: usersPage.toString(),
        limit: '5',
        sortBy: usersSortBy,
        sortOrder: usersSortOrder,
        search: usersSearch
      });
      const res = await fetch(`${API_URL}/admin/users?${queryParams}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setUsers(data.data.users);
        setUsersTotalPages(data.data.pagination.totalPages);
      }
    } catch (err) {}
  };

  // Fetch Stores
  const fetchStores = async () => {
    try {
      const queryParams = new URLSearchParams({
        page: storesPage.toString(),
        limit: '5',
        sortBy: storesSortBy,
        sortOrder: storesSortOrder,
        search: storesSearch
      });
      const res = await fetch(`${API_URL}/stores?${queryParams}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setStores(data.data.stores);
        setStoresTotalPages(data.data.pagination.totalPages);
      }
    } catch (err) {}
  };

  // Fetch Available Store Owners (users role 'owner' who don't have stores)
  const fetchAvailableOwners = async () => {
    try {
      const res = await fetch(`${API_URL}/admin/users?limit=100`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        // filter roles that are 'owner'
        const owners = data.data.users.filter((u: UserDetail) => u.role === 'owner');
        
        // Fetch all stores to see who is already assigned
        const storesRes = await fetch(`${API_URL}/stores?limit=100`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const storesData = await storesRes.json();
        const assignedOwnerIds = storesData.data.stores
          .map((s: StoreDetail) => s.owner_id)
          .filter((id: number | null) => id !== null);

        // Filter out already assigned owners
        const unassignedOwners = owners.filter((o: UserDetail) => !assignedOwnerIds.includes(o.id));
        setAvailableOwners(unassignedOwners);
      }
    } catch (err) {}
  };

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [usersPage, usersSortBy, usersSortOrder, usersSearch]);

  useEffect(() => {
    fetchStores();
  }, [storesPage, storesSortBy, storesSortOrder, storesSearch]);

  // Handle User Sort
  const toggleUserSort = (field: string) => {
    if (usersSortBy === field) {
      setUsersSortOrder(usersSortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setUsersSortBy(field);
      setUsersSortOrder('asc');
    }
    setUsersPage(1);
  };

  // Handle Store Sort
  const toggleStoreSort = (field: string) => {
    if (storesSortBy === field) {
      setStoresSortOrder(storesSortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setStoresSortBy(field);
      setStoresSortOrder('asc');
    }
    setStoresPage(1);
  };

  // Open User Detail
  const handleViewUserDetail = async (id: number) => {
    try {
      const res = await fetch(`${API_URL}/admin/users/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setUserDetailModal({ user: data.data.user, store: data.data.store });
      }
    } catch (err) {}
  };

  // Open Store Detail
  const handleViewStoreDetail = async (id: number) => {
    try {
      const res = await fetch(`${API_URL}/admin/stores/${id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setStoreDetailModal({ store: data.data.store, reviews: data.data.reviews });
      }
    } catch (err) {}
  };

  // Handle Add User Submit
  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_URL}/admin/users`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newUser),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.errors && Array.isArray(data.errors)) {
          throw new Error(data.errors.map((e: any) => e.message).join('. '));
        }
        throw new Error(data.message || 'Failed to create user');
      }

      triggerAlert('success', 'User created successfully!');
      setShowAddUserModal(false);
      setNewUser({ name: '', email: '', address: '', role: 'user', password: '' });
      fetchUsers();
      fetchStats();
    } catch (err: any) {
      triggerAlert('error', err.message);
    }
  };

  // Handle Add Store Submit
  const handleAddStore = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_URL}/admin/stores`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newStore),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.errors && Array.isArray(data.errors)) {
          throw new Error(data.errors.map((e: any) => e.message).join('. '));
        }
        throw new Error(data.message || 'Failed to create store');
      }

      triggerAlert('success', 'Store created successfully!');
      setShowAddStoreModal(false);
      setNewStore({ name: '', email: '', address: '', ownerId: '' });
      fetchStores();
      fetchStats();
    } catch (err: any) {
      triggerAlert('error', err.message);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="welcome-section">
        <h2>Admin Dashboard</h2>
        <p>Manage system users, stores, and monitor community reviews.</p>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card glass-panel">
          <div className="stat-icon"><Users size={28} /></div>
          <div className="stat-info">
            <h3>Total Users</h3>
            <p>{stats.totalUsers}</p>
          </div>
        </div>

        <div className="stat-card glass-panel">
          <div className="stat-icon"><Store size={28} /></div>
          <div className="stat-info">
            <h3>Total Stores</h3>
            <p>{stats.totalStores}</p>
          </div>
        </div>

        <div className="stat-card glass-panel">
          <div className="stat-icon"><Star size={28} /></div>
          <div className="stat-info">
            <h3>Total Ratings</h3>
            <p>{stats.totalRatings}</p>
          </div>
        </div>
      </div>

      <div className="dashboard-content-grid">
        {/* Users Management */}
        <div className="section-card glass-panel">
          <div className="section-header">
            <h3><Users size={20} /> User Accounts</h3>
            <button className="btn btn-primary" onClick={() => setShowAddUserModal(true)}>
              <Plus size={16} /> Add User
            </button>
          </div>

          <div className="filter-bar">
            <div className="search-input-wrapper">
              <Search size={18} />
              <input 
                type="text" 
                className="form-control" 
                placeholder="Search user by name, email, or address..."
                value={usersSearch}
                onChange={(e) => { setUsersSearch(e.target.value); setUsersPage(1); }}
              />
            </div>
          </div>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th className="sortable" onClick={() => toggleUserSort('name')}>
                    Name <ArrowUpDown size={12} />
                  </th>
                  <th className="sortable" onClick={() => toggleUserSort('email')}>
                    Email <ArrowUpDown size={12} />
                  </th>
                  <th className="sortable" onClick={() => toggleUserSort('address')}>
                    Address <ArrowUpDown size={12} />
                  </th>
                  <th className="sortable" onClick={() => toggleUserSort('role')}>
                    Role <ArrowUpDown size={12} />
                  </th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                      No users found.
                    </td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u.id}>
                      <td style={{ fontWeight: 500 }}>{u.name}</td>
                      <td>{u.email}</td>
                      <td style={{ maxWidth: '250px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {u.address}
                      </td>
                      <td>
                        <span className={`role-tag ${u.role}`}>{u.role}</span>
                      </td>
                      <td>
                        <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '13px' }} onClick={() => handleViewUserDetail(u.id)}>
                          Details
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* User Pagination */}
          <div className="pagination-controls">
            <span className="pagination-info">
              Page {usersPage} of {usersTotalPages}
            </span>
            <div className="pagination-buttons">
              <button 
                className="pagination-btn" 
                disabled={usersPage === 1}
                onClick={() => setUsersPage(usersPage - 1)}
              >
                <ChevronLeft size={16} />
              </button>
              <button 
                className="pagination-btn" 
                disabled={usersPage === usersTotalPages || usersTotalPages === 0}
                onClick={() => setUsersPage(usersPage + 1)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Stores Management */}
        <div className="section-card glass-panel">
          <div className="section-header">
            <h3><Store size={20} /> Registered Stores</h3>
            <button className="btn btn-primary" onClick={() => { fetchAvailableOwners(); setShowAddStoreModal(true); }}>
              <Plus size={16} /> Add Store
            </button>
          </div>

          <div className="filter-bar">
            <div className="search-input-wrapper">
              <Search size={18} />
              <input 
                type="text" 
                className="form-control" 
                placeholder="Search store by name or address..."
                value={storesSearch}
                onChange={(e) => { setStoresSearch(e.target.value); setStoresPage(1); }}
              />
            </div>
          </div>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th className="sortable" onClick={() => toggleStoreSort('name')}>
                    Store Name <ArrowUpDown size={12} />
                  </th>
                  <th className="sortable" onClick={() => toggleStoreSort('email')}>
                    Email <ArrowUpDown size={12} />
                  </th>
                  <th className="sortable" onClick={() => toggleStoreSort('address')}>
                    Address <ArrowUpDown size={12} />
                  </th>
                  <th className="sortable" onClick={() => toggleStoreSort('overall_rating')}>
                    Overall Rating <ArrowUpDown size={12} />
                  </th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {stores.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                      No stores found.
                    </td>
                  </tr>
                ) : (
                  stores.map((s) => (
                    <tr key={s.id}>
                      <td style={{ fontWeight: 500 }}>{s.name}</td>
                      <td>{s.email}</td>
                      <td style={{ maxWidth: '250px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {s.address}
                      </td>
                      <td>
                        <span className="rating-badge">
                          <Star size={12} style={{ fill: 'currentColor' }} /> {s.overall_rating} ({s.total_ratings})
                        </span>
                      </td>
                      <td>
                        <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '13px' }} onClick={() => handleViewStoreDetail(s.id)}>
                          Details
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Store Pagination */}
          <div className="pagination-controls">
            <span className="pagination-info">
              Page {storesPage} of {storesTotalPages}
            </span>
            <div className="pagination-buttons">
              <button 
                className="pagination-btn" 
                disabled={storesPage === 1}
                onClick={() => setStoresPage(storesPage - 1)}
              >
                <ChevronLeft size={16} />
              </button>
              <button 
                className="pagination-btn" 
                disabled={storesPage === storesTotalPages || storesTotalPages === 0}
                onClick={() => setStoresPage(storesPage + 1)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* --- ADD USER MODAL --- */}
      {showAddUserModal && (
        <div className="modal-overlay">
          <div className="modal-content animate-slide-up">
            <button className="modal-close" onClick={() => setShowAddUserModal(false)}><X size={20} /></button>
            <h3 className="modal-title">Create User Account</h3>
            <form onSubmit={handleAddUser}>
              <div className="form-group">
                <label>Role</label>
                <select 
                  className="form-control" 
                  value={newUser.role}
                  onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                >
                  <option value="user">Normal User (Customer)</option>
                  <option value="admin">System Administrator</option>
                  <option value="owner">Store Owner</option>
                </select>
              </div>

              <div className="form-group">
                <label>Name (20 - 60 chars)</label>
                <input 
                  type="text" 
                  className="form-control"
                  placeholder="e.g. Custom Administrator Account"
                  value={newUser.name}
                  onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                  minLength={20}
                  maxLength={60}
                  required
                />
              </div>

              <div className="form-group">
                <label>Email Address</label>
                <input 
                  type="email" 
                  className="form-control"
                  placeholder="e.g. customadmin@storerating.com"
                  value={newUser.email}
                  onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Address (Max 400 chars)</label>
                <textarea 
                  className="form-control"
                  placeholder="Full physical address..."
                  value={newUser.address}
                  onChange={(e) => setNewUser({ ...newUser, address: e.target.value })}
                  maxLength={400}
                  rows={2}
                  required
                />
              </div>

              <div className="form-group">
                <label>Password (8 - 16 chars, 1 uppercase, 1 special)</label>
                <input 
                  type="password" 
                  className="form-control"
                  placeholder="••••••••"
                  value={newUser.password}
                  onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                  minLength={8}
                  maxLength={16}
                  required
                />
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddUserModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create User</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- ADD STORE MODAL --- */}
      {showAddStoreModal && (
        <div className="modal-overlay">
          <div className="modal-content animate-slide-up">
            <button className="modal-close" onClick={() => setShowAddStoreModal(false)}><X size={20} /></button>
            <h3 className="modal-title">Register New Store</h3>
            <form onSubmit={handleAddStore}>
              <div className="form-group">
                <label>Store Name</label>
                <input 
                  type="text" 
                  className="form-control"
                  placeholder="e.g. Super Tech Market"
                  value={newStore.name}
                  onChange={(e) => setNewStore({ ...newStore, name: e.target.value })}
                  maxLength={100}
                  required
                />
              </div>

              <div className="form-group">
                <label>Store Email Address</label>
                <input 
                  type="email" 
                  className="form-control"
                  placeholder="e.g. contact@supertech.com"
                  value={newStore.email}
                  onChange={(e) => setNewStore({ ...newStore, email: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Store Physical Address (Max 400 chars)</label>
                <textarea 
                  className="form-control"
                  placeholder="Store full street location..."
                  value={newStore.address}
                  onChange={(e) => setNewStore({ ...newStore, address: e.target.value })}
                  maxLength={400}
                  rows={2}
                  required
                />
              </div>

              <div className="form-group">
                <label>Assign Store Owner (Optional)</label>
                <select 
                  className="form-control"
                  value={newStore.ownerId}
                  onChange={(e) => setNewStore({ ...newStore, ownerId: e.target.value })}
                >
                  <option value="">-- No Owner Assigned --</option>
                  {availableOwners.map((owner) => (
                    <option key={owner.id} value={owner.id}>
                      {owner.name} ({owner.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddStoreModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Store</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- USER DETAIL MODAL --- */}
      {userDetailModal && (
        <div className="modal-overlay">
          <div className="modal-content animate-slide-up" style={{ maxWidth: '500px' }}>
            <button className="modal-close" onClick={() => setUserDetailModal(null)}><X size={20} /></button>
            <h3 className="modal-title">User Account Details</h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block' }}>Name</label>
                <span style={{ fontSize: '16px', fontWeight: 600 }}>{userDetailModal.user.name}</span>
              </div>
              
              <div>
                <label style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block' }}>Email</label>
                <span style={{ fontSize: '15px' }}>{userDetailModal.user.email}</span>
              </div>

              <div>
                <label style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block' }}>Address</label>
                <span style={{ fontSize: '14px' }}>{userDetailModal.user.address}</span>
              </div>

              <div>
                <label style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block' }}>Role</label>
                <span className={`role-tag ${userDetailModal.user.role}`} style={{ display: 'inline-block', marginTop: '4px' }}>
                  {userDetailModal.user.role}
                </span>
              </div>

              <div>
                <label style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block' }}>Member Since</label>
                <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
                  {new Date(userDetailModal.user.created_at).toLocaleDateString()}
                </span>
              </div>

              {userDetailModal.user.role === 'owner' && (
                <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--glass-border)' }}>
                  <h4 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Building size={16} /> Managed Store
                  </h4>
                  {userDetailModal.store ? (
                    <div className="glass-panel" style={{ padding: '14px', background: 'rgba(255,255,255,0.02)' }}>
                      <div style={{ fontWeight: 600, fontSize: '14px' }}>{userDetailModal.store.name}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '4px 0 8px' }}>
                        {userDetailModal.store.address}
                      </div>
                      <div className="rating-badge">
                        <Star size={12} style={{ fill: 'currentColor' }} /> {userDetailModal.store.overall_rating} ({userDetailModal.store.total_ratings} reviews)
                      </div>
                    </div>
                  ) : (
                    <span style={{ fontSize: '13px', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                      No store is currently assigned to this owner.
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setUserDetailModal(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {/* --- STORE DETAIL MODAL --- */}
      {storeDetailModal && (
        <div className="modal-overlay">
          <div className="modal-content animate-slide-up" style={{ maxWidth: '650px' }}>
            <button className="modal-close" onClick={() => setStoreDetailModal(null)}><X size={20} /></button>
            <h3 className="modal-title">Store Details & Feedback</h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <h4 style={{ fontSize: '20px', fontWeight: 600 }}>{storeDetailModal.store.name}</h4>
                  <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>{storeDetailModal.store.email}</span>
                </div>
                <div className="rating-badge" style={{ fontSize: '16px', padding: '6px 12px' }}>
                  <Star size={16} style={{ fill: 'currentColor' }} /> {storeDetailModal.store.overall_rating}
                  <span style={{ fontSize: '12px', opacity: 0.8 }}>({storeDetailModal.store.total_ratings} reviews)</span>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block' }}>Address</label>
                <span style={{ fontSize: '14px' }}>{storeDetailModal.store.address}</span>
              </div>

              <div>
                <label style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'block' }}>Owner / Manager</label>
                {storeDetailModal.store.owner_name ? (
                  <span style={{ fontSize: '14px' }}>
                    {storeDetailModal.store.owner_name} ({storeDetailModal.store.owner_email})
                  </span>
                ) : (
                  <span style={{ fontSize: '13px', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                    No owner assigned to this store.
                  </span>
                )}
              </div>

              <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '16px' }}>
                <h4 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '12px' }}>Feedback History</h4>
                
                <div style={{ maxHeight: '250px', overflowY: 'auto', border: '1px solid var(--glass-border)', borderRadius: '6px' }}>
                  {storeDetailModal.reviews.length === 0 ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '14px' }}>
                      No ratings submitted for this store yet.
                    </div>
                  ) : (
                    storeDetailModal.reviews.map((rev) => (
                      <div key={rev.id} className="review-item">
                        <div className="review-meta">
                          <span className="review-user">{rev.user_name} ({rev.user_email})</span>
                          <span className="review-date">{new Date(rev.created_at).toLocaleDateString()}</span>
                        </div>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star 
                              key={s} 
                              size={14} 
                              className={`star ${s <= rev.rating ? 'filled' : ''}`} 
                            />
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setStoreDetailModal(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================================
   NORMAL USER DASHBOARD COMPONENT
   ========================================================================= */
function UserDashboard({ token, triggerAlert }: DashboardProps) {
  const [stores, setStores] = useState<StoreDetail[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [search, setSearch] = useState('');

  // Rating Modal
  const [selectedStore, setSelectedStore] = useState<StoreDetail | null>(null);
  const [hoveredStar, setHoveredStar] = useState<number>(0);
  const [selectedRating, setSelectedRating] = useState<number>(0);
  const [loadingRating, setLoadingRating] = useState(false);

  const fetchStores = async () => {
    try {
      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: '6',
        sortBy,
        sortOrder,
        search
      });
      const res = await fetch(`${API_URL}/stores?${queryParams}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setStores(data.data.stores);
        setTotalPages(data.data.pagination.totalPages);
      }
    } catch (err) {}
  };

  useEffect(() => {
    fetchStores();
  }, [page, sortBy, sortOrder, search]);

  const handleOpenRating = (store: StoreDetail) => {
    setSelectedStore(store);
    setSelectedRating(store.user_submitted_rating || 0);
  };

  const handleSubmitRating = async () => {
    if (selectedRating === 0 || !selectedStore) return;
    setLoadingRating(true);

    try {
      const res = await fetch(`${API_URL}/ratings`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ storeId: selectedStore.id, rating: selectedRating }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Failed to submit rating');
      }

      triggerAlert('success', 'Thank you for your rating!');
      setSelectedStore(null);
      fetchStores();
    } catch (err: any) {
      triggerAlert('error', err.message);
    } finally {
      setLoadingRating(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="welcome-section">
        <h2>Registered Stores</h2>
        <p>Search and submit feedback for restaurants, boutiques, and services.</p>
      </div>

      {/* Filter and Search */}
      <div className="filter-bar">
        <div className="search-input-wrapper">
          <Search size={18} />
          <input 
            type="text" 
            className="form-control" 
            placeholder="Search stores by name or address..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>

        <select 
          className="filter-select"
          value={`${sortBy}-${sortOrder}`}
          onChange={(e) => {
            const [field, order] = e.target.value.split('-');
            setSortBy(field);
            setSortOrder(order as 'asc' | 'desc');
            setPage(1);
          }}
        >
          <option value="name-asc">Store Name (A-Z)</option>
          <option value="name-desc">Store Name (Z-A)</option>
          <option value="overall_rating-desc">Rating: Highest First</option>
          <option value="overall_rating-asc">Rating: Lowest First</option>
          <option value="address-asc">Address (A-Z)</option>
        </select>
      </div>

      {/* Cards Grid */}
      <div className="stores-cards-grid">
        {stores.length === 0 ? (
          <div className="glass-panel" style={{ gridColumn: '1/-1', padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            No stores matched your filters.
          </div>
        ) : (
          stores.map((store) => (
            <div key={store.id} className="store-card glass-panel animate-slide-up">
              <div className="store-card-header">
                <h3 className="store-title">{store.name}</h3>
                <div className="rating-badge">
                  <Star size={13} style={{ fill: 'currentColor' }} /> 
                  <span>{store.overall_rating > 0 ? store.overall_rating : 'New'}</span>
                </div>
              </div>
              
              <p className="store-address">{store.address}</p>

              <div className="store-meta">
                <div className="user-score">
                  Your Rating:{' '}
                  <span>
                    {store.user_submitted_rating ? `${store.user_submitted_rating} ⭐` : 'Not Rated'}
                  </span>
                </div>
                
                <button 
                  className={`btn ${store.user_submitted_rating ? 'btn-secondary' : 'btn-primary'}`}
                  style={{ padding: '6px 14px', fontSize: '13px' }}
                  onClick={() => handleOpenRating(store)}
                >
                  {store.user_submitted_rating ? 'Modify Rating' : 'Rate Store'}
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      <div className="pagination-controls" style={{ marginTop: '40px' }}>
        <span className="pagination-info">
          Page {page} of {totalPages}
        </span>
        <div className="pagination-buttons">
          <button 
            className="pagination-btn" 
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            <ChevronLeft size={16} />
          </button>
          <button 
            className="pagination-btn" 
            disabled={page === totalPages || totalPages === 0}
            onClick={() => setPage(page + 1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* --- RATING INPUT MODAL --- */}
      {selectedStore && (
        <div className="modal-overlay">
          <div className="modal-content animate-slide-up" style={{ maxWidth: '440px' }}>
            <button className="modal-close" onClick={() => setSelectedStore(null)}><X size={20} /></button>
            <h3 className="modal-title" style={{ border: 'none', marginBottom: '10px' }}>Rate this Store</h3>
            <p style={{ fontWeight: 600, fontSize: '16px', marginBottom: '8px' }}>{selectedStore.name}</p>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '24px' }}>
              {selectedStore.address}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', padding: '10px 0' }}>
              <div className="stars-container" style={{ gap: '12px' }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star 
                    key={star}
                    size={36}
                    className={`star interactive ${star <= (hoveredStar || selectedRating) ? 'filled' : ''}`}
                    onMouseEnter={() => setHoveredStar(star)}
                    onMouseLeave={() => setHoveredStar(0)}
                    onClick={() => setSelectedRating(star)}
                  />
                ))}
              </div>
              <span style={{ fontSize: '16px', fontWeight: 600, color: 'var(--color-warning)' }}>
                {selectedRating === 1 && '1/5 - Terribly poor'}
                {selectedRating === 2 && '2/5 - Fairly average'}
                {selectedRating === 3 && '3/5 - Good service'}
                {selectedRating === 4 && '4/5 - Excellent experience'}
                {selectedRating === 5 && '5/5 - Outstanding quality!'}
                {selectedRating === 0 && 'Select a score above'}
              </span>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setSelectedStore(null)}>Cancel</button>
              <button 
                type="button" 
                className="btn btn-primary" 
                disabled={selectedRating === 0 || loadingRating}
                onClick={handleSubmitRating}
              >
                {loadingRating ? 'Submitting...' : 'Submit Rating'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================================
   STORE OWNER DASHBOARD COMPONENT
   ========================================================================= */
function OwnerDashboard({ token }: DashboardProps) {
  const [store, setStore] = useState<StoreDetail | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [message, setMessage] = useState<string>('');

  const [reviewsSortBy, setReviewsSortBy] = useState('created_at');
  const [reviewsSortOrder, setReviewsSortOrder] = useState<'asc' | 'desc'>('desc');

  const fetchDashboard = async () => {
    try {
      const queryParams = new URLSearchParams({
        sortBy: reviewsSortBy,
        sortOrder: reviewsSortOrder
      });
      const res = await fetch(`${API_URL}/owner/dashboard?${queryParams}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        if (data.data.store === null) {
          setMessage(data.message || 'No store is assigned.');
          setStore(null);
          setReviews([]);
        } else {
          setStore(data.data.store);
          setReviews(data.data.reviews);
          setMessage('');
        }
      }
    } catch (err) {}
  };

  useEffect(() => {
    fetchDashboard();
  }, [reviewsSortBy, reviewsSortOrder]);

  const toggleSort = (field: string) => {
    if (reviewsSortBy === field) {
      setReviewsSortOrder(reviewsSortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setReviewsSortBy(field);
      setReviewsSortOrder('desc');
    }
  };

  if (message) {
    return (
      <div className="glass-panel" style={{ padding: '40px', textAlign: 'center' }}>
        <h3 style={{ fontSize: '20px', marginBottom: '10px' }}>No Store Assigned</h3>
        <p style={{ color: 'var(--text-secondary)' }}>{message}</p>
        <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '8px' }}>
          Please contact the System Administrator to associate your owner profile with a retail store.
        </p>
      </div>
    );
  }

  if (!store) {
    return <div style={{ color: 'var(--text-secondary)' }}>Loading store dashboard...</div>;
  }

  return (
    <div className="animate-fade-in">
      <div className="welcome-section">
        <h2>Store Manager Portal</h2>
        <p>Monitor ratings and feedback submitted by consumers for your business.</p>
      </div>

      {/* Owner Store Stats */}
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))' }}>
        <div className="stat-card glass-panel">
          <div className="stat-icon"><Building size={28} /></div>
          <div className="stat-info">
            <h3>Store Details</h3>
            <p style={{ fontSize: '20px', fontWeight: 600, margin: '2px 0' }}>{store.name}</p>
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{store.address}</span>
          </div>
        </div>

        <div className="stat-card glass-panel">
          <div className="stat-icon"><Star size={28} /></div>
          <div className="stat-info">
            <h3>Average Score</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '4px' }}>
              <span style={{ fontSize: '32px', fontWeight: 700 }}>{store.overall_rating}</span>
              <span className="rating-badge">
                <Star size={12} style={{ fill: 'currentColor' }} /> {store.total_ratings} reviews
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Store Reviews list */}
      <div className="section-card glass-panel">
        <div className="section-header">
          <h3>Consumer Feedbacks</h3>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th className="sortable" onClick={() => toggleSort('user_name')}>
                  Reviewer Name <ArrowUpDown size={12} />
                </th>
                <th className="sortable" onClick={() => toggleSort('user_email')}>
                  Email <ArrowUpDown size={12} />
                </th>
                <th className="sortable" onClick={() => toggleSort('rating')}>
                  Rating <ArrowUpDown size={12} />
                </th>
                <th className="sortable" onClick={() => toggleSort('created_at')}>
                  Date Submitted <ArrowUpDown size={12} />
                </th>
              </tr>
            </thead>
            <tbody>
              {reviews.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    No reviews have been submitted for your store yet.
                  </td>
                </tr>
              ) : (
                reviews.map((rev) => (
                  <tr key={rev.id}>
                    <td style={{ fontWeight: 500 }}>{rev.user_name}</td>
                    <td>{rev.user_email}</td>
                    <td>
                      <div className="stars-container">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star 
                            key={s} 
                            size={14} 
                            className={`star ${s <= rev.rating ? 'filled' : ''}`} 
                          />
                        ))}
                      </div>
                    </td>
                    <td>{new Date(rev.created_at).toLocaleDateString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
