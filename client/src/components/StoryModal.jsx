import { ArrowLeft, Sparkle, TextIcon, Upload } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import api from "../api/axios";
import { useAuth } from "@clerk/clerk-react";

const StoryModal = ({ setShowModal, fetchStories }) => {
  const bgColors = [
    "#4f46e5",
    "#7c3aed",
    "#db2777",
    "#888",
    "#caBa04",
    "#0d9488",
  ];
  const [mode, setMode] = useState("text");
  const [background, setBackground] = useState(bgColors[0]);
  const [media, setMedia] = useState(null);
  const [text, setText] = useState("text");
  const [previewUrl, setPreviewUrl] = useState(null);
  const { getToken } = useAuth();
  const MAX_VIDEO_DURATION = 60;
  const MAX_VEDIO_SIZE_MB = 50;

  const handleMediaUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type.startsWith("video")) {
      if (file.size > MAX_VEDIO_SIZE_MB * 1024 * 1024) {
        toast.error(`Video file size connnot exceed ${MAX_VEDIO_SIZE_MB}MB`);
        setMedia(null);
        setPreviewUrl(null);
        return;
      }

      const video = document.createElement("video");
      video.preload = "metadata";
      video.onloadedmetadata = () => {
        window.URL.revokeObjectURL(video.src);
        if (video.duration > MAX_VIDEO_DURATION) {
          toast.error("Video duration connot exceed 1 Minute. ");
          setMedia(null);
          setPreviewUrl(null);
        } else {
          setMedia(file);
          setPreviewUrl(URL.createObjectURL(file));
          setText("");
          setMode("media");
        }
      };
      video.src = URL.createObjectURL(file);
    } else if (file.type.startsWith("image")) {
      setMedia(file);
      setPreviewUrl(URL.createObjectURL(file));
      setText("");
      setMode("media");
    }
  };

  const handleCreateStory = async () => {
    const media_type =
      mode === "media"
        ? media?.type.startsWith("image")
          ? "image"
          : "video"
        : "text";

    if (media_type === "text" && !text.trim()) {
      toast.error("Please enter text");
      return;
    }

    if (media_type !== "text" && !media) {
      toast.error("Please select an image or video");
      return;
    }

    const formData = new FormData();

    formData.append("content", text);
    formData.append("media_type", media_type);
    formData.append("background_color", background);

    if (media) {
      formData.append("media", media);
    }

    try {
      const token = await getToken();

      const { data } = await api.post("/api/story/create", formData, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (data.success) {
        toast.success("Story created successfully");
        await fetchStories();
        setShowModal(false);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      console.error("Create Story Error:", error.response?.data || error);
      toast.error(error.response?.data?.message || error.message);
    }
  };

  return (
    <div className="fixed inset-0 z-110 min-h-screen bg-black/80 backdrop-blur text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-4 flex items-center justify-between">
          <button
            className="text-white p-2 cursor-pointer"
            onClick={() => setShowModal(false)}
          >
            <ArrowLeft />
          </button>
          <h2 className="text-lg font-semibold">Create Story</h2>
          <span className="w-10"></span>
        </div>
        <div
          className="rounded-lg h-96 flex items-center justify-center relative"
          style={{ backgroundColor: background }}
        >
          {mode === "text" && (
            <textarea
              className="bg-transparent text-white w-full h-full p-6 text-lg resize-none focus:outline-none"
              placeholder="What's on your mind?"
              onChange={(e) => setText(e.target.value)}
              value={text}
            />
          )}
          {mode === "media" &&
            previewUrl &&
            (media?.type.startsWith("image") ? (
              <img
                src={previewUrl}
                alt=""
                className="object-contain max-h-full"
              />
            ) : (
              <video src={previewUrl} className="object-contain max-h-full" />
            ))}
        </div>
        <div className="flex mt-4 gap-2">
          {bgColors.map((color) => {
            return (
              <button
                key={color}
                onClick={() => {
                  setBackground(color);
                }}
                className="rounded-full w-6 h-6 ring cursor-pointer"
                style={{ backgroundColor: color }}
              />
            );
          })}
        </div>
        <div className="flex gap-2 mt-4">
          <button
            onClick={() => {
              setMode("text");
              setMedia(null);
              setPreviewUrl(null);
            }}
            className={`flex flex-1 items-center justify-center gap-2 ${mode === "text" ? "bg-white text-black" : ":bg-zinc-800"}`}
          >
            <TextIcon size={10} />
          </button>
          <label
            className={`flex flex-1 items-center justify-center gap-2 p-2 rounded cursor-pointer ${mode === "media" ? "bg-white text-black" : "bg-zinc-800"}`}
          >
            <input
              type="file"
              onChange={handleMediaUpload}
              accept="image/*, video/*"
              className="hidden"
            />
            <Upload size={18} /> Photo/Video
          </label>
        </div>
        <button
          onClick={() =>
            toast.promise(handleCreateStory(), {
              loading: "Saving...",
            })
          }
          className="flex items-center justify-center gap-2 text-white py-3 mt-4 w-full rounded bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 active:scale-95 transition cursor-pointer"
        >
          <Sparkle size={18} />
          Publish
        </button>
      </div>
    </div>
  );
};

export default StoryModal;
