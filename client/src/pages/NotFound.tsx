import { Link } from 'wouter';
import { AlertTriangle, ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-6 text-center">
      <AlertTriangle className="h-12 w-12 text-primary mb-4" />
      <h1 className="text-xl font-bold tracking-tight mb-2">404 - Page Not Found</h1>
      <p className="text-sm text-muted-foreground mb-6 max-w-xs">
        The agent endpoint or workspace you are trying to access does not exist.
      </p>
      <Link href="/">
        <button className="inline-flex items-center gap-2 bg-primary hover:bg-primary/90 text-background font-bold text-xs px-4 py-2.5 rounded transition-all duration-160 active:scale-95">
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Return to Command Center</span>
        </button>
      </Link>
    </div>
  );
}
