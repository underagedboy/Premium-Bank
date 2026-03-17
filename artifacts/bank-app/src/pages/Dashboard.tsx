import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/hooks/use-toast";
import { Copy, ArrowUpRight, ArrowDownRight, LogOut, Clock, History, AlertTriangle, LockKeyhole } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function Dashboard() {
  const { accountNumber, name, isAuthenticated, logout } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const [balance, setBalance] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [depositOpen, setDepositOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [password, setPassword] = useState("");
  const [isTransacting, setIsTransacting] = useState(false);

  const [txPassword, setTxPassword] = useState("");
  const [recentTx, setRecentTx] = useState<any[] | null>(null);
  const [txLoading, setTxLoading] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      setLocation("/login");
      return;
    }

    fetchAccount();
  }, [isAuthenticated, accountNumber, setLocation]);

  const fetchAccount = async () => {
    try {
      const res = await fetch(`/api/accounts/${accountNumber}`);
      if (res.ok) {
        const data = await res.json();
        setBalance(data.balance);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    if (accountNumber) {
      navigator.clipboard.writeText(accountNumber.toString());
      toast({ title: "Copied!", description: "Account number copied to clipboard." });
    }
  };

  const handleDeposit = async () => {
    if (!amount || !password) return;
    setIsTransacting(true);
    try {
      const res = await fetch(`/api/accounts/${accountNumber}/deposit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: parseFloat(amount), password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Deposit failed");
      
      toast({ title: "Deposit Successful", description: `Deposited $${data.amount.toFixed(2)}` });
      setBalance(data.balanceAfter);
      setDepositOpen(false);
      resetForms();
      if (recentTx) loadTransactions();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setIsTransacting(false);
    }
  };

  const handleWithdraw = async () => {
    if (!amount || !password) return;
    setIsTransacting(true);
    try {
      const res = await fetch(`/api/accounts/${accountNumber}/withdraw`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: parseFloat(amount), password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Withdrawal failed");
      
      toast({ title: "Withdrawal Successful", description: `Withdrew $${data.amount.toFixed(2)}` });
      setBalance(data.balanceAfter);
      setWithdrawOpen(false);
      resetForms();
      if (recentTx) loadTransactions();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setIsTransacting(false);
    }
  };

  const loadTransactions = async () => {
    if (!txPassword) return;
    setTxLoading(true);
    try {
      const res = await fetch(`/api/accounts/${accountNumber}/transactions?password=${encodeURIComponent(txPassword)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load");
      setRecentTx(data.slice(0, 5));
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setTxLoading(false);
    }
  };

  const resetForms = () => {
    setAmount("");
    setPassword("");
  };

  const formatMoney = (val: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);

  if (!isAuthenticated) return null;

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <header className="glass-panel border-b border-white/5 px-6 py-4 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
            <Shield className="w-4 h-4 text-primary" />
          </div>
          <span className="font-display font-semibold tracking-wide text-lg">PremiumSuite</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted-foreground hidden sm:inline-block">Welcome back, {name}</span>
          <Button variant="ghost" size="sm" onClick={() => { logout(); setLocation("/"); }} className="gap-2 text-muted-foreground hover:text-destructive">
            <LogOut className="w-4 h-4" /> <span className="hidden sm:inline">Logout</span>
          </Button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 mt-8 space-y-6">
        {/* Main Balance Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel rounded-3xl p-8 md:p-12 relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/4 pointer-events-none" />
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 relative z-10">
            <div>
              <p className="text-sm text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-2">
                Available Balance
              </p>
              {isLoading ? (
                <div className="h-16 w-48 bg-white/5 animate-pulse rounded-xl" />
              ) : (
                <h1 className="text-5xl md:text-7xl font-mono font-bold tracking-tight text-white mb-4">
                  {balance !== null ? formatMoney(balance) : "$0.00"}
                </h1>
              )}
              
              <div className="inline-flex items-center gap-3 bg-black/40 border border-white/10 px-4 py-2 rounded-xl backdrop-blur-md">
                <span className="text-sm text-muted-foreground">Account</span>
                <span className="font-mono text-primary font-medium tracking-widest">{accountNumber}</span>
                <button onClick={handleCopy} className="text-muted-foreground hover:text-white transition-colors">
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex w-full md:w-auto gap-3">
              <Button size="lg" className="w-full md:w-auto gap-2" onClick={() => setDepositOpen(true)}>
                <ArrowDownRight className="w-5 h-5" /> Deposit
              </Button>
              <Button size="lg" variant="outline" className="w-full md:w-auto gap-2" onClick={() => setWithdrawOpen(true)}>
                <ArrowUpRight className="w-5 h-5" /> Withdraw
              </Button>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Transactions Area */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="md:col-span-2 glass-panel rounded-3xl p-6 md:p-8"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-display font-semibold flex items-center gap-2">
                <History className="w-5 h-5 text-primary" /> Recent Transactions
              </h2>
              <Link href="/transactions">
                <Button variant="ghost" size="sm">View All</Button>
              </Link>
            </div>

            {recentTx === null ? (
              <div className="bg-black/20 rounded-2xl p-6 text-center border border-white/5">
                <LockKeyhole className="w-8 h-8 text-muted-foreground mx-auto mb-3 opacity-50" />
                <p className="text-sm text-muted-foreground mb-4">Security verification required to view history.</p>
                <div className="flex max-w-xs mx-auto gap-2">
                  <Input 
                    type="password" 
                    placeholder="Enter password" 
                    value={txPassword} 
                    onChange={(e) => setTxPassword(e.target.value)} 
                    className="h-10"
                  />
                  <Button onClick={loadTransactions} disabled={txLoading || !txPassword} className="h-10">
                    {txLoading ? "Verifying..." : "Unlock"}
                  </Button>
                </div>
              </div>
            ) : recentTx.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">No recent transactions.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {recentTx.map((tx: any) => (
                  <div key={tx.id} className="flex items-center justify-between p-4 rounded-2xl bg-white/5 hover:bg-white/10 transition-colors border border-white/5">
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${tx.type === 'DEPOSIT' ? 'bg-success/20 text-success' : 'bg-destructive/20 text-destructive'}`}>
                        {tx.type === 'DEPOSIT' ? <ArrowDownRight className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                      </div>
                      <div>
                        <p className="font-medium">{tx.type === 'DEPOSIT' ? 'Deposit' : 'Withdrawal'}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {new Date(tx.timestamp).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-mono font-medium ${tx.type === 'DEPOSIT' ? 'text-success' : 'text-foreground'}`}>
                        {tx.type === 'DEPOSIT' ? '+' : '-'}{formatMoney(tx.amount)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>

          {/* Account Actions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="glass-panel rounded-3xl p-6 md:p-8 flex flex-col"
          >
            <h2 className="text-xl font-display font-semibold mb-6">Settings</h2>
            
            <div className="space-y-3 flex-1">
              <Link href="/transactions">
                <Button variant="outline" className="w-full justify-start gap-3 h-14">
                  <History className="w-5 h-5 text-muted-foreground" /> Full History
                </Button>
              </Link>
            </div>

            <div className="mt-8 pt-6 border-t border-white/10">
              <Link href="/delete">
                <Button variant="ghost" className="w-full justify-start gap-3 text-destructive hover:text-destructive hover:bg-destructive/10 h-14">
                  <AlertTriangle className="w-5 h-5" /> Delete Account
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </main>

      {/* Deposit Dialog */}
      <Dialog open={depositOpen} onOpenChange={(open) => { setDepositOpen(open); if(!open) resetForms(); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Make a Deposit</DialogTitle>
            <DialogDescription>Add funds to your account instantly.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Amount ($)</Label>
              <Input type="number" step="0.01" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} className="font-mono text-lg h-14" placeholder="0.00" />
            </div>
            <div className="space-y-2">
              <Label>Account Password</Label>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Required for verification" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDepositOpen(false)}>Cancel</Button>
            <Button onClick={handleDeposit} disabled={!amount || !password || isTransacting}>
              {isTransacting ? "Processing..." : "Confirm Deposit"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Withdraw Dialog */}
      <Dialog open={withdrawOpen} onOpenChange={(open) => { setWithdrawOpen(open); if(!open) resetForms(); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Withdraw Funds</DialogTitle>
            <DialogDescription>
              Current available balance: <span className="font-mono text-primary font-bold">{balance !== null ? formatMoney(balance) : "$0.00"}</span>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Amount ($)</Label>
              <Input type="number" step="0.01" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} className="font-mono text-lg h-14" placeholder="0.00" />
            </div>
            <div className="space-y-2">
              <Label>Account Password</Label>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Required for verification" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setWithdrawOpen(false)}>Cancel</Button>
            <Button onClick={handleWithdraw} disabled={!amount || !password || isTransacting}>
              {isTransacting ? "Processing..." : "Confirm Withdrawal"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Ensure Shield is imported correctly above since we added it inline. Let's add it to the top.
import { Shield } from "lucide-react";
