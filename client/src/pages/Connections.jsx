import {
  Users,
  UserCheck,
  UserPlus,
  UserRoundPen,
  MessageSquare,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import api from "../api/axios";
import toast from "react-hot-toast";
import { fetchConnections } from "../features/connections/connectionSlice";

const Connections = () => {
  const navigate = useNavigate();
  const [currentTab, setCurrentTap] = useState("Followers");
  const { getToken } = useAuth();
  const dispatch = useDispatch();

  const { connections, pendingConnections, followers, following } = useSelector(
    (state) => state.connections,
  );
  const dataArray = [
    { label: "Followers", value: followers, icon: Users },
    { label: "Following", value: following, icon: Users },
    { label: "Pending", value: pendingConnections, icon: Users },
    { label: "Connections", value: connections, icon: Users },
  ];

  const handleUnfollow = async (userId) => {
    try {
      const { data } = await api.post(
        "/api/user/unfollow",
        { id: userId },
        {
          headers: { Authorization: `Bearer ${await getToken()}` },
        },
      );

      if (data.success) {
        toast.success(data.message);
        dispatch(fetchConnections(await getToken()));
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    }
  };

  const acceptConnections = async (userId) => {
    try {
      const { data } = await api.post(
        "/api/user/accept",
        { id: userId },
        {
          headers: { Authorization: `Bearer ${await getToken()}` },
        },
      );
      if (data.success) {
        toast.success(data.message);
        dispatch(fetchConnections(await getToken()));
      } else {
        toast(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  useEffect(() => {
    getToken().then((token) => {
      dispatch(fetchConnections(token));
    });
  }, []);
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-6xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">
            Connections
          </h1>
          <p className="text-slate-600 ">
            Manage your network and discover new connections!
          </p>
        </div>
        <div className="flex flex-wrap gap-6">
          {dataArray.map((item, index) => {
            return (
              <div
                key={index}
                className="flex flex-col items-center justify-center gap-1 border h-20 w-40 bg-white shadow rounded-md border-grey-200"
              >
                <b>{item.value.length}</b>
                <p className="text-slate-600">{item.label}</p>
              </div>
            );
          })}
        </div>
        <div className="inline-flex flex-wrap items-center border border-grey-200 rounded-md p-1 bg-white shadow-sm   mt-8">
          {dataArray.map((tab) => {
            return (
              <button
                onClick={() => setCurrentTap(tab.label)}
                key={tab.label}
                className={`flex items-center px-3 py-1 text-sm rounded-md transition-colors cursor-pointer ${currentTab === tab.label ? "bg-white font-meduim text-black " : "text-gray-500 hover:text-black"}`}
              >
                <tab.icon className="w-4 h-4" />
                <span className="ml-1">{tab.label}</span>
                {tab.count !== undefined && (
                  <span className="ml-2 text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full">
                    {tab.label}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-6 mt-6">
          {dataArray
            .find((item) => item.label === currentTab)
            .value.map((user) => {
              return (
                <div
                  className="w-full max-w-80 flex gap-5 p-6 bg-white shadow rounded-md"
                  key={user._id}
                >
                  <img
                    src={user.profile_picture}
                    alt=""
                    className="rounded-full w-12 h-12 shadow-md max-auto"
                  />
                  <div className="flex-1">
                    <p className="font-medium">{user.full_name}</p>
                    <p className="text-slate-600">@{user.username}</p>
                    <p className="text-sm text-gray-600">
                      {user.bio.slice(0, 30)}...
                    </p>
                    <div className="flex max-sm:flex-col gap-2 mt-4">
                      {
                        <button
                          onClick={() => navigate(`/profile/${user._id}`)}
                          className="w-full p-2 text-sm rounded bg-gradient-to-r from-indigo-500 to-purple-600 hover:to-purple-700 text-white active:scale-95 transition cursor-pointer"
                        >
                          View Profile
                        </button>
                      }
                      {currentTab === "Following" && (
                        <button
                          onClick={() => handleUnfollow(user._id)}
                          className="w-full p-2 text-sm rounded bg-slate-100 hover:bg-slate-200 text-black active:scale-95 transition cursor-pointer"
                        >
                          UnFollow
                        </button>
                      )}
                      {currentTab === "Pending" && (
                        <button
                          onClick={() => acceptConnections(user._id)}
                          className="w-full p-2 text-sm rounded bg-gradient-to-r from-indigo-500 to-purple-600 hover:to-purple-700 text-white active:scale-95 transition cursor-pointer"
                        >
                          Accept
                        </button>
                      )}
                      {currentTab === "Connections" && (
                        <button
                          onClick={() => navigate(`/messages/${user._id}`)}
                          className="flex items-center justify-center gap-1 w-full p-2 text-sm rounded bg-slate-100 hover:bg-slate-200  text-slate-800 active:scale-95 transition cursor-pointer"
                        >
                          <MessageSquare className="w-4 h-4" />
                          Message
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
};

export default Connections;
