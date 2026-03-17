import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Lock, ArrowDownRight, ArrowUpRight, Shield } from "lucide-react";
import { Input } from "@/components/ui/input";

export default function Transactions() {
  const { accountNumber, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const [password, setPassword] = useState("");
  const [transactions, setTransactions] = useState<any[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      setLocation("/login");
    }
  }, [isAuthenticated, setLocation]);

  const loadTransactions = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!password) return;
    
    setIsLoading(true);
    try {
      const res = await fetch(`/api/accounts/${accountNumber}/transactions?password=${encodeURIComponent(password)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Authentication failed");
      
      setTransactions(data);
    } catch (error: any) {
      toast({ title: "Access Denied", description: error.message, variant: "destructive" });
      setTransactions(null);
    } finally {
      setIsLoading(false);
    }
  };

  const formatMoney = (val: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);

  if (!isAuthenticated) return null;

  return (
    <div className="min-h-screen pb-20">
      <header className="glass-panel border-b border-white/5 px-6 py-4 flex items-center sticky top-0 z-40">
        <Link href="/dashboard">
          <Button variant="ghost" size="sm" className="gap-2 mr-4">
            <ArrowLeft className="w-4 h-4" /> Back
          </Button>
        </Link>
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-primary" />
          <span className="font-display font-semibold tracking-wide">Transaction History</span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 mt-8">
        {!transactions ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-panel rounded-3xl p-10 max-w-md mx-auto text-center mt-20"
          >
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <Lock className="w-8 h-8 text-primary" />
            </div>
            <h2 className="text-2xl font-display font-bold mb-2">Secure Access</h2>
            <p className="text-muted-foreground mb-8">Please enter your password to view your full transaction history.</p>
            
            <form onSubmit={loadTransactions} className="space-y-4">
              <Input 
                type="password" 
                placeholder="Account Password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12 text-center"
              />
              <Button type="submit" className="w-full h-12" disabled={isLoading || !password}>
                {isLoading ? "Verifying..." : "View History"}
              </Button>
            </form>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="glass-panel rounded-3xl overflow-hidden"
          >
            <div className="p-6 border-b border-white/5 flex justify-between items-center bg-white/5">
              <h2 className="font-display font-semibold text-xl">All Transactions</h2>
              <span className="text-sm text-muted-foreground font-mono">Account: {accountNumber}</span>
            </div>
            
            <div className="overflow-x-auto">
              {transactions.length === 0 ? (
                <div className="p-12 text-center text-muted-foreground">
                  No transactions found for this account.
                </div>
              ) : (
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-muted-foreground uppercase bg-black/20">
                    <tr>
                      <th className="px-6 py-4 font-medium">Date & Time</th>
                      <th className="px-6 py-4 font-medium">Type</th>
                      <th className="px-6 py-4 font-medium text-right">Amount</th>
                      <th className="px-6 py-4 font-medium text-right">Balance After</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {transactions.map((tx: any) => (
                      <tr key={tx.id} className="hover:bg-white/5 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap text-muted-foreground">
                          {new Date(tx.timestamp).toLocaleString()}
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium ${tx.type === 'DEPOSIT' ? 'bg-success/10 text-success' : 'bg-foreground/10 text-foreground'}`}>
                            {tx.type === 'DEPOSIT' ? <ArrowDownRight className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                            {tx.type}
                          </span>
                        </td>
                        <td className={`px-6 py-4 text-right font-mono font-medium ${tx.type === 'DEPOSIT' ? 'text-success' : ''}`}>
                          {tx.type === 'DEPOSIT' ? '+' : '-'}{formatMoney(tx.amount)}
                        </td>
                        <td className="px-6 py-4 text-right font-mono text-muted-foreground">
                          {formatMoney(tx.balanceAfter)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
}
