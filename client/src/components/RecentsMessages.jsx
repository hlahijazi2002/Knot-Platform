import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import moment from "moment";
import { useAuth, useUser } from "@clerk/clerk-react";
import api from "../api/axios.js";
import toast from "react-hot-toast";

const RecentsMessages = () => {
  const [messages, setMessages] = useState([]);
  const { user } = useUser();
  const { getToken } = useAuth();

  const fetchRecentMessages = async () => {
    try {
      const { data } = await api.get("/api/message/recent-messages", {
        headers: { Authorization: `Bearer ${await getToken()}` },
      });
      console.log("Recent Messages Response:", data);
      if (data.success) {
        const groupedMessages = data.messages.reduce((acc, message) => {
          const senderId = message.from_user_id._id;
          if (
            !acc[senderId] ||
            new Date(message.createdAt) > new Date(acc[senderId].createdAt)
          ) {
            acc[senderId] = message;
          }
          return acc;
        }, {});
        const sortedMessages = Object.values(groupedMessages).sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
        );
        setMessages(sortedMessages);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };
  useEffect(() => {
    if (user) {
      fetchRecentMessages();

      const interval = setInterval(fetchRecentMessages, 3000);

      return () => {
        clearInterval(interval);
      };
    }
  }, [user]);

  return (
    <div className="bg-white max-w-xs p-4 min-h-20 rounded-md shadow text-xs text-state-800">
      <h3 className="font-semibold text-slate-800 mb-4">Recent Messages</h3>
      <div className="flex flex-col max-h-56 overflow-y-scroll no-scrollbar">
        {messages.map((message, index) => {
          return (
            <Link
              key={index}
              className="flex items-start gap-3 py-2 hover:bg-slate-100"
              to={`/messages/${message.from_user_id._id}`}
            >
              <img
                src={message.from_user_id.profile_picture}
                className="w-8 h-8 rounded-full"
                alt=""
              />

              <div className="w-full">
                <div className="flex justify-between">
                  <p className="font-meduim">
                    {message.from_user_id.full_name}
                  </p>
                  <p className="text-[10px]">
                    {moment(message.createdAt).fromNow()}
                  </p>
                </div>
                <div className="flex justify-between">
                  <p className="text-grey-500">
                    {message.text ? message.text : "media"}
                  </p>
                  {!message.seen && (
                    <p className="bg-indigo-500 text-white w-4 h-4 flex items-center justify-center rounded-full text-[10px]">
                      1
                    </p>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export default RecentsMessages;
