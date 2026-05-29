import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Accountability from "./pages/Accountability";
import ContentEngine from "./pages/ContentEngine";
import Leads from "./pages/Leads";
import Intelligence from "./pages/Intelligence";
import Business from "./pages/Business";

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/streak"} component={Accountability} />
      <Route path={"/content"} component={ContentEngine} />
      <Route path={"/leads"} component={Leads} />
      <Route path={"/intelligence"} component={Intelligence} />
      <Route path={"/business"} component={Business} />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
