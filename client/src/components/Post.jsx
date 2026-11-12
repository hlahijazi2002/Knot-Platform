import { useState } from "react";
import { BadgeCheck, Heart, MessageCircle, Share2 } from "lucide-react";
import moment from "moment";
import DOMPurify from "dompurify";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import api from "../api/axios";
import { useAuth } from "@clerk/clerk-react";
import toast from "react-hot-toast";

const Post = ({ post }) => {
  const { getToken } = useAuth();
  const [likes, setLikes] = useState(
    Array.isArray(post.likes_count) ? post.likes_count : [],
  );
  const currentUser = useSelector((state) => state.user.value);
  const handleLike = async () => {
    try {
      const { data } = await api.post(
        "/api/post/like",
        { postId: post._id },
        {
          headers: { Authorization: `Bearer ${await getToken()}` },
        },
      );
      if (data.success) {
        toast.success(data.message);
        setLikes((prev) => {
          if (prev.includes(currentUser._id)) {
            return prev.filter((id) => id !== currentUser._id);
          } else {
            return [...prev, currentUser._id];
          }
        });
      } else {
        toast(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };
  const postWithHashtags = post.content
    ? post.content.replace(/(#\w+)/g, `<span class="text-indigo-600">$&</span>`)
    : "";
  const cleanHTML = DOMPurify.sanitize(postWithHashtags);
  const navigate = useNavigate();
  return (
    <div
      onClick={() => {
        navigate(`/profile/` + post.user._id);
      }}
      className="bg-white rounded-xl shadow p-4 space-y-4 w-full max-w-2xl cursor-pointer "
    >
      <div className="flex items-center gap-2">
        <img
          src={post.user?.profile_picture}
          className="w-10 h-10 rounded-full shadow"
          alt=""
        />
        <div>
          <div className="flex items-center space-x-1">
            <span>{post.user?.full_name}</span>
            <BadgeCheck />
          </div>
          <div className="text-green-500 text-sm">
            {post.user?.username} * {moment(post.createdAt).fromNow()}
          </div>
        </div>
      </div>

      {post.content && (
        <div
          className="text-grey-800 text-sm whitespace-pre-line"
          dangerouslySetInnerHTML={{ __html: cleanHTML }}
        />
      )}
      <div className="grid grid-cols-2 gap-2">
        {Array.isArray(post.image_urls) &&
          post.image_urls.map((img, index) => (
            <img
              src={img}
              key={index}
              className={`w-full h-48 object-cover rounded-lg ${post.image_urls.length === 1 ? "col-span-2 h-auto" : ""}`}
            />
          ))}
      </div>
      <div className="flex items-center gap-4 text-gray-600 text-sm pt-2 border-t border-grey-300">
        <div className="flex items-center gap-1">
          <Heart
            className={`w-4 h-4 cursor-pointer ${Array.isArray(likes) && likes.includes(currentUser._id) ? "text-red-500 fill-red-500" : ""}`}
            onClick={(e) => {
              e.stopPropagation();
              handleLike();
            }}
          />
          <span>{Array.isArray(likes) ? likes?.length : 0}</span>
        </div>
        <div className="flex items-center gap-1">
          <MessageCircle className="w-4 h-4" />
          <span>{12}</span>
        </div>
        <div className="flex items-center gap-1">
          <Share2 className="w-4 h-4" />
          <span>{7}</span>
        </div>
      </div>
    </div>
  );
};

export default Post;
