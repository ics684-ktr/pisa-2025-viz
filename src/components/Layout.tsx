import { NavLink, Outlet } from 'react-router'
import { PAGES } from '@/pages'

export default function Layout() {
    return (
        <div className="page">
            <header>
                <h1>How much do 15-year-olds use AI for school work?</h1>
                <p>
                    Index of students' AI use at school (AIUSESCH), PISA 2025. 0 is the
                    OECD average. Hover over or click a country for details.
                </p>
            </header>
            <nav className="navigation" aria-label="Pages">
                {PAGES.map((p) => (
                    <NavLink key={p.path} to={p.path} end>{p.label}</NavLink>
                ))}
            </nav>
            <Outlet />
            <footer>
                <span>Source: OECD, PISA 2025 Results (Volume I)</span>
            </footer>
        </div>
    );
}


