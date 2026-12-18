import Layout from "./Layout.jsx";
import Apply from "./Apply.jsx";
import BorrowerPortal from "./BorrowerPortal.jsx";
import { BrowserRouter as Router, Navigate, Route, Routes, useLocation } from 'react-router-dom';

const PAGES = {
    Apply: Apply,
    Portal: BorrowerPortal,
};

function _getCurrentPage(url) {
    if (url.endsWith('/')) {
        url = url.slice(0, -1);
    }
    let urlLastPart = url.split('/').pop();
    if (urlLastPart.includes('?')) {
        urlLastPart = urlLastPart.split('?')[0];
    }

    const pageName = Object.keys(PAGES).find(page => page.toLowerCase() === urlLastPart.toLowerCase());
    return pageName || Object.keys(PAGES)[0];
}

// Create a wrapper component that uses useLocation inside the Router context
function PagesContent() {
    const location = useLocation();
    const currentPage = _getCurrentPage(location.pathname);
    
    return (
        <Layout currentPageName={currentPage}>
            <Routes>            
                
                <Route path="/" element={<Navigate to="/apply" replace />} />
                <Route path="/apply" element={<Apply />} />
                <Route path="/home" element={<Navigate to="/apply" replace />} />
                <Route path="/portal" element={<BorrowerPortal />} />
                
            </Routes>
        </Layout>
    );
}

export default function Pages() {
    return (
        <Router basename={import.meta.env.BASE_URL}>
            <PagesContent />
        </Router>
    );
}
