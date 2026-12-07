import { v4 as uuidv4 } from "uuid";
import {
    deleteMealForUser,
    getRecentMealsForUser,
    insertMeal,
    updateMealForUser,
} from "./repository.js";
import { validateMealInput } from "./validMealsInput.js";

export function listRecentMeals(userId) {
    return getRecentMealsForUser(userId);
}

export async function createMeal(userId, { mealName, cuisine, eatenOn }) {
    const validationError = validateMealInput(mealName, cuisine);
    if (validationError) {
        return { validationError };
    }

    const id = uuidv4();
    const resolvedEatenOn = eatenOn || new Date().toISOString().split("T")[0];

    await insertMeal({
        id,
        userId,
        mealName,
        cuisine,
        eatenOn: resolvedEatenOn,
    });

    return {
        meal: {
            id,
            mealName,
            cuisine,
            eatenOn: resolvedEatenOn,
        },
    };
}

export async function deleteMeal(userId, id) {
    const rowCount = await deleteMealForUser({ id, userId });
    return rowCount > 0;
}

export async function updateMeal(
    userId,
    id,
    { location, mealName, cuisine, rating, eatenOn }
) {
    const validationError = validateMealInput(mealName, cuisine);
    if (validationError) {
        return { validationError };
    }

    const rowCount = await updateMealForUser({
        id,
        userId,
        location: location || null,
        mealName,
        cuisine,
        rating: rating || null,
        eatenOn: eatenOn || null,
    });

    return { updated: rowCount > 0 };
}
