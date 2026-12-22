import { Outlet } from "react-router-dom";
import { StoreProvider } from "./StoreContext";

export default function StoreRouteProvider() {
  return (
    <StoreProvider>
      <Outlet />
    </StoreProvider>
  );
}
