export async function withTransaction(pool, operation) {
    if (!pool || typeof pool.connect !== "function") {
        throw new TypeError("A database pool with connect() is required");
    }
    if (typeof operation !== "function") {
        throw new TypeError("Transaction operation must be a function");
    }

    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const result = await operation(client);
        await client.query("COMMIT");
        return result;
    } catch (error) {
        try {
            await client.query("ROLLBACK");
        } catch (rollbackError) {
            throw new AggregateError(
                [error, rollbackError],
                "Transaction failed and rollback also failed"
            );
        }
        throw error;
    } finally {
        client.release();
    }
}
