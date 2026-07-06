import { Link } from "wouter";
import { AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background text-foreground p-4">
      <div className="flex items-center gap-4 mb-4">
        <AlertCircle className="w-12 h-12 text-destructive" />
        <h1 className="text-4xl font-bold">404</h1>
      </div>
      <p className="text-xl mb-8 text-muted-foreground">Page not found</p>
      <Link href="/" className="px-6 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors font-medium shadow-[0_0_15px_rgba(0,229,204,0.3)]">
        Return to Dashboard
      </Link>
    </div>
  );
}
