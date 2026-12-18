import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import PrivacyPolicy from './pages/PrivacyPolicy'
import WorkingCapital from './pages/products/WorkingCapital'
import MerchantCashAdvance from './pages/products/MerchantCashAdvance'
import EquipmentFinancing from './pages/products/EquipmentFinancing'
import LineOfCredit from './pages/products/LineOfCredit'
import ApplyRedirect from './pages/Apply'

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/products/working-capital" element={<WorkingCapital />} />
        <Route path="/products/merchant-cash-advance" element={<MerchantCashAdvance />} />
        <Route path="/products/equipment-financing" element={<EquipmentFinancing />} />
        <Route path="/products/line-of-credit" element={<LineOfCredit />} />
        <Route path="/apply" element={<ApplyRedirect />} />
      </Routes>
    </Router>
  )
}

export default App
