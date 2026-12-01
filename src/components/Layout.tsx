import { NavLink, Outlet } from 'react-router'
import { PAGES } from '@/pages'

export default function Layout() {
    return (
        <div className="page">
            <header>
                <h1>Analysis of the PISA 2025 study Results</h1>
                <nav className="navigation" aria-label="Pages">
                {PAGES.map((p) => (
                    <NavLink key={p.path} to={p.path} end>{p.label}</NavLink>
                ))}
            </nav>
            </header>
            <Outlet />
            <footer>
                <span>Source: OECD, PISA 2025 Results (Volume I)</span>
            </footer>
        </div>
    );
}


