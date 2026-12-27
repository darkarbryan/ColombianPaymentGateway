import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CheckoutResume } from '../features/checkout/CheckoutResume';
import { ProductPage } from '../pages/ProductPage';
import { ResultPage } from '../pages/ResultPage';

const seedProductId = '8f3c1a2e-4b6d-4e91-9c0a-1f2e3d4c5b6a';

export function AppRouter() {
  return (
    <BrowserRouter>
      <CheckoutResume />
      <Routes>
        <Route
          path="/"
          element={<Navigate to={`/products/${seedProductId}`} replace />}
        />
        <Route path="/products/:productId" element={<ProductPage />} />
        <Route path="/payments/:reference" element={<ResultPage />} />
      </Routes>
    </BrowserRouter>
  );
}
