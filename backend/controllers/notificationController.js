import Notification from "../models/Notification.js";

export const getNotifications = async (req, res) => {
    try {
        const notifications = await Notification.find({
            recipient: req.user._id,
        })
            .populate("sender", "username email")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            notifications,
        });
    } catch (error) {
        return res.status(500).json({
            message: error.message,
        });
    }
};


export const getUnreadNotificationCount = async (req, res) => {
    try {
        const count = await Notification.countDocuments({
            recipient: req.user._id,
            is_read: false,
        });

        return res.status(200).json({
            count,
        });
    } catch (error) {
        return res.status(500).json({
            message: error.message,
        });
    }
};

export const markAsRead = async (req, res) => {
    try {
      const notification = await Notification.findOneAndUpdate(
        {
          _id: req.params.id,
          recipient: req.user._id,
        },
        {
          is_read: true,
        },
        {
          new: true,
        }
      );
  
      if (!notification) {
        return res.status(404).json({
          message: "Notification not found.",
        });
      }
  
      return res.status(200).json({
        notification,
      });
    } catch (error) {
      return res.status(500).json({
        message: error.message,
      });
    }
  };

  export const markAllAsRead = async (req, res) => {
    try {
      await Notification.updateMany(
        {
          recipient: req.user._id,
          is_read: false,
        },
        {
          is_read: true,
        }
      );
  
      return res.status(200).json({
        message: "All notifications marked as read.",
      });
    } catch (error) {
      return res.status(500).json({
        message: error.message,
      });
    }
  };