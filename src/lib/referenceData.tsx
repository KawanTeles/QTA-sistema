import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Category, Responsible } from '../types/database';
import { listCategories } from './api/categories';
import { listResponsibles } from './api/responsibles';

interface ReferenceDataValue {
  categories: Category[];
  responsibles: Responsible[];
  loading: boolean;
  reload: () => Promise<void>;
}

const ReferenceDataContext = createContext<ReferenceDataValue>({
  categories: [],
  responsibles: [],
  loading: true,
  reload: async () => {},
});

export function ReferenceDataProvider({ children }: { children: ReactNode }) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [responsibles, setResponsibles] = useState<Responsible[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    const [cats, resps] = await Promise.all([listCategories(), listResponsibles()]);
    setCategories(cats);
    setResponsibles(resps);
  }, []);

  useEffect(() => {
    setLoading(true);
    reload().finally(() => setLoading(false));
  }, [reload]);

  return (
    <ReferenceDataContext.Provider value={{ categories, responsibles, loading, reload }}>
      {children}
    </ReferenceDataContext.Provider>
  );
}

export function useReferenceData() {
  return useContext(ReferenceDataContext);
}
