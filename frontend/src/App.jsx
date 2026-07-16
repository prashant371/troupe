import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import Home from './pages/Home'
import CreateCharacter from './pages/CreateCharacter'
import EditCharacter from './pages/EditCharacter'
import CharacterDetail from './pages/CharacterDetail'
import ChatPage from './pages/ChatPage'
import Scenes from './pages/Scenes'
import Personas from './pages/Personas'
import Settings from './pages/Settings'
import Login from './pages/Login'
import Register from './pages/Register'
import { useAuth } from './context/AuthContext'
 
function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <div className="page-loading">Loading…</div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}
 
export default function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/" element={<Home />} />
        <Route path="/character/:id" element={<CharacterDetail />} />
        
        <Route path="/create-character" element={
          <ProtectedRoute>
            <CreateCharacter />
          </ProtectedRoute>
        } />
        <Route path="/edit-character/:id" element={
          <ProtectedRoute>
            <EditCharacter />
          </ProtectedRoute>
        } />
        <Route path="/chat/:id" element={
          <ProtectedRoute>
            <ChatPage />
          </ProtectedRoute>
        } />
        <Route path="/scenes" element={
          <ProtectedRoute>
            <Scenes />
          </ProtectedRoute>
        } />
        <Route path="/personas" element={
          <ProtectedRoute>
            <Personas />
          </ProtectedRoute>
        } />
        <Route path="/settings" element={<Settings />} />
        
        <Route path="*" element={
          <div className="page-wrapper">
            <div className="container">
              <div className="empty-state">
                <div className="empty-icon">🌌</div>
                <h3>404 — Page not found</h3>
                <a href="/" className="btn btn-primary">Go Home</a>
              </div>
            </div>
          </div>
        } />
      </Routes>
    </BrowserRouter>
  )
}
