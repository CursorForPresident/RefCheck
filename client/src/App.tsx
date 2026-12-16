import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { AnimatePresence, motion } from "framer-motion";
import { Route, Switch, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { MotionLayer } from "./motion/MotionLayer";
import Admin from "./pages/Admin";
import Home from "./pages/Home";
import Legal from "./pages/Legal";
import Test from "./pages/Test";

function Router() {
  const [location] = useLocation();
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ type: "spring", stiffness: 280, damping: 30, mass: 0.8 }}
      >
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/test" component={Test} />
          <Route path="/admin" component={Admin} />
          <Route path="/impressum"><Legal kind="impressum" /></Route>
          <Route path="/datenschutz"><Legal kind="datenschutz" /></Route>
          <Route path="/404" component={NotFound} />
          <Route component={NotFound} />
        </Switch>
      </motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster theme="light" />
          <MotionLayer />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
