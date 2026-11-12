import { ImageIcon, SendHorizonal } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useAuth } from "@clerk/clerk-react";
import { io } from "socket.io-client";
import toast from "react-hot-toast";
import api from "../api/axios";
import {
  resetMessages,
  fetchMessages,
  addMessages,
} from "../features/message/messagesSlice";
import { useParams } from "react-router-dom";

const Chat = () => {
  const { messages } = useSelector((state) => state.messages);
  const connections = useSelector((state) => state.connections.connections);

  const { userId } = useParams();
  const { getToken } = useAuth();
  const dispatch = useDispatch();

  const [text, setText] = useState("");
  const [image, setImage] = useState(null);
  const [user, setUser] = useState(null);

  const messageEndRef = useRef(null);

  // Fetch chat messages
  const fetchUserMessages = async () => {
    try {
      const token = await getToken();
      dispatch(fetchMessages({ token, userId }));
    } catch (error) {
      toast.error(error.message);
    }
  };

  // Send message
  const sendMessage = async () => {
    try {
      if (!text.trim() && !image) return;

      const token = await getToken();

      const formData = new FormData();
      formData.append("to_user_id", userId);
      formData.append("text", text);

      if (image) {
        formData.append("image", image);
      }

      const { data } = await api.post("/api/message/send", formData, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (data.success) {
        setText("");
        setImage(null);
        dispatch(addMessages(data.message));
      } else {
        throw new Error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  // Fetch messages when opening a chat
  useEffect(() => {
    fetchUserMessages();

    return () => {
      dispatch(resetMessages());
    };
  }, [userId]);

  // Get chat user information
  useEffect(() => {
    const chatUser = connections.find(
      (connection) => connection._id === userId,
    );

    if (chatUser) {
      setUser(chatUser);
    }
  }, [connections, userId]);

  // Socket.IO real-time connection
  useEffect(() => {
    let socket;
    let cancelled = false;

    const connectSocket = async () => {
      try {
        const token = await getToken();

        if (!token || cancelled) return;

        socket = io(import.meta.env.VITE_BASEURL, {
          auth: { token },
        });

        socket.on("connect", () => {
          console.log("Socket connected:", socket.id);
        });

        socket.on("connect_error", (error) => {
          console.error("Socket connection error:", error.message);
        });

        socket.on("newMessage", (message) => {
          const senderId =
            typeof message.from_user_id === "object"
              ? message.from_user_id?._id
              : message.from_user_id;

          // Add only messages belonging to the open conversation
          if (senderId === userId || message.to_user_id === userId) {
            dispatch(addMessages(message));
          }
        });
      } catch (error) {
        console.error("Socket setup error:", error);
      }
    };

    connectSocket();

    return () => {
      cancelled = true;
      if (socket) {
        socket.disconnect();
      }
    };
  }, [userId, getToken, dispatch]);

  // Scroll to latest message
  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, user]);

  return (
    <div className="flex flex-col h-screen">
      <div className="flex items-center gap-2 p-2 md:px-10 xl:pl-42 bg-gradient-to-r from-indigo-50 to-purple-50 border-b border-gray-300">
        <img
          src={user?.profile_picture || ""}
          alt=""
          className="size-8 rounded-full"
        />

        <div>
          <p className="font-medium">{user?.full_name || "Loading..."}</p>
          <p className="text-sm text-gray-500 -m-1.5">
            @{user?.username || ""}
          </p>
        </div>
      </div>

      <div className="p-5 md:px-10 h-full overflow-scroll">
        <div className="space-y-4 max-w-full mx-auto">
          {messages
            .slice()
            .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
            .map((message) => (
              <div
                className={`flex flex-col ${
                  message.to_user_id !== userId ? "items-start" : "items-end"
                }`}
                key={message._id}
              >
                <div
                  className={`p-2 text-sm max-w-sm bg-white text-slate-700 rounded-lg shadow ${
                    message.to_user_id !== userId
                      ? "rounded-bl-none"
                      : "rounded-br-none"
                  }`}
                >
                  {message.message_type === "image" && (
                    <img
                      src={message.media_url}
                      alt=""
                      className="w-full max-w-sm rounded-lg mb-1"
                    />
                  )}

                  <p>{message.text}</p>
                </div>
              </div>
            ))}

          <div ref={messageEndRef} />
        </div>
      </div>

      <div className="px-4">
        <div className="flex items-center gap-3 pl-5 p-1.5 bg-white w-full max-w-xl mx-auto border border-gray-200 shadow rounded-full mb-5">
          <input
            type="text"
            className="flex-1 outline-none text-slate-700"
            placeholder="Type a message..."
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            onChange={(e) => setText(e.target.value)}
            value={text}
          />

          <label htmlFor="image">
            {image ? (
              <img
                src={URL.createObjectURL(image)}
                alt=""
                className="h-8 rounded"
              />
            ) : (
              <ImageIcon className="size-7 text-gray-400 cursor-pointer" />
            )}

            <input
              type="file"
              id="image"
              accept="image/*"
              hidden
              onChange={(e) => setImage(e.target.files[0])}
            />
          </label>

          <button
            onClick={sendMessage}
            className="bg-gradient-to-br from-indigo-500 to-purple-600 hover:from-indigo-700 hover:to-purple-800 active:scale-95 cursor-pointer text-white p-2 rounded-full"
          >
            <SendHorizonal size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Chat;
