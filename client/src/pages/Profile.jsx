import { Link, useParams } from "react-router-dom";
import Loading from "../components/Loading";
import Post from "../components/Post";
import { useEffect, useState } from "react";
import UserProfileInfo from "../components/UserProfileInfo";
import moment from "moment";
import ProfileModal from "../components/ProfileModal";
import { useAuth } from "@clerk/clerk-react";
import api from "../api/axios";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";

const Profile = () => {
  const { getToken } = useAuth();
  const currentUser = useSelector((state) => state.user.value);
  const { profileId } = useParams();

  const [user, setUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [reposts, setReposts] = useState([]);
  const [repostsLoading, setRepostsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("posts");
  const [showEdit, setShowEdit] = useState(false);

  const targetProfileId = profileId || currentUser?._id;

  const fetchUser = async (id) => {
    const token = await getToken();

    try {
      const { data } = await api.post(
        "/api/user/profiles",
        { profileId: id },
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );

      if (data.success) {
        setUser(data.profile);
        setPosts(data.posts);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  const fetchReposts = async () => {
    if (!targetProfileId) return;

    try {
      setRepostsLoading(true);
      const token = await getToken();

      const { data } = await api.get(`/api/post/reposts/${targetProfileId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (data.success) {
        setReposts(data.posts);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setRepostsLoading(false);
    }
  };

  useEffect(() => {
    if (targetProfileId) {
      fetchUser(targetProfileId);
    }
  }, [targetProfileId]);

  useEffect(() => {
    if (activeTab === "reposts") {
      fetchReposts();
    }
  }, [activeTab, targetProfileId]);

  return user ? (
    <div className="relative h-full overflow-y-scroll bg-gray-50 p-6">
      <div className="max-w-3xl mx-auto">
        <div className="bg-white rounded-2xl shadow overflow-hidden">
          <div className="h-40 md:h-56 bg-gradient-to-r from-indigo-200 via-purple-200 to-pink-200">
            {user.cover_photo && (
              <img
                src={user.cover_photo}
                alt=""
                className="w-full h-full object-cover"
              />
            )}
          </div>

          <UserProfileInfo
            user={user}
            profileId={profileId}
            posts={posts}
            setShowEdit={setShowEdit}
          />
        </div>

        <div className="mt-6">
          <div className="bg-white rounded-xl shadow p-1 max-w-md mx-auto flex justify-center items-center">
            {["posts", "media", "reposts"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 px-4 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  activeTab === tab
                    ? "bg-indigo-600 text-white"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          {activeTab === "posts" && (
            <div className="mt-6 flex flex-col items-center gap-6">
              {posts.map((post) => (
                <Post key={post._id} post={post} />
              ))}
            </div>
          )}

          {activeTab === "media" && (
            <div className="flex flex-wrap mt-6 max-w-6xl">
              {posts
                .filter((post) => post.image_urls.length > 0)
                .map((post) => (
                  <div key={post._id}>
                    {post.image_urls.map((image, index) => (
                      <Link
                        target="_blank"
                        to={image}
                        key={index}
                        className="relative group"
                      >
                        <img
                          src={image}
                          alt=""
                          className="w-64 aspect-video object-cover"
                        />
                        <p className="absolute bottom-0 right-0 text-xs p-1 px-3 backdrop-blur-xl text-white group-hover:opacity-100 transition duration-300">
                          Posted {moment(post.createdAt).fromNow()}
                        </p>
                      </Link>
                    ))}
                  </div>
                ))}
            </div>
          )}

          {activeTab === "reposts" && (
            <div className="mt-6 flex flex-col items-center gap-6">
              {repostsLoading ? (
                <Loading />
              ) : reposts.length > 0 ? (
                reposts.map((post) => (
                  <Post key={post.feed_item_id || post._id} post={post} />
                ))
              ) : (
                <p className="text-gray-500 text-sm py-8">No reposts yet.</p>
              )}
            </div>
          )}
        </div>
      </div>

      {showEdit && <ProfileModal setShowEdit={setShowEdit} />}
    </div>
  ) : (
    <Loading />
  );
};

export default Profile;
