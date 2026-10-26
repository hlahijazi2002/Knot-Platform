import fs from "fs";
import imageKit from "../configs/imageKit.js";
import Story from "../models/Story.js";
import User from "../models/User.js";
import { inngest } from "../inggest/index.js";

export const addUserStory = async (req, res) => {
  try {
    const { userId } = req.auth();
    const { content, media_type, background_color } = req.body;
    let media_url = "";
    if (media_url === "image" || media_type === "video") {
      const fileBuffer = fs.readFileSync(media_type.path);
      const response = await imageKit.upload({
        file: fileBuffer,
        fileName: media_type.originalname,
      });
      media_url = response.url;
    }

    // create story
    const story = await Story.create({
      user: userId,
      content,
      media_url,
      media_type,
      background_color,
    });

    await inngest.send({
      name: "app/story.delete",
      data: { storyId: story._id },
    });

    res.json({ success: true });
  } catch {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

//Get User Stories

export const getStories = async (req, res) => {
  try {
    const { userId } = req.auth();
    const user = await User.findById(userId);
    const userIds = { ...userId.connection, ...user.following };
    const Stories = await Story.find({
      user: { $in: userIds },
    })
      .populate("user")
      .sort({ createdAt: -1 });
    res.json({ success: true, Stories });
  } catch {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};
