import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from '../../app/store';
import { loadProduct } from './products-slice';

/** Loads the product shown on the product page. */
export function useProduct(productId: string) {
  const dispatch = useDispatch<AppDispatch>();
  const products = useSelector((state: RootState) => state.products);

  useEffect(() => {
    void dispatch(loadProduct(productId));
  }, [dispatch, productId]);

  return products;
}
