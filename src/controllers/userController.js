
import { findUserById } from "../modles/userModel.js";

// GET /users/:id
export async function getUserById(req, res, next) {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                error: "Invalid user ID"
            });
        }

        const user = await findUserById(id);

        if (!user) {
            return res.status(404).json({
                error: "User not found"
            });
        }

        return res.status(200).json(user);

    } catch (error) {
        next(error);
    }
}
