import { BadgeCheck, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const StoryViewer = ({ viewStory, setViewStory }) => {
  const [progress, setProgress] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    if (!viewStory || viewStory.media_type === "video") return;

    setProgress(0);

    const duration = 10000;
    const setTime = 100;
    let elapsed = 0;

    const progressInterval = setInterval(() => {
      elapsed += setTime;
      setProgress((elapsed / duration) * 100);
    }, setTime);

    const timer = setTimeout(() => {
      setViewStory(null);
    }, duration);

    return () => {
      clearTimeout(timer);
      clearInterval(progressInterval);
    };
  }, [viewStory, setViewStory]);

  if (!viewStory) return null;

  const handleClose = () => {
    setViewStory(null);
  };

  const renderContent = () => {
    const mediaUrl = Array.isArray(viewStory.media)
      ? viewStory.media[0]
      : viewStory.media;

    console.log("Story data:", viewStory);
    console.log("Media URL:", mediaUrl);

    switch (viewStory.media_type) {
      case "image":
        return (
          <img
            src={mediaUrl}
            alt="Story"
            onLoad={() => console.log("Story image loaded successfully")}
            onError={() =>
              console.error("Story image failed to load:", mediaUrl)
            }
            className="max-w-full max-h-[90vh] object-contain"
          />
        );

      case "video":
        return (
          <video
            src={mediaUrl}
            onEnded={handleClose}
            onError={() =>
              console.error("Story video failed to load:", mediaUrl)
            }
            controls
            autoPlay
            className="max-w-full max-h-[90vh] object-contain"
          />
        );

      case "text":
        return (
          <div className="w-full h-full flex items-center justify-center p-8 text-white text-2xl text-center">
            {viewStory.content}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div
      className="fixed inset-0 h-screen bg-black bg-opacity-90 z-[110] flex items-center justify-center"
      style={{
        backgroundColor:
          viewStory.media_type === "text" ? viewStory.background_color : "#000",
      }}
    >
      <div className="absolute top-0 left-0 w-full h-1 bg-gray-700">
        <div
          className="h-full bg-white transition-all duration-100 linear"
          style={{
            width: `${progress}%`,
          }}
        />
      </div>

      <div
        onClick={() => navigate(`/profile/${viewStory.user?._id}`)}
        className="absolute top-4 left-4 flex items-center cursor-pointer space-x-3 p-2 px-4 sm:p-4 sm:px-8 backdrop-blur-2xl rounded bg-black/50"
      >
        <img
          src={viewStory.user?.profile_picture}
          className="size-7 sm:size-8 rounded-full object-cover border-white"
          alt=""
        />

        <div className="text-white font-medium flex items-center gap-1.5">
          <span>{viewStory.user?.full_name}</span>
          <BadgeCheck size={18} />
        </div>
      </div>

      <button
        onClick={handleClose}
        className="absolute top-4 right-4 text-white text-3xl font-bold focus:outline-none"
      >
        <X className="w-8 h-8 hover:scale-110 transition cursor-pointer" />
      </button>

      <div className="max-w-[90vw] max-h-[90vh] flex items-center justify-center">
        {renderContent()}
      </div>
    </div>
  );
};

export default StoryViewer;
