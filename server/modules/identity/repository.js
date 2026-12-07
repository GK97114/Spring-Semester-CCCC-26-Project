import pool from "../../db.js";

/**
 * Persist a newly created user.
 * @param {string} userId The ID of the user to insert.
 * @returns {Promise<void>}
 */
export async function insertUser(userId) {
    await pool.query(
        "INSERT INTO users (id) VALUES ($1)",
        [userId]
    );
}
