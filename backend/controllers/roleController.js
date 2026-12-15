import { Role } from "../models/index.js"; // destructuring import

export const getRoles = async (req, res) => {
    try {
        const roles = await Role.find({ 
            name: { $nin: ["admin", "administrator"] }
        });
        res.status(200).json({ success: true, data: roles });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};