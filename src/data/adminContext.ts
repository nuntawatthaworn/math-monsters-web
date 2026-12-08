import { createContext, useContext } from 'react';

/** true for a signed-in user whose role is 'admin'; provided by App */
export const AdminContext = createContext(false);
export const useIsAdmin = () => useContext(AdminContext);
