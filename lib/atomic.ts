import { db } from "@/db";

/** Infers the Drizzle transaction type from the database instance. */
type TX = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Accepts either the database instance or an existing transaction. */
export type DbExecutor = typeof db | TX;

/** Checks whether the executor is an existing transaction. */
const isTx = (ex: DbExecutor): ex is TX => "rollback" in ex;

/**
 * Resolves the executor, defaulting to the global database instance.
 */
export const executor = (ex?: DbExecutor): DbExecutor => ex ?? db;

/**
 * Executes operations atomically using an existing or new transaction.
 *
 * - Reuses an existing transaction without creating a nested transaction.
 * - Creates a new transaction when using the regular database instance.
 * - Errors propagate to the parent transaction, rolling back all operations.
 *
 * @param ex - Optional database executor or existing transaction.
 * @param fn - Database operations to execute.
 * @returns The result of the transaction callback.
 *
 * @example
 * // Start a new transaction.
 * await atomic(undefined, (tx) => tx.insert(users).values(user));
 *
 * @example
 * // Reuse an existing transaction.
 * await db.transaction((tx) =>
 *   atomic(tx, (tx) => tx.insert(users).values(user)),
 * );
 */
async function atomicImpl<T>(
  ex: DbExecutor | undefined,
  fn: (tx: TX) => Promise<T>,
): Promise<T> {
  const target = executor(ex);
  return isTx(target) ? fn(target) : target.transaction(fn);
}

/**
 * Executes operations in a new transaction using the global database instance.
 *
 * Use this when the caller does not need to provide an executor.
 *
 * @param fn - Database operations to execute.
 * @returns The result of the transaction callback.
 *
 * @example
 * await atomic.withDb((tx) => tx.insert(users).values(user));
 */
const withDb = <T>(fn: (tx: TX) => Promise<T>): Promise<T> =>
  atomicImpl(undefined, fn);

/** Transaction execution utilities. */
export const atomic = Object.assign(atomicImpl, { withDb });
