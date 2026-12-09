import { BrowserRouter, Link, Navigate, NavLink, Route, Routes } from 'react-router-dom'
import LandingPage from './pages/LandingPage.jsx'
import StudioPage from './pages/StudioPage.jsx'
import ApplicationsGallery from './pages/ApplicationsGallery.jsx'
import ApplicationDetail from './pages/ApplicationDetail.jsx'

const navClass = ({ isActive }) =>
  `rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${
    isActive ? 'bg-accent text-black' : 'text-slate-300 hover:bg-panel2 hover:text-slate-50'
  }`

export default function App() {
  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col bg-ink text-slate-200">
        <header className="sticky top-0 z-20 border-b border-line bg-panel/95 backdrop-blur">
          <div className="flex flex-wrap items-center gap-3 px-4 py-2.5 lg:px-6">
            <Link to="/" className="flex items-center gap-3">
              <img src="/logo.svg" alt="ShaftScope logo" className="h-9 w-9 rounded-[10px]" />
              <div>
                <div className="text-[16px] font-extrabold leading-tight tracking-tight text-slate-50">
                  Shaft<span className="text-accent">Scope</span>
                </div>
                <p className="hidden text-[11px] leading-tight text-slate-500 sm:block">Interactive shaft FEA — see stress happen</p>
              </div>
            </Link>

            <nav className="ml-auto flex items-center gap-1.5">
              <NavLink to="/" end className={navClass}>Home</NavLink>
              <NavLink to="/analyze-load" className={navClass}>Analyze Load</NavLink>
              <NavLink to="/applications" className={navClass}>Applications</NavLink>
            </nav>
          </div>
        </header>

        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/analyze-load" element={<StudioPage />} />
          <Route path="/applications" element={<ApplicationsGallery />} />
          <Route path="/applications/:id" element={<ApplicationDetail />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}
