
import Notification from "../models/Notification.js";

export const createNotification = async (
  {
    recipient,
    sender = null,
    type,
    title,
    message,
    data = {},
  },
  options = {}
) => {
  const notification = await Notification.create(
    [
      {
        recipient,
        sender,
        type,
        title,
        message,
        data,
      },
    ],
    options
  );

  return notification[0];
};
