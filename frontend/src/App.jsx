import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import './App.css'
import DashboardLayout from './components/DashboardLayout'
import Accounts from './pages/Accounts'
import About from './pages/About'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Customers from './pages/Customers'
import Transactions from './pages/Transactions'
import CustomerPortal from './pages/CustomerPortal'
import RequireRole from './components/RequireRole'
import { AuthProvider } from './context/AuthContext'

const router = createBrowserRouter([
  {
    path: '/login',
    element: <Login role="CUSTOMER" />,
  },
  {
    path: '/signup',
    element: <Register />,
  },
  {
    path: '/register',
    element: <Navigate to="/signup" replace />,
  },
  {
    path: '/staff/login',
    element: <Login role="STAFF" />,
  },
  {
    path: '/portal',
    element: <RequireRole role="CUSTOMER"><CustomerPortal /></RequireRole>,
  },
  {
    path: '/',
    element: <RequireRole role="STAFF"><DashboardLayout /></RequireRole>,
    children: [
      { index: true, element: <Home /> },
      { path: 'customers', element: <Customers /> },
      { path: 'accounts', element: <Accounts /> },
      { path: 'transactions', element: <Transactions /> },
      { path: 'about', element: <About /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])

function App() {
  return <AuthProvider><RouterProvider router={router} /></AuthProvider>
}

export default App
