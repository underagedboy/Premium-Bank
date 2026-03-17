import { pgTable, serial, varchar, doublePrecision, boolean, timestamp, integer, text } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const accountsTable = pgTable("accounts", {
    id:            serial("id").primaryKey(),
    accountNumber: integer("account_number").notNull().unique(),
    name:          varchar("name", { length: 128 }).notNull(),
    passwordHash:  varchar("password_hash", { length: 256 }).notNull(),
    balance:       doublePrecision("balance").notNull().default(0),
    active:        boolean("active").notNull().default(true),
    createdAt:     timestamp("created_at").notNull().defaultNow(),
});

export const transactionsTable = pgTable("transactions", {
    id:            serial("id").primaryKey(),
    accountNumber: integer("account_number").notNull(),
    type:          text("type").notNull(), /* DEPOSIT | WITHDRAW */
    amount:        doublePrecision("amount").notNull(),
    balanceAfter:  doublePrecision("balance_after").notNull(),
    createdAt:     timestamp("created_at").notNull().defaultNow(),
});

export const insertAccountSchema = createInsertSchema(accountsTable).omit({ id: true, createdAt: true });
export const insertTransactionSchema = createInsertSchema(transactionsTable).omit({ id: true, createdAt: true });

export type Account = typeof accountsTable.$inferSelect;
export type InsertAccount = z.infer<typeof insertAccountSchema>;
export type Transaction = typeof transactionsTable.$inferSelect;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
