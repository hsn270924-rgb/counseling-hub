import { useAuth } from "../context/AuthContext.jsx";

const MessageBubble = ({ message, onDelete }) => {
  const { user } = useAuth();
  const isMine = message.sender._id === user._id;

  // This is the core of the "deleted message" feature: we never remove the
  // message from the chat log, we just render a different bubble when
  // isDeleted is true - the SAME way for both users, sender and receiver.
  if (message.isDeleted) {
    return (
      <div className={`flex ${isMine ? "justify-end" : "justify-start"} mb-2`}>
        <div className="italic text-gray-400 text-sm bg-gray-100 rounded-2xl px-4 py-2">
          Message deleted
        </div>
      </div>
    );
  }

  const isImage = message.attachment?.resourceType === "image";

  return (
    <div className={`flex ${isMine ? "justify-end" : "justify-start"} mb-2 group`}>
      <div
        className={`max-w-xs rounded-2xl px-4 py-2 relative ${
          isMine ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-900"
        }`}
      >
        {message.attachment?.url &&
          (isImage ? (
            <img
              src={message.attachment.url}
              alt={message.attachment.originalName}
              className="rounded-lg mb-1 max-h-48"
            />
          ) : (
            <a
              href={message.attachment.url}
              target="_blank"
              rel="noreferrer"
              className="underline text-sm block mb-1"
            >
              📎 {message.attachment.originalName}
            </a>
          ))}

        {message.text && <p className="text-sm whitespace-pre-wrap">{message.text}</p>}

        <p className={`text-[10px] mt-1 ${isMine ? "text-blue-100" : "text-gray-400"}`}>
          {new Date(message.createdAt).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>

        {/* Only the sender can delete their own message - shown on hover */}
        {isMine && (
          <button
            onClick={() => onDelete(message._id)}
            className="hidden group-hover:block absolute -left-6 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500 text-xs"
            title="Delete message"
          >
            🗑
          </button>
        )}
      </div>
    </div>
  );
};

export default MessageBubble;
