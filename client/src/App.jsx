

import { useEffect, useMemo, useState } from 'react'
import API from './api/axios'
import './App.css'

const emptyEmployee = {
  firstName: '',
  lastName: '',
  email: '',
  department: '',
  designation: '',
  assignedAssets: [],
}

const emptyAsset = {
  serialNumber: '',
  name: '',
  category: 'Laptop',
  status: 'Available',
}

function App() {
  const [activeTab, setActiveTab] = useState(() => {
    return localStorage.getItem('employeePortalActiveTab') || 'dashboard'
  })

  const [employees, setEmployees] = useState([])
  const [assets, setAssets] = useState([])
  const [activities, setActivities] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const [search, setSearch] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('All')

  const [assetSearch, setAssetSearch] = useState('')
  const [assetStatusFilter, setAssetStatusFilter] = useState('All')
  const [assetCategoryFilter, setAssetCategoryFilter] = useState('All')

  const [activitySearch, setActivitySearch] = useState('')
  const [dashboardSearch, setDashboardSearch] = useState('')

  const [showEmployeeForm, setShowEmployeeForm] = useState(false)
  const [showAssetForm, setShowAssetForm] = useState(false)

  const [editingEmployee, setEditingEmployee] = useState(null)
  const [editingAsset, setEditingAsset] = useState(null)

  const [employeeForm, setEmployeeForm] = useState(emptyEmployee)
  const [assetForm, setAssetForm] = useState(emptyAsset)

  useEffect(() => {
    localStorage.setItem('employeePortalActiveTab', activeTab)
  }, [activeTab])

  // LOAD DATA
  const loadData = async () => {
    try {
      setLoading(true)
      setError('')

      const [employeeResponse, assetResponse, activityResponse] =
        await Promise.all([
          API.get('/employees'),
          API.get('/assets'),
          API.get('/activities'),
        ])

      setEmployees(employeeResponse.data)
      setAssets(assetResponse.data)

      setActivities(
        activityResponse.data.map((activity) => ({
          id: activity._id,
          message: activity.message,
          type: activity.type,
          time: activity.createdAt,
        }))
      )
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to load data. Check backend connection.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // ACTIVITY TRACKER
  const addActivity = async (message, type = 'info') => {
    try {
      const response = await API.post('/activities', {
        message,
        type,
      })

      const activity = {
        id: response.data._id,
        message: response.data.message,
        type: response.data.type,
        time: response.data.createdAt,
      }

      setActivities((previous) => [activity, ...previous])
    } catch (err) {
      console.error('Unable to save activity:', err)
    }
  }

  // EMPLOYEE FILTERS
  const departments = useMemo(
    () => [
      'All',
      ...new Set(employees.map((emp) => emp.department)),
    ],
    [employees]
  )

  const filteredEmployees = employees.filter((employee) => {
    const fullName =
      `${employee.firstName} ${employee.lastName}`.toLowerCase()

    const searchText = search.toLowerCase()

    const matchesSearch =
      fullName.includes(searchText) ||
      employee.email.toLowerCase().includes(searchText)

    const matchesDepartment =
      departmentFilter === 'All' ||
      employee.department === departmentFilter

    return matchesSearch && matchesDepartment
  })

  // ASSET COUNTS
  const availableAssets = assets.filter(
    (asset) => asset.status === 'Available'
  )

  const assignedAssets = assets.filter(
    (asset) => asset.status === 'Assigned'
  )

  // ASSET FILTERS
  const filteredAssets = assets.filter((asset) => {
    const matchesSearch =
      asset.name.toLowerCase().includes(assetSearch.toLowerCase()) ||
      asset.serialNumber.toLowerCase().includes(assetSearch.toLowerCase())

    const matchesStatus =
      assetStatusFilter === 'All' ||
      asset.status === assetStatusFilter

    const matchesCategory =
      assetCategoryFilter === 'All' ||
      asset.category === assetCategoryFilter

    return matchesSearch && matchesStatus && matchesCategory
  })

  // ACTIVITY FILTERS
  const filteredActivities = activities.filter((activity) =>
    activity.message
      .toLowerCase()
      .includes(activitySearch.toLowerCase())
  )

  // DASHBOARD SEARCH
  const dashboardResults = [
    ...employees
      .filter((employee) => {
        const text = dashboardSearch.toLowerCase()

        return (
          `${employee.firstName} ${employee.lastName}`
            .toLowerCase()
            .includes(text) ||
          employee.email.toLowerCase().includes(text)
        )
      })
      .map((employee) => ({
        id: employee._id,
        name: `${employee.firstName} ${employee.lastName}`,
        detail: employee.email,
        type: 'Employee',
      })),

    ...assets
      .filter((asset) => {
        const text = dashboardSearch.toLowerCase()

        return (
          asset.name.toLowerCase().includes(text) ||
          asset.serialNumber.toLowerCase().includes(text)
        )
      })
      .map((asset) => ({
        id: asset._id,
        name: asset.name,
        detail: asset.serialNumber,
        type: 'Asset',
      })),
  ]

  // EMPLOYEE FORM
  const openAddEmployee = () => {
    setEditingEmployee(null)
    setEmployeeForm(emptyEmployee)
    setShowEmployeeForm(true)
    setError('')
  }

  const openEditEmployee = (employee) => {
    setEditingEmployee(employee._id)

    setEmployeeForm({
      firstName: employee.firstName,
      lastName: employee.lastName,
      email: employee.email,
      department: employee.department,
      designation: employee.designation,
      assignedAssets: (employee.assignedAssets || []).map(
        (asset) => asset._id || asset
      ),
    })

    setShowEmployeeForm(true)
    setError('')
  }

  // ASSET FORM
  const openAddAsset = () => {
    setEditingAsset(null)
    setAssetForm(emptyAsset)
    setShowAssetForm(true)
    setError('')
  }

  const openEditAsset = (asset) => {
    setEditingAsset(asset._id)

    setAssetForm({
      serialNumber: asset.serialNumber,
      name: asset.name,
      category: asset.category,
      status: asset.status,
    })

    setShowAssetForm(true)
    setError('')
  }

  // FIND ASSIGNED EMPLOYEE
  const getAssignedEmployee = (assetId) => {
    return employees.find((employee) =>
      (employee.assignedAssets || []).some(
        (asset) => (asset._id || asset) === assetId
      )
    )
  }

  // SAVE EMPLOYEE
  const saveEmployee = async (event) => {
    event.preventDefault()

    if (
      !employeeForm.firstName.trim() ||
      !employeeForm.lastName.trim() ||
      !employeeForm.email.trim() ||
      !employeeForm.department.trim() ||
      !employeeForm.designation.trim()
    ) {
      setError('Please fill in all employee fields.')
      return
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!emailPattern.test(employeeForm.email)) {
      setError('Please enter a valid email address.')
      return
    }

    try {
      setSaving(true)
      setError('')

      const employeeName =
        `${employeeForm.firstName} ${employeeForm.lastName}`

      if (editingEmployee) {
        await API.put(
          `/employees/${editingEmployee}`,
          employeeForm
        )

        addActivity(`Updated employee: ${employeeName}`, 'employee')
      } else {
        await API.post('/employees', employeeForm)

        addActivity(`Added employee: ${employeeName}`, 'employee')
      }

      setShowEmployeeForm(false)
      setEmployeeForm(emptyEmployee)
      setEditingEmployee(null)

      await loadData()
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to save employee.'
      )
    } finally {
      setSaving(false)
    }
  }

  // DELETE EMPLOYEE
  const deleteEmployee = async (id) => {
    const employee = employees.find((item) => item._id === id)

    if (!employee) return

    if (!window.confirm('Are you sure you want to delete this employee?')) {
      return
    }

    try {
      setError('')

      await API.delete(`/employees/${id}`)

      addActivity(
        `Deleted employee: ${employee.firstName} ${employee.lastName}`,
        'employee'
      )

      await loadData()
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to delete employee.'
      )
    }
  }

  // SAVE ASSET
  const saveAsset = async (event) => {
    event.preventDefault()

    if (
      !assetForm.serialNumber.trim() ||
      !assetForm.name.trim()
    ) {
      setError('Please fill in all asset fields.')
      return
    }

    try {
      setSaving(true)
      setError('')

      if (editingAsset) {
        await API.put(`/assets/${editingAsset}`, assetForm)

        addActivity(`Updated asset: ${assetForm.name}`, 'asset')
      } else {
        await API.post('/assets', assetForm)

        addActivity(`Added asset: ${assetForm.name}`, 'asset')
      }

      setShowAssetForm(false)
      setAssetForm(emptyAsset)
      setEditingAsset(null)

      await loadData()
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to save asset.'
      )
    } finally {
      setSaving(false)
    }
  }

  // DELETE ASSET
  const deleteAsset = async (id) => {
    const asset = assets.find((item) => item._id === id)

    if (!window.confirm('Are you sure you want to delete this asset?')) {
      return
    }

    try {
      setError('')

      await API.delete(`/assets/${id}`)

      addActivity(
        `Deleted asset: ${asset?.name || 'Unknown Asset'}`,
        'asset'
      )

      await loadData()
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to delete asset.'
      )
    }
  }

  // MAIN UI
  return (
    <div className="app">
      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">EP</div>

          <div>
            <h2>Employee Portal</h2>
            <span>Management System</span>
          </div>
        </div>

        <p className="menu-heading">MAIN MENU</p>

        <button
          className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          <span>📊</span>
          Dashboard
        </button>

        <button
          className={`nav-item ${activeTab === 'employees' ? 'active' : ''}`}
          onClick={() => setActiveTab('employees')}
        >
          <span>👥</span>
          Employee Directory
        </button>

        <button
          className={`nav-item ${activeTab === 'assets' ? 'active' : ''}`}
          onClick={() => setActiveTab('assets')}
        >
          <span>💻</span>
          Asset Management
        </button>

        <button
          className={`nav-item ${activeTab === 'activity' ? 'active' : ''}`}
          onClick={() => setActiveTab('activity')}
        >
          <span>🕒</span>
          Recent Activity
        </button>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">
        {/* TOPBAR */}
        <header className="topbar">
          <div>
            <p className="breadcrumb">Workspace / Management</p>

            <h1>
              {activeTab === 'dashboard'
                ? 'Dashboard'
                : activeTab === 'employees'
                  ? 'Employee Directory'
                  : activeTab === 'assets'
                    ? 'Asset Management'
                    : 'Recent Activity'}
            </h1>

            <p className="page-description">
              {activeTab === 'dashboard'
                ? 'Welcome to your employee management dashboard.'
                : activeTab === 'employees'
                  ? 'Manage your team and employee information.'
                  : activeTab === 'assets'
                    ? 'Manage company hardware and asset assignments.'
                    : 'View the latest employee and asset updates.'}
            </p>
          </div>

          <div className="topbar-right">
            <span className="online-dot"></span>
            System Online
          </div>
        </header>

        {/* ERROR MESSAGE */}
        {error && (
          <div className="error-message">
            <span>{error}</span>
            <button onClick={() => setError('')}>✕</button>
          </div>
        )}

        {loading ? (
          <div className="loading">Loading portal data...</div>
        ) : (
          <>
            {/* DASHBOARD */}
            {activeTab === 'dashboard' && (
              <>
                <div className="dashboard-search">
                  <input
                    type="search"
                    placeholder="Search employees, email, assets or serial number..."
                    value={dashboardSearch}
                    onChange={(e) => setDashboardSearch(e.target.value)}
                  />
                </div>

                {dashboardSearch.trim() !== '' && (
                  <div className="dashboard-search-results">
                    {dashboardResults.length > 0 ? (
                      dashboardResults.map((item) => (
                        <div
                          className="dashboard-result-item"
                          key={`${item.type}-${item.id}`}
                        >
                          <strong>{item.name}</strong>
                          <span>{item.detail}</span>
                          <small>{item.type}</small>
                        </div>
                      ))
                    ) : (
                      <p>No matching results found.</p>
                    )}
                  </div>
                )}

                <section className="stats-grid">
                  <div className="stat-card">
                    <div className="stat-icon blue">👥</div>
                    <p>Total Employees</p>
                    <h2>{employees.length}</h2>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon purple">📦</div>
                    <p>Assigned Assets</p>
                    <h2>{assignedAssets.length}</h2>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon green">💻</div>
                    <p>Total Assets</p>
                    <h2>{assets.length}</h2>
                  </div>

                  <div className="stat-card">
                    <div className="stat-icon orange">✓</div>
                    <p>Available Assets</p>
                    <h2>{availableAssets.length}</h2>
                  </div>
                </section>
              </>
            )}

            {/* EMPLOYEE DIRECTORY */}
            {activeTab === 'employees' && (
              <section className="content-card">
                <div className="section-header">
                  <div>
                    <h2>All Employees</h2>
                    <p>Manage your company employee information</p>
                  </div>

                  <button
                    className="primary-button"
                    onClick={openAddEmployee}
                  >
                    + Add Employee
                  </button>
                </div>

                <div className="filters">
                  <input
                    type="search"
                    placeholder="Search employee name or email..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />

                  <select
                    value={departmentFilter}
                    onChange={(event) =>
                      setDepartmentFilter(event.target.value)
                    }
                  >
                    {departments.map((department) => (
                      <option key={department} value={department}>
                        {department === 'All'
                          ? 'All Departments'
                          : department}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>EMPLOYEE</th>
                        <th>EMAIL</th>
                        <th>DEPARTMENT</th>
                        <th>DESIGNATION</th>
                        <th>ASSETS</th>
                        <th>ACTIONS</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredEmployees.map((employee) => (
                        <tr key={employee._id}>
                          <td>
                            <div className="employee-name">
                              <div className="employee-avatar">
                                {employee.firstName.charAt(0).toUpperCase()}
                              </div>

                              <strong>
                                {employee.firstName} {employee.lastName}
                              </strong>
                            </div>
                          </td>

                          <td>{employee.email}</td>
                          <td>{employee.department}</td>
                          <td>{employee.designation}</td>

                          <td>
                            {(employee.assignedAssets || []).length}
                          </td>

                          <td>
                            <div className="action-buttons">
                              <button
                                className="edit-button"
                                onClick={() => openEditEmployee(employee)}
                              >
                                Edit
                              </button>

                              <button
                                className="delete-button"
                                onClick={() => deleteEmployee(employee._id)}
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}

                      {filteredEmployees.length === 0 && (
                        <tr>
                          <td colSpan="6" className="empty-state">
                            No employees found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* ASSET MANAGEMENT */}
            {activeTab === 'assets' && (
              <section className="content-card">
                <div className="section-header">
                  <div>
                    <h2>Company Assets</h2>
                    <p>Track and manage company hardware inventory</p>
                  </div>

                  <button
                    className="primary-button"
                    onClick={openAddAsset}
                  >
                    + Add Asset
                  </button>
                </div>

                <div className="asset-summary">
                  <div className="filters">
                    <input
                      type="search"
                      placeholder="Search asset name or serial number..."
                      value={assetSearch}
                      onChange={(e) => setAssetSearch(e.target.value)}
                    />

                    <select
                      value={assetStatusFilter}
                      onChange={(e) =>
                        setAssetStatusFilter(e.target.value)
                      }
                    >
                      <option value="All">All Statuses</option>
                      <option value="Available">Available</option>
                      <option value="Assigned">Assigned</option>
                      <option value="In Repair">In Repair</option>
                      <option value="Returned">Returned</option>
                    </select>

                    <select
                      value={assetCategoryFilter}
                      onChange={(e) =>
                        setAssetCategoryFilter(e.target.value)
                      }
                    >
                      <option value="All">All Categories</option>
                      <option value="Laptop">Laptop</option>
                      <option value="Monitor">Monitor</option>
                      <option value="Headphones">Headphones</option>
                      <option value="Keyboard">Keyboard</option>
                      <option value="Mouse">Mouse</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <span>Total Assets</span>
                    <strong>{assets.length}</strong>
                  </div>

                  <div>
                    <span>Available</span>
                    <strong>{availableAssets.length}</strong>
                  </div>

                  <div>
                    <span>Assigned</span>
                    <strong>{assignedAssets.length}</strong>
                  </div>
                </div>

                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>SERIAL NUMBER</th>
                        <th>ASSET NAME</th>
                        <th>CATEGORY</th>
                        <th>STATUS</th>
                        <th>ASSIGNED EMPLOYEE</th>
                        <th>ACTIONS</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredAssets.map((asset) => {
                        const assignedEmployee =
                          getAssignedEmployee(asset._id)

                        return (
                          <tr key={asset._id}>
                            <td>{asset.serialNumber}</td>

                            <td>
                              <strong>{asset.name}</strong>
                            </td>

                            <td>{asset.category}</td>

                            <td>
                              <span
                                className={`status-badge ${asset.status.toLowerCase().replace(' ', '-')}`}
                              >
                                {asset.status}
                              </span>
                            </td>

                            <td>
                              {assignedEmployee
                                ? `${assignedEmployee.firstName} ${assignedEmployee.lastName}`
                                : '—'}
                            </td>

                            <td>
                              <div className="action-buttons">
                                <button
                                  className="edit-button"
                                  onClick={() => openEditAsset(asset)}
                                >
                                  Edit
                                </button>

                                <button
                                  className="delete-button"
                                  onClick={() => deleteAsset(asset._id)}
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}

                      {filteredAssets.length === 0 && (
                        <tr>
                          <td colSpan="6" className="empty-state">
                            {assets.length === 0
                              ? 'No assets found. Add your first asset.'
                              : 'No assets match your search or filters.'}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* RECENT ACTIVITY */}
            {activeTab === 'activity' && (
              <section className="content-card activity-section">
                <div className="section-header">
                  <div>
                    <h2>Recent Activity</h2>
                    <p>Latest employee and asset updates</p>
                  </div>

                  <span className="activity-count">
                    {activities.length} activities
                  </span>
                </div>

                <div className="filters">
                  <input
                    type="search"
                    placeholder="Search activities..."
                    value={activitySearch}
                    onChange={(e) => setActivitySearch(e.target.value)}
                  />
                </div>

                {filteredActivities.length === 0 ? (
                  <p className="empty-state">
                    {activities.length === 0
                      ? 'No recent activities yet.'
                      : 'No matching activities found.'}
                  </p>
                ) : (
                  <div className="activity-list">
                    {filteredActivities.map((activity) => (
                      <div
                        className="activity-item"
                        key={activity.id}
                      >
                        <div className={`activity-icon ${activity.type}`}>
                          {activity.type === 'employee' ? '👤' : '💻'}
                        </div>

                        <div className="activity-details">
                          <strong className="activity-message">
                            {activity.message}
                          </strong>

                          <span className="activity-date">
                            {new Date(activity.time).toLocaleDateString(
                              'en-GB'
                            )}
                          </span>

                          <span className="activity-time">
                            {new Date(activity.time).toLocaleTimeString(
                              'en-US',
                              {
                                hour: '2-digit',
                                minute: '2-digit',
                                hour12: true,
                              }
                            )}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </main>

      {/* EMPLOYEE MODAL */}
      {showEmployeeForm && (
        <div className="modal-overlay">
          <form className="modal" onSubmit={saveEmployee}>
            <div className="modal-header">
              <div>
                <h2>
                  {editingEmployee ? 'Edit Employee' : 'Add Employee'}
                </h2>
                <p>Enter employee details below</p>
              </div>

              <button
                type="button"
                className="close-button"
                onClick={() => setShowEmployeeForm(false)}
              >
                ✕
              </button>
            </div>

            <div className="form-grid">
              <label>
                First Name
                <input
                  required
                  value={employeeForm.firstName}
                  onChange={(e) =>
                    setEmployeeForm({
                      ...employeeForm,
                      firstName: e.target.value,
                    })
                  }
                  placeholder="Enter first name"
                />
              </label>

              <label>
                Last Name
                <input
                  required
                  value={employeeForm.lastName}
                  onChange={(e) =>
                    setEmployeeForm({
                      ...employeeForm,
                      lastName: e.target.value,
                    })
                  }
                  placeholder="Enter last name"
                />
              </label>

              <label className="full-width">
                Email Address
                <input
                  required
                  type="email"
                  value={employeeForm.email}
                  onChange={(e) =>
                    setEmployeeForm({
                      ...employeeForm,
                      email: e.target.value,
                    })
                  }
                  placeholder="employee@company.com"
                />
              </label>

              <label>
                Department
                <input
                  required
                  value={employeeForm.department}
                  onChange={(e) =>
                    setEmployeeForm({
                      ...employeeForm,
                      department: e.target.value,
                    })
                  }
                  placeholder="e.g. Engineering"
                />
              </label>

              <label>
                Designation
                <input
                  required
                  value={employeeForm.designation}
                  onChange={(e) =>
                    setEmployeeForm({
                      ...employeeForm,
                      designation: e.target.value,
                    })
                  }
                  placeholder="e.g. Developer"
                />
              </label>

              <label className="full-width">
                Assign Available Assets
                <select
                  multiple
                  value={employeeForm.assignedAssets}
                  onChange={(e) =>
                    setEmployeeForm({
                      ...employeeForm,
                      assignedAssets: Array.from(
                        e.target.selectedOptions,
                        (option) => option.value
                      ),
                    })
                  }
                >
                  {assets
                    .filter(
                      (asset) =>
                        asset.status === 'Available' ||
                        employeeForm.assignedAssets.includes(asset._id)
                    )
                    .map((asset) => (
                      <option key={asset._id} value={asset._id}>
                        {asset.name} - {asset.serialNumber}
                      </option>
                    ))}
                </select>

                <small>Hold Ctrl to select multiple assets.</small>
              </label>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setShowEmployeeForm(false)}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary-button"
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save Employee'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ASSET MODAL */}
      {showAssetForm && (
        <div className="modal-overlay">
          <form className="modal" onSubmit={saveAsset}>
            <div className="modal-header">
              <div>
                <h2>
                  {editingAsset ? 'Edit Asset' : 'Add New Asset'}
                </h2>
                <p>Enter hardware inventory details</p>
              </div>

              <button
                type="button"
                className="close-button"
                onClick={() => setShowAssetForm(false)}
              >
                ✕
              </button>
            </div>

            <div className="form-grid">
              <label className="full-width">
                Serial Number
                <input
                  required
                  value={assetForm.serialNumber}
                  onChange={(e) =>
                    setAssetForm({
                      ...assetForm,
                      serialNumber: e.target.value,
                    })
                  }
                  placeholder="Enter serial number"
                />
              </label>

              <label className="full-width">
                Asset Name
                <input
                  required
                  value={assetForm.name}
                  onChange={(e) =>
                    setAssetForm({
                      ...assetForm,
                      name: e.target.value,
                    })
                  }
                  placeholder="e.g. Dell Laptop"
                />
              </label>

              <label>
                Category
                <select
                  value={assetForm.category}
                  onChange={(e) =>
                    setAssetForm({
                      ...assetForm,
                      category: e.target.value,
                    })
                  }
                >
                  <option>Laptop</option>
                  <option>Monitor</option>
                  <option>Headphones</option>
                  <option>Keyboard</option>
                  <option>Mouse</option>
                  <option>Other</option>
                </select>
              </label>

              <label>
                Status
                <select
                  value={assetForm.status}
                  onChange={(e) =>
                    setAssetForm({
                      ...assetForm,
                      status: e.target.value,
                    })
                  }
                >
                  <option>Available</option>
                  <option>In Repair</option>
                  <option>Returned</option>
                  {editingAsset && assetForm.status === 'Assigned' && (
                    <option>Assigned</option>
                  )}
                </select>
              </label>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setShowAssetForm(false)}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary-button"
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save Asset'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export default App
