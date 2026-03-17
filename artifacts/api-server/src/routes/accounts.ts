import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db } from "@workspace/db";
import { accountsTable, transactionsTable } from "@workspace/db/schema";
import {
    CreateAccountBody,
    AuthenticateAccountBody,
    AuthenticateAccountParams,
    GetAccountParams,
    DeleteAccountParams,
    DeleteAccountBody,
    DepositParams,
    DepositBody,
    WithdrawParams,
    WithdrawBody,
    GetTransactionsParams,
    GetTransactionsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

/* Simple hash: SHA-256 equivalent via crypto (Node built-in) */
import { createHash } from "crypto";

function hashPassword(password: string): string {
    return createHash("sha256").update(password).digest("hex");
}

function toAccountResponse(acc: typeof accountsTable.$inferSelect) {
    return {
        accountNumber: acc.accountNumber,
        name: acc.name,
        balance: acc.balance,
        createdAt: acc.createdAt.toISOString(),
    };
}

function toTransactionResponse(tx: typeof transactionsTable.$inferSelect) {
    return {
        id: tx.id,
        accountNumber: tx.accountNumber,
        type: tx.type,
        amount: tx.amount,
        balanceAfter: tx.balanceAfter,
        createdAt: tx.createdAt.toISOString(),
    };
}

function nextAccountNumber(): number {
    return 100000 + Math.floor(Math.random() * 900000);
}

/* GET /api/accounts — list all active accounts */
router.get("/", async (_req, res) => {
    try {
        const accounts = await db.select().from(accountsTable).where(eq(accountsTable.active, true));
        res.json(accounts.map(toAccountResponse));
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "internal_error", message: "Database error" });
    }
});

/* POST /api/accounts — create account */
router.post("/", async (req, res) => {
    const parsed = CreateAccountBody.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: "validation_error", message: parsed.error.message });
        return;
    }
    const { name, password, initialDeposit } = parsed.data;

    try {
        /* Generate unique account number */
        let accountNumber = nextAccountNumber();
        let attempts = 0;
        while (attempts < 10) {
            const existing = await db.select({ id: accountsTable.id })
                .from(accountsTable)
                .where(eq(accountsTable.accountNumber, accountNumber));
            if (existing.length === 0) break;
            accountNumber = nextAccountNumber();
            attempts++;
        }

        const [account] = await db.insert(accountsTable).values({
            accountNumber,
            name,
            passwordHash: hashPassword(password),
            balance: initialDeposit ?? 0,
            active: true,
        }).returning();

        /* Log initial deposit if any */
        if ((initialDeposit ?? 0) > 0) {
            await db.insert(transactionsTable).values({
                accountNumber,
                type: "DEPOSIT",
                amount: initialDeposit!,
                balanceAfter: initialDeposit!,
            });
        }

        res.status(201).json(toAccountResponse(account));
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "internal_error", message: "Failed to create account" });
    }
});

/* GET /api/accounts/:accountNumber */
router.get("/:accountNumber", async (req, res) => {
    const parsed = GetAccountParams.safeParse({ accountNumber: Number(req.params.accountNumber) });
    if (!parsed.success) {
        res.status(400).json({ error: "validation_error", message: "Invalid account number" });
        return;
    }
    try {
        const [account] = await db.select().from(accountsTable)
            .where(and(
                eq(accountsTable.accountNumber, parsed.data.accountNumber),
                eq(accountsTable.active, true)
            ));
        if (!account) {
            res.status(404).json({ error: "not_found", message: "Account not found" });
            return;
        }
        res.json(toAccountResponse(account));
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "internal_error", message: "Database error" });
    }
});

/* POST /api/accounts/:accountNumber/authenticate */
router.post("/:accountNumber/authenticate", async (req, res) => {
    const paramsParsed = AuthenticateAccountParams.safeParse({ accountNumber: Number(req.params.accountNumber) });
    const bodyParsed = AuthenticateAccountBody.safeParse(req.body);
    if (!paramsParsed.success || !bodyParsed.success) {
        res.status(400).json({ error: "validation_error", message: "Invalid request" });
        return;
    }
    try {
        const [account] = await db.select().from(accountsTable)
            .where(and(
                eq(accountsTable.accountNumber, paramsParsed.data.accountNumber),
                eq(accountsTable.active, true)
            ));
        if (!account) {
            res.status(404).json({ error: "not_found", message: "Account not found" });
            return;
        }
        if (account.passwordHash !== hashPassword(bodyParsed.data.password)) {
            res.status(401).json({ error: "unauthorized", message: "Incorrect password" });
            return;
        }
        res.json(toAccountResponse(account));
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "internal_error", message: "Database error" });
    }
});

/* POST /api/accounts/:accountNumber/deposit */
router.post("/:accountNumber/deposit", async (req, res) => {
    const paramsParsed = DepositParams.safeParse({ accountNumber: Number(req.params.accountNumber) });
    const bodyParsed = DepositBody.safeParse(req.body);
    if (!paramsParsed.success || !bodyParsed.success) {
        res.status(400).json({ error: "validation_error", message: "Invalid request" });
        return;
    }
    try {
        const [account] = await db.select().from(accountsTable)
            .where(and(
                eq(accountsTable.accountNumber, paramsParsed.data.accountNumber),
                eq(accountsTable.active, true)
            ));
        if (!account) {
            res.status(404).json({ error: "not_found", message: "Account not found" });
            return;
        }
        if (account.passwordHash !== hashPassword(bodyParsed.data.password)) {
            res.status(401).json({ error: "unauthorized", message: "Incorrect password" });
            return;
        }

        const newBalance = account.balance + bodyParsed.data.amount;
        await db.update(accountsTable)
            .set({ balance: newBalance })
            .where(eq(accountsTable.id, account.id));

        const [tx] = await db.insert(transactionsTable).values({
            accountNumber: account.accountNumber,
            type: "DEPOSIT",
            amount: bodyParsed.data.amount,
            balanceAfter: newBalance,
        }).returning();

        res.json({
            success: true,
            newBalance,
            transaction: toTransactionResponse(tx),
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "internal_error", message: "Database error" });
    }
});

/* POST /api/accounts/:accountNumber/withdraw */
router.post("/:accountNumber/withdraw", async (req, res) => {
    const paramsParsed = WithdrawParams.safeParse({ accountNumber: Number(req.params.accountNumber) });
    const bodyParsed = WithdrawBody.safeParse(req.body);
    if (!paramsParsed.success || !bodyParsed.success) {
        res.status(400).json({ error: "validation_error", message: "Invalid request" });
        return;
    }
    try {
        const [account] = await db.select().from(accountsTable)
            .where(and(
                eq(accountsTable.accountNumber, paramsParsed.data.accountNumber),
                eq(accountsTable.active, true)
            ));
        if (!account) {
            res.status(404).json({ error: "not_found", message: "Account not found" });
            return;
        }
        if (account.passwordHash !== hashPassword(bodyParsed.data.password)) {
            res.status(401).json({ error: "unauthorized", message: "Incorrect password" });
            return;
        }
        if (bodyParsed.data.amount > account.balance) {
            res.status(400).json({ error: "insufficient_funds", message: "Insufficient funds for this withdrawal" });
            return;
        }

        const newBalance = account.balance - bodyParsed.data.amount;
        await db.update(accountsTable)
            .set({ balance: newBalance })
            .where(eq(accountsTable.id, account.id));

        const [tx] = await db.insert(transactionsTable).values({
            accountNumber: account.accountNumber,
            type: "WITHDRAW",
            amount: bodyParsed.data.amount,
            balanceAfter: newBalance,
        }).returning();

        res.json({
            success: true,
            newBalance,
            transaction: toTransactionResponse(tx),
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "internal_error", message: "Database error" });
    }
});

/* GET /api/accounts/:accountNumber/transactions?password=xxx */
router.get("/:accountNumber/transactions", async (req, res) => {
    const paramsParsed = GetTransactionsParams.safeParse({ accountNumber: Number(req.params.accountNumber) });
    const queryParsed = GetTransactionsQueryParams.safeParse({ password: req.query.password });
    if (!paramsParsed.success || !queryParsed.success) {
        res.status(400).json({ error: "validation_error", message: "Invalid request" });
        return;
    }
    try {
        const [account] = await db.select().from(accountsTable)
            .where(and(
                eq(accountsTable.accountNumber, paramsParsed.data.accountNumber),
                eq(accountsTable.active, true)
            ));
        if (!account) {
            res.status(404).json({ error: "not_found", message: "Account not found" });
            return;
        }
        if (account.passwordHash !== hashPassword(queryParsed.data.password)) {
            res.status(401).json({ error: "unauthorized", message: "Incorrect password" });
            return;
        }

        const transactions = await db.select().from(transactionsTable)
            .where(eq(transactionsTable.accountNumber, paramsParsed.data.accountNumber))
            .orderBy(transactionsTable.createdAt);

        res.json(transactions.map(toTransactionResponse));
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "internal_error", message: "Database error" });
    }
});

/* DELETE /api/accounts/:accountNumber */
router.delete("/:accountNumber", async (req, res) => {
    const paramsParsed = DeleteAccountParams.safeParse({ accountNumber: Number(req.params.accountNumber) });
    const bodyParsed = DeleteAccountBody.safeParse(req.body);
    if (!paramsParsed.success || !bodyParsed.success) {
        res.status(400).json({ error: "validation_error", message: "Invalid request" });
        return;
    }
    try {
        const [account] = await db.select().from(accountsTable)
            .where(and(
                eq(accountsTable.accountNumber, paramsParsed.data.accountNumber),
                eq(accountsTable.active, true)
            ));
        if (!account) {
            res.status(404).json({ error: "not_found", message: "Account not found" });
            return;
        }
        if (account.passwordHash !== hashPassword(bodyParsed.data.password)) {
            res.status(401).json({ error: "unauthorized", message: "Incorrect password" });
            return;
        }

        await db.update(accountsTable)
            .set({ active: false })
            .where(eq(accountsTable.id, account.id));

        res.json({ success: true, message: "Account deleted successfully" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "internal_error", message: "Database error" });
    }
});

export default router;
