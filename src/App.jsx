import { Navigate, Route, Routes } from 'react-router'
import { isConfigured } from './services/api.js'
import { Backdrop } from './components/Backdrop.jsx'
import { Panel } from './components/Panel.jsx'
import { HomePage } from './pages/HomePage.jsx'
import { JoinPage } from './pages/JoinPage.jsx'
import { RoomPage } from './pages/RoomPage.jsx'

export default function App() {
  return (
    <>
      <Backdrop />
      {isConfigured ? (
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/join/:code?" element={<JoinPage />} />
          <Route path="/:view/:code" element={<RoomPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      ) : (
        <main className="screen">
          <Panel title="Falta configurar">
            <p>Esta versión se compiló sin la conexión a AWS. Revisa las variables VITE_ descritas en el README.</p>
          </Panel>
        </main>
      )}
    </>
  )
}
