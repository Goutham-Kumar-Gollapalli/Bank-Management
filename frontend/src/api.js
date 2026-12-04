const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8091'
let csrfToken

export const formatMoney = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
}).format(Number(value) || 0)

async function getCsrfToken() {
  if (csrfToken) return csrfToken
  const response = await fetch(`${API_BASE_URL}/auth/csrf`, { credentials: 'include' })
  if (!response.ok) throw new Error('Could not establish a secure session. Check the backend connection.')
  const payload = await response.json()
  csrfToken = payload.token
  return csrfToken
}

async function request(path, options = {}) {
  const method = options.method || 'GET'
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...options.headers,
  }
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase())) {
    headers['X-XSRF-TOKEN'] = await getCsrfToken()
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers,
  })

  if (!response.ok) {
    let message = `Request failed (${response.status})`
    try {
      const payload = await response.json()
      message = payload.message || payload.detail || message
    } catch {
      // Keep the HTTP status message when the server does not return JSON.
    }
    const error = new Error(message)
    error.status = response.status
    throw error
  }

  const body = await response.text()
  return body ? JSON.parse(body) : null
}

export const bankApi = {
  auth: {
    currentUser: () => request('/auth/me'),
    register: (customer) =>
      request('/auth/register', { method: 'POST', body: JSON.stringify(customer) }),
    loginCustomer: async (credentials) => {
      const user = await request('/auth/customer/login', { method: 'POST', body: JSON.stringify(credentials) })
      csrfToken = undefined
      return user
    },
    loginStaff: async (credentials) => {
      const user = await request('/auth/staff/login', { method: 'POST', body: JSON.stringify(credentials) })
      csrfToken = undefined
      return user
    },
    staffStatus: () => request('/auth/staff/status'),
    logout: async () => {
      const result = await request('/auth/logout', { method: 'POST' })
      csrfToken = undefined
      return result
    },
  },
  customers: {
    list: () => request('/customer'),
    create: (customer) =>
      request('/customer', { method: 'POST', body: JSON.stringify(customer) }),
    update: (id, customer) =>
      request(`/customer/${id}`, { method: 'PUT', body: JSON.stringify(customer) }),
    delete: (id) => request(`/customer/${id}`, { method: 'DELETE' }),
  },
  accounts: {
    list: () => request('/account'),
    create: (account) =>
      request('/account', { method: 'POST', body: JSON.stringify(account) }),
    update: (id, account) =>
      request(`/account/${id}`, { method: 'PUT', body: JSON.stringify(account) }),
    delete: (id) => request(`/account/${id}`, { method: 'DELETE' }),
  },
  transactions: {
    list: () => request('/transaction'),
    findAccounts: (phone) =>
      request(`/transaction/accounts?phone=${encodeURIComponent(phone)}`),
    findRecipient: (phone) =>
      request(`/transaction/recipient-preview?phone=${encodeURIComponent(phone)}`),
    transfer: (transfer) =>
      request('/transaction/transfer', { method: 'POST', body: JSON.stringify(transfer) }),
  },
}
