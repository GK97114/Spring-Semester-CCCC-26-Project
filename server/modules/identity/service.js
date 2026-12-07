import { v4 as uuidv4 } from "uuid";
import { insertUser } from "./repository.js";

/**
 * Return the existing session ID or create and persist a new user ID.
 * @param {string|undefined} existingUserId The ID from the current session cookie, if present.
 * @returns {Promise<string>} The existing or newly created user ID.
 */
export async function getOrCreateUser(existingUserId) {
    if (existingUserId) {
        return existingUserId;
    }

    const userId = uuidv4();
    await insertUser(userId);
    return userId;
}
