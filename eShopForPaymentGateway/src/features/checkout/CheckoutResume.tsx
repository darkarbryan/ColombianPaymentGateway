import { useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import type { RootState } from '../../app/store';

/** On reload, sends a restored payment reference back to the result route. */
export function CheckoutResume() {
  const paymentReference = useSelector(
    (state: RootState) => state.checkout.paymentReference,
  );
  const resumeChecked = useRef(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (resumeChecked.current) {
      return;
    }
    resumeChecked.current = true;
    if (!paymentReference) {
      return;
    }
    const resultPath = `/payments/${paymentReference}`;
    if (location.pathname === resultPath) {
      return;
    }
    navigate(resultPath, { replace: true });
  }, [location.pathname, navigate, paymentReference]);

  return null;
}
