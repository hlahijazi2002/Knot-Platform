import { useAuth } from "@clerk/clerk-react";
import { MapPin, MessageCircle, Plus, UserPlus } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { fetchUser } from "../features/user/userSlice";
import toast from "react-hot-toast";
import api from "../api/axios";
const UserCard = ({ user }) => {
  const currentUser = useSelector((state) => state.user.value);
  const { getToken } = useAuth();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const handleFollow = async () => {
    try {
      const { data } = await api.post(
        "/api/user/follow",
        { id: user._id },
        {
          headers: { Authorization: `Bearer ${await getToken()}` },
        },
      );
      if (data.success) {
        toast.success(data.message);
        dispatch(fetchUser(await getToken()));
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };
  const handleConnectionRequest = async () => {
    if (currentUser.connections.includes(user._id)) {
      return navigate("/messages/" + user._id);
    }
    try {
      const { data } = await api.post(
        "/api/user/connect",
        { id: user._id },
        {
          headers: { Authorization: `Bearer ${await getToken()}` },
        },
      );
      if (data.success) {
        toast.success(data.message);
        dispatch(fetchUser(await getToken()));
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };
  return (
    <div
      key={user._id}
      className="p-4 pt-6 flex flex-col justify-between border border-gray-200 rounded-md max-w-70"
    >
      <div className="text-center">
        <div className="relative inline-block">
          <img
            src={user.profile_picture}
            alt=""
            className="rounded-full w-16 shadow-md mx-auto"
          />
        </div>

        <p className="mt-4 font-bold text-gray-900 truncate px-2">
          {user.full_name}
        </p>
        {user.username && (
          <p className="text-gray-400 text-sm font-medium">@{user.username}</p>
        )}
        {user.bio && (
          <p className="text-gray-600 mt-2 text-center text-sm px-4 min-h-[75px]">
            {user.bio}
          </p>
        )}
      </div>
      <div className="flex items-center justify-center gap-2 mt-4 text-xs text-gray-600">
        <div className="flex items-center gap-1 border border-gray-300 rounded-full px-3 py-1 ">
          <MapPin className="w-4 h-4" /> {user.location}
        </div>
        <div className="flex items-center gap-1 border border-gray-300 rounded-full px-3 py-1 ">
          <span> {user.followers.length}</span> Followers
        </div>
      </div>
      <div className="flex mt-4 gap-2">
        <button
          onClick={handleFollow}
          className="w-full py-2 rounded-md flex justify-center items-center gap-2 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 active:scale-95 transition text-white cursor-pointer "
          disabled={currentUser?.following.includes(user._id)}
        >
          <UserPlus className="w-4 h-4" />
          {currentUser?.following.includes(user._id) ? "Following" : "Follow"}
        </button>
        <button
          onClick={handleConnectionRequest}
          className="items-center justify-center flex w-16 border text-slate-500 group rounded-md cursor-pointer active:scale-95 transition"
        >
          {currentUser?.connections.includes(user._id) ? (
            <MessageCircle className="h-5 w-5 group-hover:scale-105 transition " />
          ) : (
            <Plus className="h-5 w-5 group-hover:scale-105 transition " />
          )}
        </button>
      </div>
    </div>
  );
};

export default UserCard;
