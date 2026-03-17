import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, AlertTriangle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function DeleteAccount() {
  const { accountNumber, isAuthenticated, logout } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [password, setPassword] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      setLocation("/login");
    }
  }, [isAuthenticated, setLocation]);

  const handleDelete = async () => {
    if (deleteConfirm !== "DELETE" || !password) return;
    
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/accounts/${accountNumber}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || "Failed to delete account");
      
      toast({ title: "Account Deleted", description: "Your account has been permanently closed." });
      logout();
      setLocation("/");
    } catch (error: any) {
      toast({ title: "Deletion Failed", description: error.message, variant: "destructive" });
    } finally {
      setIsDeleting(false);
    }
  };

  if (!isAuthenticated) return null;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 relative bg-background">
      <div className="absolute top-8 left-8 z-10">
        <Link href="/dashboard">
          <Button variant="ghost" size="sm" className="gap-2">
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Button>
        </Link>
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-panel p-8 md:p-10 rounded-3xl max-w-md w-full border-destructive/30 relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-destructive/5 pointer-events-none" />
        
        <div className="relative z-10">
          <div className="w-16 h-16 bg-destructive/20 rounded-full flex items-center justify-center mb-6 mx-auto">
            <AlertTriangle className="w-8 h-8 text-destructive" />
          </div>
          
          <div className="text-center mb-8">
            <h1 className="text-2xl font-display font-bold mb-2 text-white">Delete Account</h1>
            <p className="text-muted-foreground text-sm">
              This action is permanent and cannot be undone. All your data and transaction history will be erased.
            </p>
          </div>

          <div className="space-y-6">
            <div className="space-y-2">
              <Label className="text-destructive font-semibold">Type "DELETE" to confirm</Label>
              <Input 
                value={deleteConfirm} 
                onChange={(e) => setDeleteConfirm(e.target.value)} 
                placeholder="DELETE"
                className="border-destructive/30 focus-visible:ring-destructive focus-visible:border-destructive"
              />
            </div>

            <div className="space-y-2">
              <Label>Account Password</Label>
              <Input 
                type="password" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                placeholder="Enter your password" 
              />
            </div>

            <Button 
              variant="destructive" 
              className="w-full h-12 text-md mt-4" 
              disabled={deleteConfirm !== "DELETE" || !password || isDeleting}
              onClick={handleDelete}
            >
              {isDeleting ? "Deleting..." : "Permanently Delete Account"}
            </Button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
