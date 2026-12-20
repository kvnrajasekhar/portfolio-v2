import { useState } from "react";
import { useLocation } from "react-router-dom";
import { AboutFooterContext } from "../context/AboutFooterContext";
import AnimatedRoutes from "../AnimatedRoutes";
import PreFooter from "./PreFooter";
import MasterFooter from "./footer/MasterFooter";

export default function SiteContent() {
  const { pathname } = useLocation();
  const [showFooter, setShowFooter] = useState(false);
  const visible = pathname !== "/about" || showFooter;
  return (
    <AboutFooterContext.Provider value={{ showFooter, setShowFooter }}>
      <AnimatedRoutes />
      <div id="site-footer" hidden={!visible}>
        {visible && <><PreFooter /><MasterFooter /></>}
      </div>
    </AboutFooterContext.Provider>
  );
}
