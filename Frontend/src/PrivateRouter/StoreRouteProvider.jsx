import { Outlet } from "react-router-dom";
import { StoreProvider } from "./StoreContext";
import SeoManager from "../Components/CommenComponents/SeoManager";

export default function StoreRouteProvider() {
  return (
    <StoreProvider>
      <SeoManager />
      <Outlet />
    </StoreProvider>
  );
}
