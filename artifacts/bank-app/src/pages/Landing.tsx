import { motion } from "framer-motion";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Shield, Zap, Lock } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden px-4">
      {/* Background elements */}
      <div className="absolute inset-0 bg-[url('/images/bg-abstract.png')] bg-cover bg-center opacity-20" />
      <div className="absolute top-1/4 -left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[128px]" />
      <div className="absolute bottom-1/4 -right-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[128px]" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="z-10 text-center max-w-3xl w-full"
      >
        <h1 className="text-5xl md:text-7xl font-display font-bold mb-6 text-glow">
          Premium Banking Suite
        </h1>
        <p className="text-xl text-muted-foreground mb-12 max-w-2xl mx-auto">
          Experience the future of finance with our secure, instant, and reliable banking platform. Designed for the modern elite.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-20">
          <Link href="/login">
            <Button size="lg" className="w-full sm:w-auto text-lg">
              Login to Account
            </Button>
          </Link>
          <Link href="/create">
            <Button size="lg" variant="outline" className="w-full sm:w-auto text-lg">
              Create Account
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="glass-panel p-6 rounded-2xl"
          >
            <Shield className="w-10 h-10 text-primary mb-4" />
            <h3 className="text-xl font-display font-semibold mb-2">Secure</h3>
            <p className="text-muted-foreground text-sm">
              Military-grade encryption for your peace of mind. Your assets are always protected.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="glass-panel p-6 rounded-2xl"
          >
            <Zap className="w-10 h-10 text-primary mb-4" />
            <h3 className="text-xl font-display font-semibold mb-2">Instant</h3>
            <p className="text-muted-foreground text-sm">
              Real-time processing. Deposits, withdrawals, and transfers happen in milliseconds.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="glass-panel p-6 rounded-2xl"
          >
            <Lock className="w-10 h-10 text-primary mb-4" />
            <h3 className="text-xl font-display font-semibold mb-2">Reliable</h3>
            <p className="text-muted-foreground text-sm">
              99.99% uptime guarantee. Access your funds whenever and wherever you need them.
            </p>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
