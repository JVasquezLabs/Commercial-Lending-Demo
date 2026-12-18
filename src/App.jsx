import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { StoreProvider } from '@/state/store'
import Landing from '@/pages/Landing'
import Apply from '@/pages/Apply'
import Lender from '@/pages/Lender'

export default function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/apply" element={<Apply />} />
          <Route path="/lender" element={<Lender />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </StoreProvider>
    </BrowserRouter>
  )
}
